import Link from "next/link";
import { SITE } from "@/lib/site";

export default function Home() {
  return (
    <>
      <div className="hero">
        <div className="container">
          <h1>{SITE.name}</h1>
          <p>{SITE.tagline}</p>
          <p>📍 {SITE.city} · 🕘 {SITE.hours}</p>
          <div className="row" style={{ justifyContent: "flex-start" }}>
            <Link className="btn" href="/menu">Order online</Link>
            <Link className="btn secondary" href="/menu">View menu</Link>
          </div>
        </div>
      </div>
      <section>
        <div className="container grid">
          <div className="card"><h3>🔒 Secure ordering</h3><p className="muted">Prices are calculated on our server. Payments are verified with the gateway before an order is confirmed.</p></div>
          <div className="card"><h3>🚚 Fast delivery</h3><p className="muted">Track your order live from the moment it is placed until it reaches your door.</p></div>
          <div className="card"><h3>💳 Pay your way</h3><p className="muted">Pay online with UPI, cards or net banking, or choose cash on delivery.</p></div>
        </div>
      </section>
    </>
  );
}
