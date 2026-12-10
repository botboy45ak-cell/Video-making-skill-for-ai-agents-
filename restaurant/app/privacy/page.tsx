import type { Metadata } from "next";
import { SITE } from "@/lib/site";
export const metadata: Metadata = { title: "Privacy policy" };
export default function Privacy() {
  return (
    <section><div className="container form" style={{ maxWidth: 760 }}>
      <h1>Privacy Policy</h1>
      <p className="notice">Template for demo purposes. Have a lawyer review before going live.</p>
      <p>We collect only what we need to deliver your order: your name, mobile number and delivery address. We do not store card details; payments are handled by our payment partner.</p>
      <p>Your data is used only to process and deliver your order and to contact you about it. We keep order records for accounting as required by Indian law, and you can ask us to review or delete your personal data by contacting {SITE.email}.</p>
    </div></section>
  );
}
