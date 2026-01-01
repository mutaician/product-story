import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Product Story - Transform Before → After Stories",
  description: "Create engaging social media content from your product transformation stories using MiniMax AI.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <div className="bg-amber-500/20 border-b border-amber-500/30 text-amber-200 px-4 py-2 text-center text-sm backdrop-blur-md sticky top-0 z-50">
          ⚠️ <strong>Project Status: Incomplete</strong> - MiniMax API credits have been depleted. Some features may not work.
        </div>
        {children}
      </body>
    </html>
  );
}
