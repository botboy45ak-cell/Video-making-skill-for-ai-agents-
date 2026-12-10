import Link from "next/link";
import { read, type MenuItem } from "@/lib/db";
import { SITE, formatMoney } from "@/lib/site";
import { DishCard } from "@/components/DishCard";

export const dynamic = "force-dynamic";

const SIGNATURE_IDS = ["m-litti", "m-butter-chicken", "m-biryani"];

export default async function Home() {
  const menu = await read((db) => db.menu as MenuItem[]);
  const signature = SIGNATURE_IDS.map((id) => menu.find((m) => m.id === id)).filter((m): m is MenuItem => Boolean(m));

  return (
    <>
      {/* HERO */}
      <section className="hero" aria-label="Welcome">
        <img className="hero-img" src="/images/hero.jpg" alt="A table set with butter chicken, biryani, naan and fresh salad" />
        <div className="container">
          <div className="hero-content">
            <span className="eyebrow">{SITE.city} · Authentic Bihari &amp; North Indian</span>
            <h1>Recipes passed down, <em>served fresh</em> every day.</h1>
            <p className="lead">{SITE.tagline}. Slow-cooked curries, clay-oven breads and the Bihari dishes our family has cooked for generations.</p>
            <div className="btn-row">
              <Link className="btn" href="/menu">Order online</Link>
              <Link className="btn secondary" href="/menu">Explore the menu</Link>
            </div>
          </div>
        </div>
        <div className="hero-meta">
          <div className="container">
            <span><strong>Hours</strong>{SITE.hours}</span>
            <span><strong>Location</strong>{SITE.city}</span>
            <span><strong>Call</strong>{SITE.phone}</span>
          </div>
        </div>
      </section>

      {/* STORY */}
      <section className="block" id="story">
        <div className="container split">
          <img className="frame" src="/images/interior.jpg" alt="Warmly lit restaurant dining room at dusk" />
          <div>
            <span className="eyebrow">Our story</span>
            <h2>Cooked slowly, the way home cooking should be.</h2>
            <p className="muted">Every masala is ground fresh each morning. Our litti is roasted over charcoal, our dal is simmered for hours, and our breads come straight from the clay oven.</p>
            <ul className="checks">
              <li>Fresh ingredients sourced from local markets in Bihar</li>
              <li>Vegetarian and non-vegetarian menus, clearly marked</li>
              <li>Dine in, takeaway, or delivered to your door</li>
            </ul>
            <p className="signature">— The Spice Garden kitchen</p>
          </div>
        </div>
      </section>

      {/* SIGNATURE DISHES */}
      <section className="block tight" style={{ paddingTop: 40 }}>
        <div className="container">
          <div className="row" style={{ alignItems: "flex-end", marginBottom: 36, flexWrap: "wrap" }}>
            <div>
              <span className="eyebrow">Signature dishes</span>
              <h2 style={{ marginBottom: 0 }}>Guests come back for these</h2>
            </div>
            <Link className="btn light-ghost" href="/menu">See full menu →</Link>
          </div>
          <div className="dish-grid">
            {signature.map((item) => (
              <DishCard key={item.id} item={item} />
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES (dark band) */}
      <section className="block band">
        <div className="container">
          <span className="eyebrow" style={{ color: "var(--gold)" }}>Why order with us</span>
          <h2>Simple, safe and always on time.</h2>
          <div className="feature-grid">
            <div className="feature">
              <div className="num">01</div>
              <h3>Freshly priced, every order</h3>
              <p>Your total is calculated fresh from our kitchen menu, so what you see at checkout is what you pay.</p>
            </div>
            <div className="feature">
              <div className="num">02</div>
              <h3>Secure payments</h3>
              <p>Pay with UPI, cards or net banking, or choose cash on delivery. Every payment is verified before confirmation.</p>
            </div>
            <div className="feature">
              <div className="num">03</div>
              <h3>Track your order live</h3>
              <p>From the kitchen to your doorstep, follow each step of your meal on your phone.</p>
            </div>
          </div>
        </div>
      </section>

      {/* DESSERT SPLIT */}
      <section className="block">
        <div className="container split reverse">
          <div className="text">
            <span className="eyebrow">Finish sweetly</span>
            <h2>Gulab jamun, warm in rose syrup.</h2>
            <p className="muted">Pair it with a chilled sweet lassi flecked with cardamom and pistachio. A traditional end to a long, happy meal.</p>
            <div className="btn-row" style={{ marginTop: 22 }}>
              <Link className="btn dark" href="/menu">Browse desserts &amp; drinks</Link>
            </div>
          </div>
          <img className="frame" src="/images/dessert-lassi.jpg" alt="Gulab jamun in rose syrup beside a glass of sweet lassi" />
        </div>
      </section>

      {/* VISIT */}
      <section className="block tight" id="visit" style={{ paddingTop: 40 }}>
        <div className="container split">
          <div>
            <span className="eyebrow">Visit us</span>
            <h2>Come hungry, leave happy.</h2>
            <p className="muted">We’re open every day. Walk in, call ahead, or order online and enjoy it at home.</p>
            <div className="visit-card" style={{ marginTop: 26 }}>
              <table className="hours-table">
                <tbody>
                  <tr><td><strong>Address</strong></td><td>{SITE.city}</td></tr>
                  <tr><td><strong>Hours</strong></td><td>{SITE.hours}</td></tr>
                  <tr><td><strong>Phone</strong></td><td><a href={`tel:${SITE.phone.replace(/\s/g, "")}`}>{SITE.phone}</a></td></tr>
                  <tr><td><strong>Email</strong></td><td><a href={`mailto:${SITE.email}`}>{SITE.email}</a></td></tr>
                  <tr><td><strong>Delivery fee</strong></td><td>{formatMoney(SITE.deliveryFee)}</td></tr>
                </tbody>
              </table>
            </div>
          </div>
          <img className="frame" src="/images/thali.jpg" alt="A traditional Indian thali with dal, curries, rice and roti" />
        </div>
      </section>

      {/* CTA */}
      <section className="cta-band">
        <img src="/images/hero.jpg" alt="" aria-hidden="true" />
        <div className="container">
          <span className="eyebrow" style={{ color: "var(--gold)" }}>Hungry yet?</span>
          <h2>Your table is ready when you are.</h2>
          <div className="btn-row" style={{ justifyContent: "center", marginTop: 26 }}>
            <Link className="btn" href="/menu">Order online now</Link>
          </div>
        </div>
      </section>
    </>
  );
}
