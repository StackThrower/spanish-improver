import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Spanish Improver · Lucía",
  description: "Practise Spanish conversation with Lucía. Your mistakes are underlined and explained in English or Ukrainian.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
