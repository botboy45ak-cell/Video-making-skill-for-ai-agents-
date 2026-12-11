import type { Metadata } from "next";
import { OrderTracker } from "@/components/OrderTracker";
export const metadata: Metadata = { title: "Your order", robots: { index: false } };
export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <section style={{ paddingTop: 24 }}><div className="container"><h1>Order tracking</h1><OrderTracker orderId={id} /></div></section>;
}
