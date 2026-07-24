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
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002';
      const res = await fetch(`${apiUrl}/system-setup/status`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
        cache: 'no-store',
      });

      if (res.ok) {
        const data = await res.json();
        if (data.needsSetup) {
          // If system needs setup, redirect to /setup (without locale prefix)
          return NextResponse.redirect(new URL('/setup', request.url));
        }
      }
    } catch (error) {
      console.error('Middleware: Failed to fetch setup status', error);
    }
  }

  // --- Locale handling via next-intl ---
  // Skip locale handling for /setup path (without locale prefix)
  if (pathname === '/setup') {
    return NextResponse.next();
  }

  return intlMiddleware(request);
}

export const config = {
  // Match all paths except those starting with certain prefixes
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api).*)'],
};
