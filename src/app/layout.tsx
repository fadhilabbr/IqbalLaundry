import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import Providers from "@/components/providers/Providers";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Iqbal Laundry · Layanan Laundry Antar-Jemput",
    template: "%s | Iqbal Laundry",
  },
  description:
    "Layanan laundry kiloan, satuan, karpet, dan selimut dengan antar-jemput kurir, pembayaran QRIS instan, serta pelacakan status cucian real-time.",
  keywords: [
    "Iqbal Laundry",
    "laundry antar jemput",
    "laundry kiloan",
    "cuci setrika",
    "lacak laundry",
  ],
  openGraph: {
    title: "Iqbal Laundry · Layanan Laundry Antar-Jemput",
    description:
      "Pesan laundry online dengan jemput-antar kurir, estimasi biaya transparan, dan tracking real-time.",
    type: "website",
    locale: "id_ID",
    siteName: "Iqbal Laundry",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="id"
      className={`h-full antialiased ${plusJakartaSans.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-full flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
