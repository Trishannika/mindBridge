import { Inter, Noto_Sans_Bengali } from "next/font/google";
import AppShell from "../components/AppShell.js";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const bengali = Noto_Sans_Bengali({
  subsets: ["bengali"],
  variable: "--font-bengali",
  display: "swap",
});

export const metadata = {
  title: "MindBridge Companion",
  description: "Design demonstration of a rule-based nudge companion. Not a clinical tool.",
};

// Sets the saved theme and language before first paint (no flash).
const bootScript = `try{var d=document.documentElement,t=JSON.parse(localStorage.getItem("mindbridge.theme"));if(t==="dark"||(!t&&matchMedia("(prefers-color-scheme: dark)").matches))d.classList.add("dark");if(JSON.parse(localStorage.getItem("mindbridge.lang"))==="bn")d.lang="bn"}catch(e){}`;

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
