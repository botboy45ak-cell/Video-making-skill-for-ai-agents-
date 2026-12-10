import type { MenuItem } from "@/lib/db";
import { Money } from "./Money";

export function DishCard({ item, action }: { item: MenuItem; action?: React.ReactNode }) {
  return (
    <article className="dish">
      <img className="dish-img" src={item.image ?? "/images/hero.jpg"} alt={`${item.name}`} loading="lazy" />
      <div className="dish-body">
        <div className="row" style={{ justifyContent: "flex-start", gap: 8, marginBottom: 8 }}>
          <span className={item.vegetarian ? "tag" : "tag nonveg"}>{item.vegetarian ? "Veg" : "Non-veg"}</span>
          {!item.available && <span className="tag off">Unavailable</span>}
        </div>
        <h3>{item.name}</h3>
        <p>{item.description}</p>
        <div className="dish-foot">
          <Money paise={item.pricePaise} />
          {action}
        </div>
      </div>
    </article>
  );
}
