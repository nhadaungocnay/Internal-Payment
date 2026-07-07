import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Paths to exclude from checking
  const excludedPaths = ['/_next', '/favicon.ico', '/api', '/setup'];
  const isExcluded = excludedPaths.some(p => pathname.startsWith(p));

  if (isExcluded) {
    return NextResponse.next();
  }

  try {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002';
    // Use fetch to check setup status from Backend
    const res = await fetch(`${apiUrl}/system-setup/status`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      // Important: prevent caching so it always gets the latest status
      cache: 'no-store',
    });

    if (res.ok) {
      const data = await res.json();
      if (data.needsSetup) {
        // If system needs setup and we are not on /setup, redirect to /setup
        return NextResponse.redirect(new URL('/setup', request.url));
      }
    }
  } catch (error) {
    console.error('Middleware: Failed to fetch setup status', error);
  }

  return NextResponse.next();
}

export const config = {
  // Match all paths except those starting with certain prefixes
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api).*)'],
};
