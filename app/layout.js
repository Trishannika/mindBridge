import { Hind_Siliguri, Inter, Sora } from "next/font/google";
import AppShell from "../components/AppShell.js";
import { BOOT_SCRIPT } from "../lib/theme.js";
import { brandText } from "../data/brandText.js";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

// Bangla: Hind Siliguri (static weights 400 / 500 / 600 only).
const bengali = Hind_Siliguri({
  subsets: ["bengali"],
  weight: ["400", "500", "600"],
  variable: "--font-bengali",
  display: "swap",
});

// Sora: ONLY the "MindVero" wordmark and logo lockup (--font-wordmark).
const sora = Sora({
  subsets: ["latin"],
  weight: ["300", "400", "700"],
  variable: "--font-sora",
  display: "swap",
});

export const metadata = {
  title: brandText.pageTitle,
  description: "MindVero Companion: a study helper with gentle, rule-based nudges. Not a medical or counselling service.",
};

// The inline boot script (lib/theme.js) sets the saved theme (dark by
// default), language and text size before first paint (no flash). The html
// element also starts as data-theme="dark", so even without JavaScript the
// first paint is dark.

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      data-theme="dark"
      suppressHydrationWarning
      className={`${inter.variable} ${bengali.variable} ${sora.variable} antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT_SCRIPT }} />
      </head>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
