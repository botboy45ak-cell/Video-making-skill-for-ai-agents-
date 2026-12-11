import type { Metadata } from "next";
import { AdminLogin } from "@/components/AdminLogin";
export const metadata: Metadata = { title: "Staff login", robots: { index: false, follow: false } };
export default function LoginPage() {
  return <section style={{ paddingTop: 40 }}><div className="container"><AdminLogin /></div></section>;
}
