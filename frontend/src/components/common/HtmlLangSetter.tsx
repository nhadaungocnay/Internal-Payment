'use client';

import { useEffect } from 'react';

/**
 * Sets the <html lang> attribute on the root <html> element.
 * This is needed because Next.js 16 requires <html>/<body> in the root layout,
 * but we only know the locale inside [locale]/layout.tsx.
 */
export default function HtmlLangSetter({ locale }: { locale: string }) {
  useEffect(() => {
    if (document.documentElement.lang !== locale) {
      document.documentElement.lang = locale;
    }
  }, [locale]);

  return null;
}
