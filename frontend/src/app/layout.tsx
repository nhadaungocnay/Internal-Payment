// Root layout - provides HTML structure required by Next.js.
// Providers are in [locale]/layout.tsx to maintain locale-awareness.
import { Inter } from "next/font/google";

const inter = Inter({ subsets: ["latin"] });

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html>
      <body className={inter.className}>{children}</body>
    </html>
  );
}
