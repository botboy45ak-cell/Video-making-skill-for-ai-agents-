import bcrypt from "bcryptjs";

// Passwords are never stored in plain text. bcrypt is slow on purpose,
// which makes stolen hashes very expensive to crack.
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  if (!hash) return false;
  return bcrypt.compare(password, hash);
}
