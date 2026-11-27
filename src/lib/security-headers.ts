/**
 * Security headers for every response, set in next.config.ts.
 *
 * The CSP uses 'unsafe-inline' instead of nonces (see the Next.js CSP guide, "Without Nonces"):
 * nonces would make every page dynamic and lose static/partial prerendering. Inline scripts are
 * Next's own bootstrap plus the theme script in layout.tsx; there is no user-supplied HTML.
 */
export function contentSecurityPolicy({ dev }: { dev: boolean }) {
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    // Vercel Analytics loads a debug script from va.vercel-scripts.com in development; in
    // production it is served from this site's own /_vercel/insights, so 'self' covers it.
    "script-src": [
      "'self'",
      "'unsafe-inline'",
      ...(dev ? ["'unsafe-eval'", "https://va.vercel-scripts.com"] : []),
    ],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "blob:", "data:", "https://www.themealdb.com"],
    "font-src": ["'self'"],
    "connect-src": ["'self'"],
    "frame-src": ["https://www.youtube-nocookie.com"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };
  const lines = Object.entries(directives).map(([name, values]) => `${name} ${values.join(" ")}`);
  if (!dev) lines.push("upgrade-insecure-requests");
  return lines.join("; ");
}

export function securityHeaders({ dev }: { dev: boolean }) {
  return [
    { key: "Content-Security-Policy", value: contentSecurityPolicy({ dev }) },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: "DENY" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), screen-wake-lock=(self)",
    },
  ];
}
