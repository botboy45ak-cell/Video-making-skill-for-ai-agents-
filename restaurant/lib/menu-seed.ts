import type { MenuItem } from "./db";

// Menu structure: 4 top-level groups, each with sub-categories.
export const MENU_GROUPS: { slug: string; label: string; blurb: string; categories: string[] }[] = [
  { slug: "veg", label: "Vegetarian", blurb: "Garden-fresh dishes, from Bihari classics to paneer favourites.", categories: ["Veg Starters", "Paneer & Veg Curries", "Dal & Thali", "Breads", "Veg Rice"] },
  { slug: "non-veg", label: "Non-Vegetarian", blurb: "Clay-oven grills, slow-cooked curries and aromatic biryanis.", categories: ["Non-Veg Starters", "Chicken Curries", "Mutton & Fish", "Non-Veg Rice"] },
  { slug: "sweets", label: "Sweets & Desserts", blurb: "Traditional mithai and chilled desserts to finish your meal.", categories: ["Mithai", "Desserts"] },
  { slug: "drinks", label: "Drinks", blurb: "Lassis, fresh juices, chai and coffee.", categories: ["Lassi & Juices", "Chai & Coffee"] },
];

export const MENU_CATEGORIES = MENU_GROUPS.flatMap((g) => g.categories);

// Bump this when the seed menu changes. The database replaces its menu when the version differs.
export const MENU_VERSION = 6;

type Seed = Omit<MenuItem, "available" | "image"> & { image?: string };
const d = (id: string, name: string, description: string, category: string, rupees: number, vegetarian: boolean, emoji: string, image: string | undefined): Seed => ({
  id, name, description, category, pricePaise: rupees * 100, vegetarian, emoji, image,
});

const SEED: Seed[] = [
  // Vegetarian
  d("m-litti", "Litti Chokha", "Sattu-stuffed wheat balls with smoky mashed brinjal and tomato.", "Veg Starters", 160, true, "🥟", "/images/litti-chokha.jpg"),
  d("m-samosa", "Samosa Chaat", "Crisp samosas topped with chickpeas, yogurt, chutneys and sev.", "Veg Starters", 120, true, "🥗", "/images/samosa-chaat.jpg"),
  d("m-paneer", "Paneer Butter Masala", "Soft cottage cheese in a buttery tomato gravy.", "Paneer & Veg Curries", 260, true, "🧀", "/images/paneer-butter-masala.jpg"),
  d("m-palak-paneer", "Palak Paneer", "Paneer cubes in a silky spinach and garlic gravy.", "Paneer & Veg Curries", 240, true, "🥬", "/images/palak-paneer.jpg"),
  d("m-dal-tadka", "Dal Tadka", "Yellow lentils tempered with garlic, cumin and red chilli.", "Dal & Thali", 180, true, "🥣", "/images/dal-tadka.jpg"),
  d("m-thali", "Bihari Thali", "Dal, sabzi, rice, roti, papad, salad and a sweet.", "Dal & Thali", 250, true, "🍛", "/images/thali.jpg"),
  d("m-naan", "Butter Naan", "Clay-oven bread brushed with fresh butter.", "Breads", 40, true, "🫓", "/images/butter-naan.jpg"),
  d("m-roti", "Tandoori Roti", "Whole-wheat roti from the tandoor.", "Breads", 20, true, "🫓", "/images/tandoori-roti.jpg"),
  d("m-garlic-naan", "Garlic Naan", "Naan topped with garlic and coriander.", "Breads", 60, true, "🧄", "/images/garlic-naan.jpg"),
  d("m-pulao", "Vegetable Pulao", "Basmati rice with peas, carrots, cashews and whole spices.", "Veg Rice", 200, true, "🍚", "/images/veg-pulao.jpg"),
  d("m-veg-biryani", "Veg Biryani", "Fragrant basmati layered with seasonal vegetables and saffron.", "Veg Rice", 240, true, "🍛", "/images/veg-biryani.jpg"),
  // Non-vegetarian
  d("m-chicken-tikka", "Chicken Tikka", "Smoky tandoor-grilled chicken with mint chutney.", "Non-Veg Starters", 280, false, "🍗", "/images/chicken-tikka.jpg"),
  d("m-seekh", "Mutton Seekh Kebab", "Minced mutton kebabs with onion, ginger and green chilli.", "Non-Veg Starters", 360, false, "🍢", "/images/seekh-kebab.jpg"),
  d("m-butter-chicken", "Butter Chicken", "Tandoori chicken in a creamy tomato-butter sauce.", "Chicken Curries", 320, false, "🍗", "/images/butter-chicken.jpg"),
  d("m-chicken-curry", "Chicken Curry", "Home-style chicken curry with onion, tomato and whole spices.", "Chicken Curries", 280, false, "🍲", "/images/chicken-curry.jpg"),
  d("m-mutton", "Mutton Curry", "Slow-cooked mutton in a rich onion-ginger gravy.", "Mutton & Fish", 380, false, "🍖", "/images/mutton-curry.jpg"),
  d("m-fish", "Bihari Fish Curry", "Light mustard and coconut gravy with curry leaves and green chilli.", "Mutton & Fish", 340, false, "🐟", "/images/fish-curry.jpg"),
  d("m-biryani", "Chicken Biryani", "Fragrant basmati layered with spiced chicken, saffron and mint.", "Non-Veg Rice", 280, false, "🍚", "/images/biryani.jpg"),
  d("m-mutton-biryani", "Mutton Biryani", "Slow-dum biryani with tender mutton and caramelised onion.", "Non-Veg Rice", 380, false, "🍚", "/images/mutton-biryani.jpg"),
  // Sweets & desserts
  d("m-gulab", "Gulab Jamun", "Milk-solid dumplings soaked in rose syrup. Served warm.", "Mithai", 70, true, "🍮", "/images/gulab-jamun.jpg"),
  d("m-rasmalai", "Rasmalai", "Soft cottage cheese discs in saffron-cardamom milk.", "Mithai", 110, true, "🍥", "/images/rasmalai.jpg"),
  d("m-kheer", "Kheer", "Slow-simmered rice pudding with cardamom and pistachio.", "Desserts", 90, true, "🥛", "/images/kheer.jpg"),
  // Drinks
  d("m-lassi", "Sweet Lassi", "Chilled yogurt drink with cardamom.", "Lassi & Juices", 90, true, "🥛", "/images/dessert-lassi.jpg"),
  d("m-mango-lassi", "Mango Lassi", "Thick mango and yogurt blend, lightly sweetened.", "Lassi & Juices", 110, true, "🥭", "/images/mango-lassi.jpg"),
  d("m-nimbu", "Fresh Nimbu Pani", "Fresh lime, black salt and a hint of mint.", "Lassi & Juices", 60, true, "🍋", "/images/nimbu-pani.jpg"),
  d("m-chai", "Masala Chai", "Milk tea brewed with ginger, cardamom and cinnamon.", "Chai & Coffee", 40, true, "☕", "/images/masala-chai.jpg"),
  d("m-coffee", "Filter Coffee", "South-style filter coffee, strong and frothy.", "Chai & Coffee", 60, true, "☕", "/images/filter-coffee.jpg"),
];

export const SEED_MENU: MenuItem[] = SEED.map((s) => ({ ...s, available: true }));
