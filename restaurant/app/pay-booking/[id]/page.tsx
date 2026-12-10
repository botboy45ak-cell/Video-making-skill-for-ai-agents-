import type { Metadata } from "next";
import { PaymentDemo } from "@/components/PaymentDemo";
export const metadata: Metadata = { title: "Payment (demo)", robots: { index: false } };
export default async function PayBookingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <section className="page-banner short"><div className="container"><PaymentDemo orderId={id} kind="booking" /></div></section>;
}
