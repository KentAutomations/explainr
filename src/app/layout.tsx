import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import AccessGate from "@/components/AccessGate";
import NavBar from "@/components/NavBar";
import ThemeApplier from "@/components/ThemeApplier";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Explainr",
  description: "Paste a YouTube link and get the video explained the way you want.",
};

// Sets the saved theme before the page paints, so dark mode doesn't flash white.
const themeScript = `try{var s=JSON.parse(localStorage.getItem('explainr.settings.v1')||'{}');var t=s.theme||'system';if(t==='system'){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-full flex-col font-sans">
        <ThemeApplier />
        <AccessGate />
        <NavBar />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
        <footer className="border-t border-line py-6 text-center text-xs text-muted">
          Explainr uses AI and can make mistakes. Check important details in the video itself.
        </footer>
      </body>
    </html>
  );
}
