import type { Room, RoomType } from "./db";

export const ROOM_TYPES: RoomType[] = [
  {
    id: "rt-deluxe", name: "Deluxe Room", size: "28 m²", capacity: 2, pricePaise: 450000,
    description: "A calm, light-filled room with a king bed, city views and a rain shower. Ideal for couples and business travellers.",
    amenities: ["King bed", "City view", "Rain shower", "Free Wi-Fi", "Air conditioning", "Smart TV"],
    image: "/images/hotel-deluxe.jpg",
  },
  {
    id: "rt-executive", name: "Executive Room", size: "34 m²", capacity: 2, pricePaise: 650000,
    description: "Extra space to work and unwind, with a dedicated desk, lounge access and a coffee station.",
    amenities: ["King bed", "Work desk", "Lounge access", "Coffee station", "Free Wi-Fi", "Air conditioning"],
    image: "/images/hotel-deluxe.jpg",
  },
  {
    id: "rt-family", name: "Family Room", size: "40 m²", capacity: 4, pricePaise: 750000,
    description: "Two comfortable queen beds, a sitting nook and a spacious bathroom, made for families and friends.",
    amenities: ["Two queen beds", "Sitting nook", "Spacious bathroom", "Free Wi-Fi", "Air conditioning", "Kids-friendly"],
    image: "/images/hotel-family.jpg",
  },
  {
    id: "rt-suite", name: "Premium Suite", size: "62 m²", capacity: 3, pricePaise: 1200000,
    description: "A separate living room, a private balcony and a deep soaking tub. Our finest stay for special occasions.",
    amenities: ["Separate living room", "Private balcony", "Soaking tub", "Priority dining reservation", "Free Wi-Fi", "Air conditioning"],
    image: "/images/hotel-suite.jpg",
  },
];

export const ROOMS: Room[] = [
  ...["101", "102", "103", "104", "105", "106"].map((n) => ({ id: `rm-${n}`, number: n, roomTypeId: "rt-deluxe", status: "ready" as const })),
  ...["201", "202", "203"].map((n) => ({ id: `rm-${n}`, number: n, roomTypeId: "rt-executive", status: "ready" as const })),
  ...["301", "302", "303"].map((n) => ({ id: `rm-${n}`, number: n, roomTypeId: "rt-family", status: "ready" as const })),
  ...["401", "402"].map((n) => ({ id: `rm-${n}`, number: n, roomTypeId: "rt-suite", status: "ready" as const })),
];
