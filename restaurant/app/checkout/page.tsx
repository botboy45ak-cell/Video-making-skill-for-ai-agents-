import type { Metadata } from "next";
import { CheckoutForm } from "@/components/CheckoutForm";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Checkout" };
export const dynamic = "force-dynamic";

export default async function CheckoutPage() {
  const s = await getSettings();
  return (
    <section style={{ paddingTop: 24 }}>
      <div className="container">
        <h1>Checkout</h1>
        <CheckoutForm settings={{ deliveryFeePaise: s.deliveryFeePaise, taxRateBasisPoints: s.taxRateBasisPoints, acceptingOrders: s.acceptingOrders }} />
      </div>
    </section>
  );
}
