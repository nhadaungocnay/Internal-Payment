import createMiddleware from 'next-intl/middleware';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { routing } from './routing';

// Create the next-intl middleware for locale handling
const intlMiddleware = createMiddleware(routing);

function isSetupPath(pathname: string): boolean {
  return pathname === '/setup' || /^\/[a-z]{2}\/setup$/.test(pathname);
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Paths to exclude from ALL middleware processing
  const excludedPaths = ['/_next', '/favicon.ico', '/api'];
  const isExcluded = excludedPaths.some(p => pathname.startsWith(p));

  if (isExcluded) {
    return NextResponse.next();
  }

  // --- Setup status check (runs before locale handling) ---
  if (!isSetupPath(pathname)) {
    try {
      const apiUrl =
        process.env.INTERNAL_API_URL ||
        process.env.NEXT_PUBLIC_API_URL ||
        'http://localhost:3002';
      const res = await fetch(`${apiUrl}/system-setup/status`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        cache: 'no-store',
        signal: AbortSignal.timeout(2000),
      });

      if (res.ok) {
        try {
          const data = await res.json();
          if (data && data.needsSetup) {
            // If system needs setup, redirect to /vi/setup so next-intl works
            return NextResponse.redirect(new URL('/vi/setup', request.url));
          }
        } catch {
          // If response body is not JSON (e.g. proxy HTML), ignore and proceed
        }
      }
    } catch (error) {
      console.error('Middleware: Failed to fetch setup status', error);
    }
  }

  // --- Locale handling via next-intl ---
  return intlMiddleware(request);
}

export const config = {
  // Match all paths except those starting with certain prefixes
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api).*)'],
};
