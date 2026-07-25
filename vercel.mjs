const backendOriginValue = process.env.CLIENTDESK_BACKEND_ORIGIN;

if (!backendOriginValue) {
  throw new Error(
    'CLIENTDESK_BACKEND_ORIGIN must be set to the HTTPS origin of the backend.'
  );
}

let backendOriginUrl;

try {
  backendOriginUrl = new URL(backendOriginValue);
} catch {
  throw new Error('CLIENTDESK_BACKEND_ORIGIN must be a valid URL.');
}

if (
  backendOriginUrl.protocol !== 'https:' ||
  backendOriginUrl.username ||
  backendOriginUrl.password ||
  backendOriginUrl.pathname !== '/' ||
  backendOriginUrl.search ||
  backendOriginUrl.hash
) {
  throw new Error(
    'CLIENTDESK_BACKEND_ORIGIN must be an HTTPS origin without credentials, a path, a query, or a fragment.'
  );
}

const backendOrigin = backendOriginUrl.origin;

export const config = {
  framework: 'angular',
  buildCommand: 'npm run build',
  outputDirectory: 'dist/clientdesk-frontend/browser',
  headers: [
    {
      source: '/api/(.*)',
      headers: [
        { key: 'Cache-Control', value: 'no-store' },
        { key: 'x-vercel-enable-rewrite-caching', value: '0' },
      ],
    },
    {
      source: '/(.*)',
      headers: [
        {
          key: 'Content-Security-Policy',
          value:
            "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'",
        },
        {
          key: 'Permissions-Policy',
          value:
            'camera=(), geolocation=(), microphone=(), payment=(), usb=()',
        },
        { key: 'Referrer-Policy', value: 'no-referrer' },
        {
          key: 'Strict-Transport-Security',
          value: 'max-age=31536000; includeSubDomains',
        },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'X-Frame-Options', value: 'DENY' },
      ],
    },
  ],
  rewrites: [
    {
      source: '/api/(.*)',
      destination: `${backendOrigin}/api/$1`,
    },
    {
      source: '/(.*)',
      destination: '/index.html',
    },
  ],
};
