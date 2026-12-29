import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import { Toaster } from "react-hot-toast";
// @ts-ignore - Next.js provides global CSS type declarations at runtime.
import "./globals.css";
import { AuthProvider } from "@/lib/store";
import { Assistant } from "@/components/Assistant";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "CodeForge — Multi-Agent Code Review Platform",
  description:
    "CodeForge reviews code snippets, repositories, and pull requests using specialized agents and adversarial verification.",
};

const themeInitScript = `(function(){try{var t=localStorage.getItem('theme');var r=document.documentElement;if(t==='dark'){r.classList.remove('light');r.classList.add('dark');}else{r.classList.add('light');r.classList.remove('dark');}}catch(e){}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`light ${jakarta.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="font-sans antialiased bg-cf-canvas text-cf-ink">
        <AuthProvider>
          {children}
          <Assistant />
          <Toaster
            position="bottom-right"
            toastOptions={{
              duration: 3400,
              style: {
                background: "var(--surface)",
                color: "var(--text-primary)",
                border: "1px solid var(--border-color)",
                fontSize: "13px",
                boxShadow: "var(--shadow-elevated)",
              },
              success: {
                iconTheme: { primary: "var(--success)", secondary: "var(--surface)" },
              },
              error: {
                iconTheme: { primary: "var(--danger)", secondary: "var(--surface)" },
              },
            }}
          />
        </AuthProvider>
      </body>
    </html>
  );
}
