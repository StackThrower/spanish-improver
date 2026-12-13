import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Language Tutor",
  description: "Practise Spanish, English, French or Polish conversation with a tutor. Your mistakes are underlined and explained in English, Ukrainian or Russian.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
