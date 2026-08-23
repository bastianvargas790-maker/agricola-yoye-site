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
  title: "Agrícola Yoye",
  description: "Gestión móvil privada de cultivos, riego y paneles operacionales.",
  manifest: "/app/manifest.webmanifest",
  other: {
    "codex-preview": "development",
  },
  icons: {
    icon: [
      { url: "/assets/icons/yoye-shortcut-192.png", type: "image/png", sizes: "192x192" },
      { url: "/assets/icons/yoye-shortcut-512.png", type: "image/png", sizes: "512x512" },
    ],
    shortcut: "/assets/icons/yoye-shortcut-192.png",
    apple: "/assets/icons/yoye-apple-touch-180.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es-CL">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
