import { NextResponse } from 'next/server';

export function middleware(request) {
  const { pathname } = request.nextUrl;
  
  // Get the main frontend URL from environment variable
  const frontendUrl = process.env.NEXT_PUBLIC_UNLOCK_FRONTEND_URL || 'https://stage.herkey.com';
  
  // Allow health check endpoint (for monitoring/load balancers)
  if (pathname === '/api/health') {
    return NextResponse.next();
  }

  // Block root-level access (no path in URL)
  if (pathname === '/' || pathname === '') {
    console.log('🚫 Root access blocked, redirecting to main frontend:', frontendUrl);
    return NextResponse.redirect(new URL(frontendUrl));
  }

  // Define valid route patterns
  const validRoutes = [
    /^\/join-meeting\/[^/]+$/,  // Matches: /join-meeting/123
  ];

  // Check if the pathname matches any valid route
  const isValidRoute = validRoutes.some(pattern => pattern.test(pathname));

  if (isValidRoute) {
    // Valid route - allow access
    return NextResponse.next();
  }

  // Invalid route - redirect to main frontend
  console.log('🚫 Invalid route, redirecting to main frontend:', pathname);
  return NextResponse.redirect(new URL(frontendUrl));
}

// Configure which routes to run middleware on
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - robots.txt (SEO file)
     * - public folder files
     */
    '/((?!_next/static|_next/image|favicon.ico|robots.txt|images|.*\\.svg|.*\\.jpg|.*\\.png|.*\\.ico).*)',
  ],
};

