import type { Metadata } from "next";
import { SITE } from "@/lib/site";
export const metadata: Metadata = { title: "Terms of service" };
export default function Terms() {
  return (
    <section><div className="container form" style={{ maxWidth: 760 }}>
      <h1>Terms of Service</h1>
      <p className="notice">Template for demo purposes. Have a lawyer review before going live.</p>
      <p>Prices are shown in Indian Rupees and include applicable tax. The final amount is calculated and confirmed by our system at checkout. We may cancel an order if an item is unavailable, in which case any payment is refunded in full.</p>
      <p>Questions? Contact {SITE.name} at {SITE.phone} or {SITE.email}.</p>
    </div></section>
  );
}
