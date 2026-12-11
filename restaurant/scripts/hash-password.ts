import { hashPassword } from "../lib/password";

// Usage: npm run hash-password -- "your-strong-password"
// Paste the printed line into .env.local.
// Bcrypt hashes contain "$" signs, which env loaders treat as variables, so they are escaped as "\$".
const pw = process.argv[2];
if (!pw || pw.length < 12) {
  console.error("Use a password of at least 12 characters.");
  process.exit(1);
}
hashPassword(pw).then((h) => console.log(`ADMIN_PASSWORD_HASH=${h.replace(/\$/g, "\\$")}`));
