import Link from "next/link";
import { read, type MenuItem } from "@/lib/db";
import { SITE } from "@/lib/site";
import { DishCard } from "@/components/DishCard";
import { MENU_GROUPS } from "@/lib/menu-seed";
import { formatMoney } from "@/lib/site";

export const dynamic = "force-dynamic";

const SIGNATURE_IDS = ["m-litti", "m-butter-chicken", "m-biryani"];

export default async function Home() {
  const { menu, roomTypes } = await read((db) => ({ menu: db.menu as MenuItem[], roomTypes: db.roomTypes }));
  const signature = SIGNATURE_IDS.map((id) => menu.find((m) => m.id === id)).filter((m): m is MenuItem => Boolean(m));

  return (
    <>
      {/* 01 · HERO */}
      <section className="hero" aria-label="Welcome">
        <img className="hero-img" src="/images/hero.jpg" alt="A table set with butter chicken, biryani, naan and fresh salad" />
        <div className="container hero-inner">
          <div className="hero-content">
            <span className="eyebrow">{SITE.city} · Restaurant &amp; Hotel</span>
            <h1>Recipes passed down, <em>served fresh</em> every day.</h1>
            <p className="lead">{SITE.tagline}. Dine with us, order online, or stay the night in one of our rooms and suites.</p>
            <div className="btn-row">
              <Link className="btn" href="/menu">Order online</Link>
              <Link className="btn secondary" href="/rooms">Book a room</Link>
            </div>
          </div>
        </div>
      </section>

      {/* 01b · WHAT WE SERVE */}
      <section className="block tight serves" id="serves" aria-labelledby="serves-title">
        <div className="container">
          <SectionHead no="01" eyebrow="What we serve" title="Four kinds of menu, one kitchen" id="serves-title" />
          <div className="serve-grid">
            {MENU_GROUPS.map((g) => (
              <Link key={g.slug} href={`/menu#${g.slug}`} className="serve-card">
                <h3>{g.label}</h3>
                <p className="muted small">{g.blurb}</p>
                <ul>
                  {g.categories.map((c) => <li key={c}>{c}</li>)}
                </ul>
                <span className="tile-link">Browse {g.label.toLowerCase()} →</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 02 · TWO WAYS TO ENJOY */}
      <section className="block" id="explore">
        <div className="container">
          <SectionHead no="02" eyebrow="Explore" title="Two ways to enjoy Spice Garden" />
          <div className="two-up">
            <Link href="/menu" className="tile">
              <img src="/images/thali.jpg" alt="" aria-hidden="true" />
              <div className="tile-body">
                <span className="eyebrow">Restaurant &amp; takeaway</span>
                <h3>Dine in or order online</h3>
                <p>Vegetarian, non-vegetarian, sweets and drinks, with fresh prices and live order tracking.</p>
                <span className="tile-link">View the menu →</span>
              </div>
            </Link>
            <Link href="/rooms" className="tile">
              <img src="/images/hotel-suite.jpg" alt="" aria-hidden="true" />
              <div className="tile-body">
                <span className="eyebrow">Rooms &amp; suites</span>
                <h3>Stay with us</h3>
                <p>Four room types from ₹4,500 a night, with live availability, instant confirmation and check-in from your phone.</p>
                <span className="tile-link">Check availability →</span>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* 03 · STORY */}
      <section className="block tight" id="story">
        <div className="container split">
          <img className="frame" src="/images/interior.jpg" alt="Warmly lit restaurant dining room at dusk" />
          <div>
            <SectionHead no="03" eyebrow="Our story" title="Cooked slowly, the way home cooking should be." plain />
            <p className="muted">Every masala is ground fresh each morning. Our litti is roasted over charcoal, our dal is simmered for hours, and our breads come straight from the clay oven.</p>
            <ul className="checks">
              <li>Fresh ingredients from local markets in Bihar</li>
              <li>Vegetarian and non-vegetarian menus, clearly marked</li>
              <li>Dine in, takeaway, delivery, or stay the night</li>
            </ul>
          </div>
        </div>
      </section>

      {/* 04 · SIGNATURE DISHES */}
      <section className="block tight">
        <div className="container">
          <div className="section-row">
            <SectionHead no="04" eyebrow="Signature dishes" title="Guests come back for these" />
            <Link className="btn light-ghost" href="/menu">Full menu →</Link>
          </div>
          <div className="dish-grid">
            {signature.map((item) => (
              <DishCard key={item.id} item={item} />
            ))}
          </div>
        </div>
      </section>

      {/* 05 · ROOMS PREVIEW */}
      <section className="block band-light" id="rooms">
        <div className="container">
          <div className="section-row">
            <SectionHead no="05" eyebrow="Rooms & suites" title="Your home away from home" />
            <Link className="btn dark" href="/rooms">See all rooms →</Link>
          </div>
          <div className="room-preview">
            {roomTypes.map((rt) => (
              <Link key={rt.id} href="/rooms" className="mini-room">
                <img src={rt.image} alt={rt.name} loading="lazy" />
                <div>
                  <h3>{rt.name}</h3>
                  <p className="muted small">{rt.size} · sleeps {rt.capacity}</p>
                  <p className="price-sm">{formatMoney(rt.pricePaise)} <span className="muted">/ night</span></p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 06 · WHY US (dark band) */}
      <section className="block band">
        <div className="container">
          <SectionHead no="06" eyebrow="Why choose us" title="Simple, safe and always on time" dark />
          <div className="feature-grid">
            <div className="feature">
              <div className="num">01</div>
              <h3>Honest prices</h3>
              <p>Your total is calculated from our menu and rate card, so what you see is what you pay, tax included.</p>
            </div>
            <div className="feature">
              <div className="num">02</div>
              <h3>Secure payments</h3>
              <p>Pay with UPI, cards or net banking, or settle at the hotel. Every payment is verified before confirmation.</p>
            </div>
            <div className="feature">
              <div className="num">03</div>
              <h3>Live tracking</h3>
              <p>Follow your food order from kitchen to door, and your booking from confirmation to checkout.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 07 · CTA */}
      <section className="cta-band">
        <img src="/images/hero.jpg" alt="" aria-hidden="true" />
        <div className="container">
          <span className="eyebrow" style={{ color: "var(--gold)" }}>Hungry or on holiday?</span>
          <h2>Your table or your room is ready.</h2>
          <div className="btn-row" style={{ justifyContent: "center", marginTop: 26 }}>
            <Link className="btn" href="/menu">Order online</Link>
            <Link className="btn secondary" href="/rooms">Book a room</Link>
          </div>
        </div>
      </section>
    </>
  );
}

function SectionHead({ no, eyebrow, title, plain, dark, id }: { no: string; eyebrow: string; title: string; plain?: boolean; dark?: boolean; id?: string }) {
  return (
    <div className={`section-head${plain ? " plain" : ""}`}>
      <span className="eyebrow" style={dark ? { color: "var(--gold)" } : undefined}>{no} · {eyebrow}</span>
      <h2 id={id} style={dark ? { color: "#fff" } : undefined}>{title}</h2>
    </div>
  );
}
