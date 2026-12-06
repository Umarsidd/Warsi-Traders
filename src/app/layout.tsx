import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Warsi Traders — Chicken Trading ERP",
  description:
    "Mobile-first Chicken Trading ERP for Warsi Traders: purchases, sales, FIFO inventory, customer & supplier ledgers, payments, and Profit & Loss.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Warsi Traders",
  },
  icons: {
    icon: "/icons/icon.svg",
    apple: "/icons/icon.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#790D26",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.className}>
      <body className="min-h-dvh bg-[#F7F5F2] text-[#1C1917] antialiased">
        {children}
      </body>
    </html>
  );
}
