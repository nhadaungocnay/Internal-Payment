// Root layout - provides HTML structure required by Next.js.
// Providers are in [locale]/layout.tsx to maintain locale-awareness.

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html>
      <body className="antialiased">{children}</body>
    </html>
  );
}
