import Link from "next/link";
export default function NotFound() {
  return <section><div className="container"><h1>Page not found</h1><p className="muted">The page you asked for does not exist.</p><Link className="btn" href="/">Go home</Link></div></section>;
}
