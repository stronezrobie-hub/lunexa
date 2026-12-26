import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Lunexa — Your world. Your colors. Your people.",
  description: "Lunexa is your space to share moments, find your people, and make the experience your own.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pl">
      <body>{children}</body>
    </html>
  );
}