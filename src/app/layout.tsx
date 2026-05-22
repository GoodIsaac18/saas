import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SaaS de catálogos no-code",
  description: "Plataforma multitenant para crear catálogos online sin código."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}