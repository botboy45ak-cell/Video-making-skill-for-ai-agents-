// Login tokens can arrive in two ways:
//  - Authorization: Bearer <token>  (used inside the Arena preview, where browsers block cookies)
//  - the httpOnly session cookie    (used in a normal browser tab)
// The token is always verified by its signature, so either source is safe.
import { cookies } from "next/headers";

export function bearerToken(req: Request): string | undefined {
  const header = req.headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  if (match) return match[1];
  // Some preview proxies strip the standard Authorization header; this custom header is the backup.
  const backup = req.headers.get("x-spice-token")?.trim();
  return backup || undefined;
}

export async function tokenFromRequest(req: Request, cookieName: string): Promise<string | undefined> {
  return bearerToken(req) ?? (await cookies()).get(cookieName)?.value;
}
