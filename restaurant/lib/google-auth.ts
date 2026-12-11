import { createRemoteJWKSet, jwtVerify } from "jose";
import { env } from "./env";

// Google's public signing keys. The ID token is checked against them, so it cannot be forged.
const GOOGLE_KEYS = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));

export class GoogleAuthError extends Error {}

export async function verifyGoogleCredential(credential: string): Promise<{ sub: string; email: string; name: string }> {
  if (!env.googleClientId) throw new GoogleAuthError("Google sign-in is not set up yet.");
  try {
    const { payload } = await jwtVerify(credential, GOOGLE_KEYS, {
      issuer: ["https://accounts.google.com", "accounts.google.com"],
      audience: env.googleClientId, // the token must have been issued for OUR app
    });
    if (payload.email_verified !== true || typeof payload.email !== "string" || typeof payload.sub !== "string") {
      throw new GoogleAuthError("Your Google email is not verified.");
    }
    return { sub: payload.sub, email: payload.email.toLowerCase(), name: typeof payload.name === "string" ? payload.name : "" };
  } catch (err) {
    if (err instanceof GoogleAuthError) throw err;
    throw new GoogleAuthError("Google sign-in could not be verified. Please try again.");
  }
}
