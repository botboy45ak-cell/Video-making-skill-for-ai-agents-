import Link from "next/link";
import type { RoomType } from "@/lib/db";
import { formatMoney } from "@/lib/site";

export type RoomResult = {
  roomType: RoomType;
  available: number;
  fits: boolean;
  nights: number;
  subtotalPaise: number;
  taxPaise: number;
  totalPaise: number;
};

export function RoomCard({ room, result, guests, checkIn, checkOut }: { room: RoomType; result?: RoomResult; guests: number; checkIn?: string; checkOut?: string }) {
  const hasDates = Boolean(checkIn && checkOut);
  const soldOut = result ? result.available < 1 : false;
  const tooSmall = result ? !result.fits : room.capacity < guests;
  const canBook = hasDates && !soldOut && !tooSmall;
  const bookHref = `/book?roomType=${encodeURIComponent(room.id)}&checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`;

  return (
    <article className="room">
      <img className="room-img" src={room.image} alt={`${room.name} at Spice Garden`} loading="lazy" />
      <div className="room-body">
        <div className="room-head">
          <div>
            <h3>{room.name}</h3>
            <p className="muted small">{room.size} · sleeps up to {room.capacity}</p>
          </div>
          <div className="room-price">
            <span className="price">{formatMoney(room.pricePaise)}</span>
            <span className="muted small">per night</span>
          </div>
        </div>
        <p>{room.description}</p>
        <ul className="chips" aria-label="Amenities">
          {room.amenities.map((a) => <li key={a}>{a}</li>)}
        </ul>

        {hasDates && result && (
          <div className={`avail ${soldOut || tooSmall ? "bad" : "ok"}`}>
            {tooSmall
              ? `Not suitable for ${guests} guests`
              : soldOut
                ? "Sold out for these dates"
                : `${result.available} ${result.available === 1 ? "room" : "rooms"} free · ${result.nights} ${result.nights === 1 ? "night" : "nights"} total ${formatMoney(result.totalPaise)} incl. tax`}
          </div>
        )}
        {!hasDates && <div className="avail neutral">Choose your dates above to see live availability.</div>}

        <div className="room-foot">
          {canBook ? (
            <Link className="btn" href={bookHref}>Book this room</Link>
          ) : (
            <button className="btn dark" disabled>{hasDates ? (tooSmall ? "Choose a larger room" : "Unavailable") : "Select dates"}</button>
          )}
        </div>
      </div>
    </article>
  );
}
