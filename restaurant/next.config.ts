import type { NextConfig } from "next";

// Security headers sent with every response. They block clickjacking,
// MIME sniffing, downgrade attacks, and limit what scripts a page may load.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https://checkout.razorpay.com https://accounts.google.com",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: https:",
      "font-src 'self' data:",
      "connect-src 'self' https://api.razorpay.com https://accounts.google.com",
      "frame-src https://api.razorpay.com https://checkout.razorpay.com https://accounts.google.com",
      // Only the Arena preview (and the sandbox preview domain) may show this site in a frame.
      // Every other website is still blocked (clickjacking protection).
      "frame-ancestors 'self' https://arena.ai https://*.arena.ai https://*.e2b.app",
      "base-uri 'self'",
      "form-action 'self' https://api.razorpay.com",
      "object-src 'none'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false, // do not advertise the framework
  reactStrictMode: true,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
