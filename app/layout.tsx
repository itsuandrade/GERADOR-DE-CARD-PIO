import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import { AppStateProvider } from "@/components/AppStateProvider";
import { BottomNav } from "@/components/BottomNav";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Cardápio da Semana",
  description: "Gerador de cardápio semanal com receitas e lista de compras",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#c2410c",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full bg-stone-50 text-stone-900">
        <AppStateProvider>
          <main className="mx-auto w-full max-w-2xl px-4 pt-4 pb-28">{children}</main>
          <BottomNav />
        </AppStateProvider>
      </body>
    </html>
  );
}
