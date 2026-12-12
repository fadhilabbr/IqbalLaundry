import { getMidtransConfig } from '@/lib/api/transaksi.api';
import { MidtransConfigResponse } from '@/types';

export interface MidtransSnapCallbacks {
  onSuccess?: (result?: unknown) => void;
  onPending?: (result?: unknown) => void;
  onError?: (result?: unknown) => void;
  onClose?: () => void;
}

declare global {
  interface Window {
    snap?: {
      pay: (token: string, callbacks?: MidtransSnapCallbacks) => void;
    };
  }
}

const DEFAULT_SANDBOX_SNAP_URL = 'https://app.sandbox.midtrans.com/snap/snap.js';
const SNAP_SCRIPT_ID = 'midtrans-snap-script';

let cachedConfig: MidtransConfigResponse | null = null;
let configPromise: Promise<MidtransConfigResponse> | null = null;
let snapLoadPromise: Promise<boolean> | null = null;

function readEnvFallbackConfig(): MidtransConfigResponse {
  return {
    client_key: (process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || '').trim(),
    is_production: false,
    snap_js_url: (process.env.NEXT_PUBLIC_MIDTRANS_SNAP_URL || DEFAULT_SANDBOX_SNAP_URL).trim(),
  };
}

export async function getResolvedMidtransConfig(): Promise<MidtransConfigResponse> {
  if (cachedConfig && cachedConfig.client_key) {
    return cachedConfig;
  }

  if (!configPromise) {
    configPromise = (async () => {
      const envFallback = readEnvFallbackConfig();
      try {
        const res = await getMidtransConfig();
        const backendClientKey = res.data?.client_key?.trim() || '';
        const resolved: MidtransConfigResponse = {
          client_key: backendClientKey || envFallback.client_key,
          is_production: Boolean(res.data?.is_production),
          snap_js_url:
            res.data?.snap_js_url?.trim() ||
            envFallback.snap_js_url ||
            DEFAULT_SANDBOX_SNAP_URL,
        };
        if (resolved.client_key) {
          cachedConfig = resolved;
        }
        return resolved;
      } catch {
        if (envFallback.client_key) {
          cachedConfig = envFallback;
        }
        return envFallback;
      } finally {
        configPromise = null;
      }
    })();
  }

  return configPromise;
}

export async function loadMidtransSnapScript(): Promise<boolean> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }

  if (typeof window.snap?.pay === 'function') {
    return true;
  }

  if (!snapLoadPromise) {
    snapLoadPromise = (async () => {
      const config = await getResolvedMidtransConfig();
      if (!config.client_key) {
        return false;
      }

      if (typeof window.snap?.pay === 'function') {
        return true;
      }

      const existing = document.getElementById(SNAP_SCRIPT_ID) as HTMLScriptElement | null;
      if (existing) {
        const existingSrc = existing.getAttribute('src') || '';
        const existingKey = existing.getAttribute('data-client-key') || '';
        if (existingSrc === config.snap_js_url && existingKey === config.client_key) {
          return waitForSnapScript(existing);
        }
        existing.remove();
      }

      const script = document.createElement('script');
      script.id = SNAP_SCRIPT_ID;
      script.src = config.snap_js_url || DEFAULT_SANDBOX_SNAP_URL;
      script.setAttribute('data-client-key', config.client_key);
      script.async = true;

      const loadPromise = waitForSnapScript(script);
      document.body.appendChild(script);
      return loadPromise;
    })().finally(() => {
      snapLoadPromise = null;
    });
  }

  return snapLoadPromise;
}

function waitForSnapScript(script: HTMLScriptElement): Promise<boolean> {
  if (typeof window.snap?.pay === 'function') {
    return Promise.resolve(true);
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      script.removeEventListener('load', onLoad);
      script.removeEventListener('error', onError);
      resolve(ok);
    };

    const onLoad = () => finish(typeof window.snap?.pay === 'function');
    const onError = () => finish(false);
    const timer = setTimeout(() => {
      finish(typeof window.snap?.pay === 'function');
    }, 10000);

    script.addEventListener('load', onLoad);
    script.addEventListener('error', onError);
  });
}

export async function openMidtransSnap(options: {
  snapToken?: string | null;
  snapUrl?: string | null;
  callbacks?: MidtransSnapCallbacks;
}): Promise<'popup' | 'redirect' | 'unavailable'> {
  const { snapToken, snapUrl, callbacks } = options;

  if (snapToken) {
    const ready = await loadMidtransSnapScript();
    if (ready && typeof window !== 'undefined' && typeof window.snap?.pay === 'function') {
      window.snap.pay(snapToken, callbacks);
      return 'popup';
    }
  }

  if (snapUrl && typeof window !== 'undefined') {
    const opened = window.open(snapUrl, '_blank', 'noopener,noreferrer');
    if (!opened) {
      window.location.assign(snapUrl);
    }
    return 'redirect';
  }

  return 'unavailable';
}
