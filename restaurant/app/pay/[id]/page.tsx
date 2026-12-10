import type { Metadata } from "next";
import { PaymentDemo } from "@/components/PaymentDemo";
export const metadata: Metadata = { title: "Payment (demo)", robots: { index: false } };
export default async function PayPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <section style={{ paddingTop: 24 }}><div className="container"><PaymentDemo orderId={id} /></div></section>;
}
