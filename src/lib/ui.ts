export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

export const ICON_SIZE = {
  xs: 14,
  sm: 16,
  md: 18,
  lg: 24,
  xl: 32,
} as const;

export const SIDEBAR_ASIDE_CLASS =
  'fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#e2e8f0] shadow-[0_-2px_10px_rgba(15,23,42,0.04)] px-2 pt-1.5 pb-[calc(0.5rem+env(safe-area-inset-bottom))] md:sticky md:top-0 md:bottom-auto md:left-auto md:right-auto md:z-20 md:bg-white md:backdrop-blur-none md:border-t-0 md:border-r md:shadow-none flex flex-col gap-4 w-full md:w-64 md:h-[100dvh] md:overflow-y-auto shrink-0 md:p-4 md:pt-5 select-none';

export const SIDEBAR_NAV_ITEM_BASE =
  'relative flex flex-col md:flex-row items-center justify-center md:justify-start gap-1 md:gap-2.5 min-h-[44px] py-1.5 px-2 md:h-10 md:py-0 md:px-3 rounded-lg text-[11px] md:text-[13px] leading-tight transition duration-150 ease-out text-center md:text-left whitespace-nowrap cursor-pointer active:scale-[0.98]';

export const SIDEBAR_NAV_ITEM_ACTIVE =
  'bg-[#eef4ff] text-[#1d56d8] font-semibold md:shadow-[inset_3px_0_0_#1d56d8]';

export const SIDEBAR_NAV_ITEM_INACTIVE =
  'text-[#64748b] font-medium hover:bg-[#f8fafc] hover:text-[#0f172a]';

export const BTN_PRIMARY =
  'inline-flex items-center justify-center gap-2 bg-[#1d56d8] hover:bg-[#1646b8] text-white font-semibold text-xs sm:text-sm h-10 px-4 rounded-lg transition duration-150 ease-out whitespace-nowrap cursor-pointer active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed';

export const BTN_SECONDARY =
  'inline-flex items-center justify-center gap-2 border border-[#e2e8f0] bg-white hover:bg-[#f8fafc] hover:border-[#cbd5e1] text-[#334155] hover:text-[#0f172a] font-semibold text-xs sm:text-sm h-10 px-4 rounded-lg transition duration-150 ease-out whitespace-nowrap cursor-pointer active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed';

export const INPUT_BASE =
  'w-full bg-[#f8fafc] border rounded-lg px-3.5 py-2.5 text-sm text-[#0f172a] outline-none focus:outline-none focus:bg-white transition duration-150 ease-out';
