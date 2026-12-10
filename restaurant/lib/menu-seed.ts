import type { MenuItem } from "./db";

// Sample menu for the demo. Prices are in paise (100 paise = ₹1).
export const SEED_MENU: MenuItem[] = [
  { id: "m-litti", name: "Litti Chokha", description: "Sattu-stuffed wheat balls with spiced mashed brinjal and tomato.", category: "Bihari Specials", pricePaise: 16000, vegetarian: true, available: true, emoji: "🥟", image: "/images/litti-chokha.jpg" },
  { id: "m-thali", name: "Bihari Thali", description: "Dal, sabzi, rice, roti, papad, salad and sweet.", category: "Bihari Specials", pricePaise: 25000, vegetarian: true, available: true, emoji: "🍛", image: "/images/thali.jpg" },
  { id: "m-mutton", name: "Mutton Curry", description: "Slow-cooked mutton in a rich onion-ginger gravy.", category: "Non-Veg Curries", pricePaise: 38000, vegetarian: false, available: true, emoji: "🍖", image: "/images/mutton-curry.jpg" },
  { id: "m-butter-chicken", name: "Butter Chicken", description: "Tandoori chicken in creamy tomato-butter sauce.", category: "Non-Veg Curries", pricePaise: 32000, vegetarian: false, available: true, emoji: "🍗", image: "/images/butter-chicken.jpg" },
  { id: "m-paneer", name: "Paneer Butter Masala", description: "Soft cottage cheese in buttery tomato gravy.", category: "Veg Curries", pricePaise: 26000, vegetarian: true, available: true, emoji: "🧀", image: "/images/paneer-butter-masala.jpg" },
  { id: "m-dal-tadka", name: "Dal Tadka", description: "Yellow lentils tempered with garlic and cumin.", category: "Veg Curries", pricePaise: 18000, vegetarian: true, available: true, emoji: "🥣", image: "/images/dal-tadka.jpg" },
  { id: "m-naan", name: "Butter Naan", description: "Clay-oven bread brushed with butter.", category: "Breads", pricePaise: 4000, vegetarian: true, available: true, emoji: "🫓", image: "/images/hero.jpg" },
  { id: "m-biryani", name: "Chicken Biryani", description: "Fragrant basmati rice layered with spiced chicken.", category: "Rice", pricePaise: 28000, vegetarian: false, available: true, emoji: "🍚", image: "/images/biryani.jpg" },
  { id: "m-lassi", name: "Sweet Lassi", description: "Chilled yogurt drink with cardamom.", category: "Drinks", pricePaise: 9000, vegetarian: true, available: true, emoji: "🥛", image: "/images/dessert-lassi.jpg" },
  { id: "m-gulab", name: "Gulab Jamun", description: "Milk-solid dumplings soaked in rose syrup.", category: "Desserts", pricePaise: 7000, vegetarian: true, available: true, emoji: "🍮", image: "/images/dessert-lassi.jpg" },
];

export const MENU_CATEGORIES = ["Bihari Specials", "Veg Curries", "Non-Veg Curries", "Rice", "Breads", "Drinks", "Desserts"];
