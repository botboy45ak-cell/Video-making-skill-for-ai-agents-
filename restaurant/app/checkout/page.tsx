import type { Metadata } from "next";
import { CheckoutForm } from "@/components/CheckoutForm";
export const metadata: Metadata = { title: "Checkout" };
export default function CheckoutPage() {
  return (
    <section style={{ paddingTop: 24 }}>
      <div className="container"><h1>Checkout</h1><CheckoutForm /></div>
    </section>
  );
}
