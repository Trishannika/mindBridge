import { Hind_Siliguri, Inter } from "next/font/google";
import AppShell from "../components/AppShell.js";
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

export const metadata = {
  title: "MindBridge Companion",
  description: "MindBridge Companion: a study helper with gentle, rule-based nudges. Not a medical or counselling service.",
};

// Sets the saved theme, language and text size before first paint (no flash).
const bootScript = `try{var d=document.documentElement,t=JSON.parse(localStorage.getItem("mindbridge.theme"));if(t==="dark"||(!t&&matchMedia("(prefers-color-scheme: dark)").matches))d.classList.add("dark");if(JSON.parse(localStorage.getItem("mindbridge.lang"))==="bn")d.lang="bn";var z={small:"0.9",large:"1.15"}[JSON.parse(localStorage.getItem("mindbridge.textSize"))];if(z)d.style.setProperty("--ui-scale",z)}catch(e){}`;

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${bengali.variable} antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: bootScript }} />
      </head>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
