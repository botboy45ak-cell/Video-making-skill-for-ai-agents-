import type { MenuItem } from "@/lib/db";
import { Money } from "./Money";

export function DishCard({ item, action }: { item: MenuItem; action?: React.ReactNode }) {
  return (
    <article className="dish">
      {item.image ? (
        <img className="dish-img" src={item.image} alt={item.name} loading="lazy" />
      ) : (
        // No verified photo yet: show a neutral panel instead of an unrelated picture.
        <div className="dish-img dish-placeholder" role="img" aria-label={`${item.name} (photo coming soon)`}>
          <span aria-hidden="true">{item.emoji}</span>
        </div>
      )}
      <div className="dish-body">
        <div className="dish-tags">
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
