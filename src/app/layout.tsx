import type { Metadata } from "next";
import "./globals.css";
import AppShell from "@/components/app-shell";
import ServiceWorkerRegister from "@/components/service-worker-register";

export const metadata: Metadata = {
  title: "Lunexa — Twoja przestrzeń, Twoi ludzie.",
  description: "Dziel się chwilami, poznawaj ludzi i twórz własną przestrzeń na Lunexie.",
  manifest: "/manifest.json",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pl">
      <body><ServiceWorkerRegister/><AppShell>{children}</AppShell></body>
    </html>
  );
}