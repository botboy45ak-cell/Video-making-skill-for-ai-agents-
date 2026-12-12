import Link from "next/link";
import { read, type MenuItem } from "@/lib/db";
import { SITE, formatMoney } from "@/lib/site";
import { DishCard } from "@/components/DishCard";
import { QuickAdd } from "@/components/QuickAdd";
import { BookingBar } from "@/components/BookingBar";
import { MENU_GROUPS } from "@/lib/menu-seed";
import { getSettings } from "@/lib/settings";
import { searchAvailability } from "@/lib/bookings";
import { addDays, todayIST } from "@/lib/dates";

export const dynamic = "force-dynamic";

const SIGNATURE_IDS = ["m-litti", "m-butter-chicken", "m-biryani"];

// One photo per menu category, generated for this site.
const GROUP_PHOTOS: Record<string, string> = {
  veg: "/images/category-veg.jpg",
  "non-veg": "/images/category-non-veg.jpg",
  sweets: "/images/category-sweets.jpg",
  drinks: "/images/category-drinks.jpg",
};

export default async function Home() {
  const [{ menu, roomTypes }, settings] = await Promise.all([
    read((db) => ({ menu: db.menu as MenuItem[], roomTypes: db.roomTypes })),
    getSettings(),
  ]);
  const signature = SIGNATURE_IDS.map((id) => menu.find((m) => m.id === id)).filter((m): m is MenuItem => Boolean(m));

  // Live availability for tonight (1 night, 2 guests), so visitors see real numbers.
  const tonight = todayIST();
  const tomorrow = addDays(tonight, 1);
  let tonightRooms: Awaited<ReturnType<typeof searchAvailability>> | null = null;
  try {
    tonightRooms = await searchAvailability(tonight, tomorrow, 2);
  } catch {
    tonightRooms = null;
  }
  const freeFor = (id: string) => tonightRooms?.find((r) => r.roomType.id === id)?.available;

  return (
    <div className="ed">
      {/* FIRST SCREEN: food ordering first */}
      <section className="ed-hero" aria-label="Order food">
        <div className="container ed-hero-grid">
          <div className="ed-hero-copy">
            <p className="ed-status ed-in" style={{ animationDelay: "0.05s" }}>
              <span className={`ed-dot ${settings.acceptingOrders ? "on" : "off"}`} aria-hidden="true" />
              {settings.acceptingOrders ? "Open now · taking online orders" : "Online ordering is paused"}
              <span className="ed-status-hours"> · {settings.hours}</span>
            </p>
            <h1 className="ed-display">
              <span className="ed-in" style={{ animationDelay: "0.15s" }}>Order fresh food,</span>
              <span className="ed-in" style={{ animationDelay: "0.3s" }}><em>made today.</em></span>
            </h1>
            <p className="ed-lead ed-in" style={{ animationDelay: "0.42s" }}>
              Bihari and North Indian classics from our kitchen. Add to your cart, pay online or on delivery, and track it live.
            </p>
            <div className="ed-actions ed-in" style={{ animationDelay: "0.55s" }}>
              <Link className="btn" href="/menu">Order food</Link>
              <Link className="btn secondary" href="/menu">Browse full menu</Link>
            </div>
            <Link href="/rooms" className="ed-stay ed-in" style={{ animationDelay: "0.62s" }}>
              <span className="ed-stay-tag">Staying the night?</span>
              <span>Rooms from {formatMoney(Math.min(...roomTypes.map((r) => r.pricePaise)))} / night</span>
              <span aria-hidden="true" className="ed-stay-arrow">→</span>
            </Link>
            <div className="ed-quick ed-in" style={{ animationDelay: "0.7s" }} aria-label="Popular dishes">
              <p className="ed-book-label">Popular right now</p>
              <ul>
                {signature.map((item) => (
                  <li key={item.id}>
                    <span className="ed-quick-name">
                      <strong>{item.name}</strong>
                      <span className="muted small">{formatMoney(item.pricePaise)}</span>
                    </span>
                    <QuickAdd id={item.id} name={item.name} available={item.available} />
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <figure className="ed-hero-media">
            <img src="/images/hero.jpg" alt="A table set with butter chicken, biryani, naan and fresh salad" />
            <figcaption>The house table: butter chicken, biryani and clay-oven naan.</figcaption>
          </figure>
        </div>
      </section>

      {/* MENUS: quick links into the menu */}
      <section className="ed-section" id="serves" aria-labelledby="serves-title">
        <div className="container">
          <header className="ed-head ed-reveal">
            <p className="ed-kicker">Menus</p>
            <h2 id="serves-title">Four menus, one kitchen.</h2>
          </header>
          <ol className="ed-index">
            {MENU_GROUPS.map((g, i) => (
              <li key={g.slug} className="ed-reveal">
                <Link href={`/menu#${g.slug}`} className="ed-index-row">
                  <img className="ed-index-img" src={GROUP_PHOTOS[g.slug]} alt="" loading="lazy" />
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

      {/* ROOMS: prices and live tonight availability */}
      <section className="ed-section ed-rooms" id="rooms" aria-labelledby="rooms-title">
        <div className="container">
          <div className="ed-head-row ed-reveal">
            <div>
              <p className="ed-kicker">Rooms &amp; suites</p>
              <h2 id="rooms-title">Your home away from home.</h2>
            </div>
            <Link className="ed-text-link" href="/rooms">See all rooms →</Link>
          </div>
          <div className="ed-book ed-reveal">
            <p className="ed-book-label">Check room availability</p>
            <BookingBar />
          </div>
          <ul className="ed-room-list">
            {roomTypes.map((rt) => {
              const free = freeFor(rt.id);
              return (
                <li key={rt.id} className="ed-reveal">
                  <Link href="/rooms" className="ed-room-row">
                    <img src={rt.image} alt="" loading="lazy" />
                    <span className="ed-room-name">
                      <strong>{rt.name}</strong>
                      <span className="muted small">{rt.size} · sleeps {rt.capacity}</span>
                      {free !== undefined && (
                        <span className={`ed-free ${free > 0 ? "yes" : "no"}`}>
                          {free > 0 ? `${free} free tonight` : "Sold out tonight"}
                        </span>
                      )}
                    </span>
                    <span className="ed-price">{formatMoney(rt.pricePaise)}<span className="muted small"> / night</span></span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* CLOSING CALL TO ACTION */}
      <section className="ed-closing">
        <img src="/images/hero.jpg" alt="" aria-hidden="true" loading="lazy" />
        <div className="container ed-closing-inner ed-reveal">
          <p className="ed-kicker">Hungry or stay the night?</p>
          <h2>Your table or your room is ready.</h2>
          <div className="ed-actions ed-actions-center">
            <Link className="btn" href="/menu">Order food</Link>
            <Link className="btn secondary" href="/rooms">See rooms</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
