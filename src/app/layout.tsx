
import type { Metadata } from "next";
import type { ReactNode } from "react";

import "./globals.css";
import RoyalBazarChatbot from "@/components/RoyalBazarChatbot";

export const metadata: Metadata = {
  title: "Royal Bazar | Premium Men's Fashion",

  description:
    "Explore men's fashion, shoes, watches, wallets, bags and accessories at Royal Bazar Pakistan.",

  applicationName: "Royal Bazar",

  keywords: [
    "Royal Bazar",
    "Men's Fashion Pakistan",
    "Men's Shoes",
    "Men's Watches",
    "Men's Wallets",
    "Men's Accessories",
    "Online Shopping Pakistan",
  ],

  robots: {
    index: true,
    follow: true,
  },

  openGraph: {
    title: "Royal Bazar | Premium Men's Fashion",
    description:
      "Discover men's fashion, footwear and accessories at Royal Bazar.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        {children}
        <RoyalBazarChatbot />
      </body>
    </html>
  );
}
