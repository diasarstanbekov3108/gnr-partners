import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GNR Partners | Gayrimenkul & Danışmanlık",
  description: "İstanbul ve Antalya'da satış, kiralama ve yatırım danışmanlığı.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
