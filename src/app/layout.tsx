import type { Metadata } from "next";
import "./globals.css";
import AppShell from "@/components/app-shell";
import ServiceWorkerRegister from "@/components/service-worker-register";

export const metadata: Metadata = {
  title: "Lunexa — Your world. Your colors. Your people.",
  description: "Lunexa is your space to share moments, find your people, and make the experience your own.",
  manifest: "/manifest.json",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pl">
      <body><ServiceWorkerRegister/><AppShell>{children}</AppShell></body>
    </html>
  );
}