import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import dotenv from 'dotenv';
import Image from "next/image";
dotenv.config();

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "TRN Vortex Dashboard",
  description: "The Root Network Vortex Distribution Dashboard",
  icons: {
    icon: [
      {
        url: '/favicon.png',
        sizes: '32x32',
        type: 'image/png',
      }
    ],
    apple: [
      {
        url: '/favicon_big.png',
        sizes: '256x256',
        type: 'image/png',
      }
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-darker`}
      >
        <header className="bg-mid shadow-xl shadow-black pt-16 border-b border-light">
          <div className="max-w-[1800px] mx-auto py-4 px-10 sm:px-6 lg:px-10 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Image
                src="/TRN-Logo.svg"
                alt="TRN Logo"
                width={220}
                height={220}
                priority
              />
              {/* <h1 className="text-3xl font-bold text-primary pt-5">VORTEX DISTRIBUTION DASHBOARD</h1> */}
            </div>
            <span className="text-text text-lg italic font-bold self-end pb-2">Beta build</span>
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
