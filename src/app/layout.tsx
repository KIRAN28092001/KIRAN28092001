import type { Metadata, Viewport } from "next";
import { Barlow } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/ui/Toast";

export const metadata: Metadata = {
  title: { default: "Tool Connected", template: "%s · Tool Connected" },
  description: "Construction tool inventory, requests, approvals, transfers and barcode tracking.",
  applicationName: "Tool Connected",
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F5B800" },
    { media: "(prefers-color-scheme: dark)", color: "#111113" },
  ],
};

const barlow = Barlow({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-sans", display: "swap" });

// Apply the saved theme before paint to avoid a flash. Dark mode belongs to the sign-in and
// account pages only; the app itself always uses the warm workshop theme.
const themeScript = `try{var a=/^\\/(login|register|accept-invite|forgot-password|reset-password)(\\/|$)/.test(location.pathname);var t=localStorage.getItem('tc-theme');if(a&&(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches)))document.documentElement.classList.add('dark')}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={barlow.variable}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body id="tc">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
