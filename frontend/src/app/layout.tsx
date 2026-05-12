import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";

const inter = Inter({ subsets: ["latin"], variable: "--font-geist-sans" });

export const metadata: Metadata = {
  title: {
    default: "FlowMind AI – AI Workflow Automation Platform",
    template: "%s | FlowMind AI",
  },
  description:
    "Build powerful AI-driven workflows, automate repetitive tasks, and connect all your apps with FlowMind AI — the intelligent automation platform for modern businesses.",
  keywords: ["AI automation", "workflow builder", "no-code automation", "AI agents", "business automation"],
  authors: [{ name: "FlowMind AI" }],
  creator: "FlowMind AI",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://flowmind.ai",
    title: "FlowMind AI – AI Workflow Automation",
    description: "Build powerful AI-driven workflows for your business",
    siteName: "FlowMind AI",
  },
  twitter: {
    card: "summary_large_image",
    title: "FlowMind AI",
    description: "AI Workflow Automation Platform",
  },
  robots: { index: true, follow: true },
  icons: { icon: "/favicon.ico" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a1a" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
