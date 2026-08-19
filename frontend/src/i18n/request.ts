import { getRequestConfig } from 'next-intl/server';
import { routing } from '../routing';

export default getRequestConfig(async ({ requestLocale }) => {
  // This typically corresponds to the `[locale]` segment
  let locale = await requestLocale;
  if (!locale || !routing.locales.includes(locale as any)) {
    locale = routing.defaultLocale;
  }

  let messages = {};
  try {
    const res = await fetch(`http://localhost:3000/api/translations/${locale}`, {
      next: { tags: ['translations', `translations-${locale}`] }
    });
    if (res.ok) {
      messages = await res.json();
    } else {
      messages = (await import(`../messages/${locale}.json`)).default;
    }
  } catch (error) {
    console.error('Failed to fetch translations from API, falling back to local JSON', error);
    messages = (await import(`../messages/${locale}.json`)).default;
  }

  return {
    locale,
    messages,
  };
});
