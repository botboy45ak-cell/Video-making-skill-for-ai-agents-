import Link from "next/link";
import { read, type MenuItem } from "@/lib/db";
import { SITE, formatMoney } from "@/lib/site";
import { DishCard } from "@/components/DishCard";
import { MENU_GROUPS } from "@/lib/menu-seed";

export const dynamic = "force-dynamic";

const SIGNATURE_IDS = ["m-litti", "m-butter-chicken", "m-biryani"];

export default async function Home() {
  const { menu, roomTypes } = await read((db) => ({ menu: db.menu as MenuItem[], roomTypes: db.roomTypes }));
  const signature = SIGNATURE_IDS.map((id) => menu.find((m) => m.id === id)).filter((m): m is MenuItem => Boolean(m));

  return (
    <div className="ed">
      {/* HERO: dark, asymmetric, with a slow image reveal */}
      <section className="ed-hero" aria-label="Welcome">
        <div className="container ed-hero-grid">
          <div className="ed-hero-copy">
            <p className="ed-kicker ed-in" style={{ animationDelay: "0.05s" }}>{SITE.city} · Restaurant &amp; Hotel</p>
            <h1 className="ed-display">
              <span className="ed-in" style={{ animationDelay: "0.15s" }}>Recipes passed down,</span>
              <span className="ed-in" style={{ animationDelay: "0.3s" }}><em>served fresh</em> daily.</span>
            </h1>
            <p className="ed-lead ed-in" style={{ animationDelay: "0.45s" }}>
              {SITE.tagline}. Dine with us, order online, or stay the night in one of our rooms and suites.
            </p>
            <div className="ed-actions ed-in" style={{ animationDelay: "0.6s" }}>
              <Link className="btn" href="/menu">Order online</Link>
              <Link className="btn secondary" href="/rooms">Book a room</Link>
            </div>
            <dl className="ed-facts ed-in" style={{ animationDelay: "0.75s" }}>
              <div><dt>Menu</dt><dd>{menu.length} dishes</dd></div>
              <div><dt>Stays</dt><dd>{roomTypes.length} room types</dd></div>
              <div><dt>Where</dt><dd>{SITE.city}, Bihar</dd></div>
            </dl>
          </div>
          <figure className="ed-hero-media">
            <img src="/images/hero.jpg" alt="A table set with butter chicken, biryani, naan and fresh salad" />
            <figcaption>The house table: butter chicken, biryani and clay-oven naan.</figcaption>
          </figure>
        </div>
      </section>

      {/* INDEX: the four menus as an editorial list */}
      <section className="ed-section" id="serves" aria-labelledby="serves-title">
        <div className="container">
          <header className="ed-head ed-reveal">
            <p className="ed-kicker">Index · 01</p>
            <h2 id="serves-title">Four menus, one kitchen.</h2>
          </header>
          <ol className="ed-index">
            {MENU_GROUPS.map((g, i) => (
              <li key={g.slug} className="ed-reveal">
                <Link href={`/menu#${g.slug}`} className="ed-index-row">
                  <span className="ed-no">{String(i + 1).padStart(2, "0")}</span>
                  <span className="ed-index-name">{g.label}</span>
                  <span className="ed-index-blurb">{g.blurb}</span>
                  <span className="ed-arrow" aria-hidden="true">→</span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* STORY: large statement next to a photo */}
      <section className="ed-section ed-story" id="story" aria-labelledby="story-title">
        <div className="container ed-story-grid">
          <div className="ed-reveal">
            <p className="ed-kicker">Our story · 02</p>
            <h2 id="story-title" className="ed-statement">Ground fresh each morning. <em>Simmered for hours.</em></h2>
            <p className="muted">Every masala is ground fresh each morning. Our litti is roasted over charcoal, our dal is simmered for hours, and our breads come straight from the clay oven.</p>
            <ul className="ed-checks">
              <li>Fresh ingredients from local markets in Bihar</li>
              <li>Vegetarian and non-vegetarian menus, clearly marked</li>
              <li>Dine in, takeaway, delivery, or stay the night</li>
            </ul>
          </div>
          <figure className="ed-frame ed-reveal">
            <img src="/images/interior.jpg" alt="Warmly lit restaurant dining room at dusk" loading="lazy" />
          </figure>
        </div>
      </section>

      {/* SIGNATURE DISHES: staggered editorial layout */}
      <section className="ed-section" aria-labelledby="sig-title">
        <div className="container">
          <div className="ed-head-row ed-reveal">
            <div>
              <p className="ed-kicker">Signature dishes · 03</p>
              <h2 id="sig-title">Guests come back for these.</h2>
            </div>
            <Link className="ed-text-link" href="/menu">Full menu →</Link>
          </div>
          <div className="ed-dishes">
            {signature.map((item, i) => (
              <div key={item.id} className={`ed-dish ed-dish-${i} ed-reveal`}>
                <DishCard item={item} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ROOMS: price list */}
      <section className="ed-section ed-rooms" id="rooms" aria-labelledby="rooms-title">
        <div className="container">
          <div className="ed-head-row ed-reveal">
            <div>
              <p className="ed-kicker">Rooms &amp; suites · 04</p>
              <h2 id="rooms-title">Your home away from home.</h2>
            </div>
            <Link className="ed-text-link" href="/rooms">See all rooms →</Link>
          </div>
          <ul className="ed-room-list">
            {roomTypes.map((rt) => (
              <li key={rt.id} className="ed-reveal">
                <Link href="/rooms" className="ed-room-row">
                  <img src={rt.image} alt="" loading="lazy" />
                  <span className="ed-room-name">
                    <strong>{rt.name}</strong>
                    <span className="muted small">{rt.size} · sleeps {rt.capacity}</span>
                  </span>
                  <span className="ed-price">{formatMoney(rt.pricePaise)}<span className="muted small"> / night</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* WHY US */}
      <section className="ed-section ed-dark" aria-labelledby="why-title">
        <div className="container">
          <header className="ed-head ed-reveal">
            <p className="ed-kicker">Why choose us · 05</p>
            <h2 id="why-title">Simple, safe and always on time.</h2>
          </header>
          <div className="ed-pillars">
            <div className="ed-pillar ed-reveal">
              <span className="ed-no">01</span>
              <h3>Honest prices</h3>
              <p>Your total is calculated from our menu and rate card, so what you see is what you pay, tax included.</p>
            </div>
            <div className="ed-pillar ed-reveal">
              <span className="ed-no">02</span>
              <h3>Secure payments</h3>
              <p>Pay with UPI, cards or net banking, or settle at the hotel. Every payment is verified before confirmation.</p>
            </div>
            <div className="ed-pillar ed-reveal">
              <span className="ed-no">03</span>
              <h3>Live tracking</h3>
              <p>Follow your food order from kitchen to door, and your booking from confirmation to checkout.</p>
            </div>
          </div>
        </div>
      </section>

      {/* CLOSING CALL TO ACTION */}
      <section className="ed-closing">
        <img src="/images/hero.jpg" alt="" aria-hidden="true" loading="lazy" />
        <div className="container ed-closing-inner ed-reveal">
          <p className="ed-kicker">Hungry or on holiday?</p>
          <h2>Your table or your room is ready.</h2>
          <div className="ed-actions ed-actions-center">
            <Link className="btn" href="/menu">Order online</Link>
            <Link className="btn secondary" href="/rooms">Book a room</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
