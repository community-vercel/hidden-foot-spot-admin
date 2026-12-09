import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";

// Fonts come from a local system stack (see globals.css) instead of
// next/font/google: downloading from fonts.gstatic.com fails on machines
// without internet access to Google Fonts and blocks page rendering.

export const metadata: Metadata = {
  title: "Hidden Food Spots Admin",
  description: "Administration panel for the Hidden Food Spots platform",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
