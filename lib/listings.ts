/**
 * DEMO LISTINGS. Names, prices, layouts and availability are illustrative.
 * Plans are in metres: x → right, z → down (plan view). Each room may link to a 360° scene
 * (ids from lib/tour.ts); rooms without one are shown in the 3D model only.
 */

export type RoomKind =
  | "living" | "family" | "majlis" | "kitchen" | "dining" | "bedroom" | "master" | "bath"
  | "balcony" | "terrace" | "pool" | "garden" | "entry" | "study" | "maid" | "stair";

export interface Room {
  id: string;
  name: string;
  kind: RoomKind;
  x: number;
  z: number;
  w: number;
  d: number;
  pano?: string;
}
export interface Level {
  name: string;
  rooms: Room[];
}
export type ListingType = "Apartment" | "Penthouse" | "Villa" | "Townhouse";

export interface Listing {
  id: string;
  name: string;
  type: ListingType;
  community: string;
  building: string;
  beds: number;
  baths: number;
  sqft: number;
  priceAed: number;
  status: "Ready" | "Off-plan";
  handover: string;
  view: string;
  cover: string; // tour scene id (360° still) used as a fallback image
  photos: string[]; // /public/photos, first is the hero image
  developer: string;
  tags: string[];
  yieldPct: number;
  blurb: string;
  features: string[];
  levels: Level[];
}

const DEFAULT_PANO: Partial<Record<RoomKind, string>> = {
  living: "lounge", family: "lounge", majlis: "loft", kitchen: "kitchen", dining: "kitchen",
  bedroom: "loft", master: "suite", bath: "spa", balcony: "deck", terrace: "roof", pool: "deck", study: "sky",
};

let seq = 0;
const r = (name: string, kind: RoomKind, x: number, z: number, w: number, d: number, pano?: string | null): Room => ({
  id: `r${++seq}`, name, kind, x, z, w, d, pano: pano === null ? undefined : pano ?? DEFAULT_PANO[kind],
});

export const LISTINGS: Listing[] = [
  {
    id: "burj-vista-2b", name: "Burj Vista Residence", type: "Apartment", community: "Downtown Dubai", building: "Burj Vista, Tower 1 · Level 38",
    beds: 2, baths: 2, sqft: 1450, priceAed: 3_400_000, status: "Off-plan", handover: "Q4 2027", view: "Burj Khalifa & Fountain", cover: "sky",
    photos: ["burj-vista-1", "burj-vista-2", "burj-vista-3", "burj-vista-4"], developer: "Meridian Developments", tags: ["Burj Khalifa view","Fountain-facing","Off-plan"], yieldPct: 6.4,
    blurb: "A corner two-bedroom with a full-width balcony facing the Burj Khalifa and the Dubai Fountain.",
    features: ["Full-width balcony", "Italian kitchen", "Two en-suite bedrooms", "Pool & gym access"],
    levels: [{ name: "Level 38", rooms: [
      r("Balcony", "balcony", 0, -2, 7, 2), r("Living room", "living", 0, 0, 7, 5), r("Kitchen", "kitchen", 7, 0, 4, 3),
      r("Entrance", "entry", 11, 0, 2, 3), r("Dining", "dining", 7, 3, 6, 2), r("Master bedroom", "master", 0, 5, 5, 5),
      r("Master bath", "bath", 5, 5, 2.5, 2.5), r("Guest bath", "bath", 5, 7.5, 2.5, 2.5), r("Second bedroom", "bedroom", 7.5, 5, 5.5, 5),
    ] }],
  },
  {
    id: "marina-edge-1b", name: "Marina Edge", type: "Apartment", community: "Dubai Marina", building: "Marina Edge · Level 22",
    beds: 1, baths: 1, sqft: 860, priceAed: 1_900_000, status: "Ready", handover: "Ready", view: "Marina & sea", cover: "roof",
    photos: ["marina-edge-1", "marina-edge-2", "marina-edge-3"], developer: "Sahra Properties", tags: ["Marina & yacht view","Walk to beach","Rental-ready"], yieldPct: 7.1,
    blurb: "A bright one-bedroom above the Marina promenade with a terrace overlooking the yachts.",
    features: ["Marina view", "Fitted kitchen", "Walk-in wardrobe", "Beach access"],
    levels: [{ name: "Level 22", rooms: [
      r("Terrace", "terrace", 0, -2, 6, 2), r("Living room", "living", 0, 0, 6, 5), r("Kitchen", "kitchen", 6, 0, 3.2, 3),
      r("Entrance", "entry", 6, 3, 3.2, 2), r("Bedroom", "master", 0, 5, 5, 4.5), r("Bathroom", "bath", 5, 5, 4.2, 2.4),
      r("Wardrobe", "study", 5, 7.4, 4.2, 2.1, null),
    ] }],
  },
  {
    id: "bay-studio", name: "Canal Studio", type: "Apartment", community: "Business Bay", building: "The Canal Collection · Level 14",
    beds: 0, baths: 1, sqft: 520, priceAed: 1_150_000, status: "Off-plan", handover: "Q2 2028", view: "Dubai Canal", cover: "lounge",
    photos: ["bay-studio-1", "bay-studio-2", "bay-studio-3"], developer: "Canal Living", tags: ["Canal-front","High yield","Post-handover plan"], yieldPct: 7.8,
    blurb: "A smartly planned studio on the Dubai Canal — ideal as a first home or a high-yield rental.",
    features: ["Canal view", "Built-in storage", "Smart-home controls", "Post-handover plan"],
    levels: [{ name: "Level 14", rooms: [
      r("Balcony", "balcony", 0, -1.8, 7, 1.8), r("Studio living", "living", 0, 0, 7, 6), r("Kitchen", "kitchen", 7, 0, 3, 3), r("Bathroom", "bath", 7, 3, 3, 3),
    ] }],
  },
  {
    id: "creek-3b", name: "Creek Horizon", type: "Apartment", community: "Dubai Creek Harbour", building: "Creek Horizon · Level 31",
    beds: 3, baths: 3, sqft: 2150, priceAed: 4_900_000, status: "Off-plan", handover: "Q3 2028", view: "Creek Tower & skyline", cover: "loft",
    photos: ["creek-1", "creek-2", "creek-3", "creek-4"], developer: "Meridian Developments", tags: ["Creek Tower view","Family layout","Waterfront park"], yieldPct: 6.2,
    blurb: "A family three-bedroom with a wraparound balcony looking across the Creek to the Downtown skyline.",
    features: ["Wraparound balcony", "Maid's room", "Family kitchen", "Two parking bays"],
    levels: [{ name: "Level 31", rooms: [
      r("Balcony", "balcony", 0, -2, 12, 2), r("Living room", "living", 0, 0, 7, 5.5), r("Dining", "dining", 7, 0, 5, 3), r("Kitchen", "kitchen", 7, 3, 5, 2.5),
      r("Maid's room", "maid", 12, 0, 3, 3), r("Entrance", "entry", 12, 3, 3, 2.5), r("Master bedroom", "master", 0, 5.5, 5.5, 5),
      r("Master bath", "bath", 5.5, 5.5, 3, 2.5), r("Bath", "bath", 5.5, 8, 3, 2.5), r("Bedroom 2", "bedroom", 8.5, 5.5, 3.5, 5), r("Bedroom 3", "bedroom", 12, 5.5, 3, 5),
    ] }],
  },
  {
    id: "sky-penthouse", name: "The Sky Penthouse", type: "Penthouse", community: "Downtown Dubai", building: "Aurelian Tower · Levels 61–62",
    beds: 4, baths: 5, sqft: 5400, priceAed: 21_000_000, status: "Ready", handover: "Ready", view: "360° city, sea & desert", cover: "arrival",
    photos: ["penthouse-1", "penthouse-2", "penthouse-3", "penthouse-4"], developer: "Aurelian Signature", tags: ["Private pool","Duplex","Branded residence"], yieldPct: 4.9,
    blurb: "A two-level penthouse crowning the tower, with a private terrace pool and a double-height salon.",
    features: ["Private terrace pool", "Double-height salon", "Private elevator", "Four parking bays"],
    levels: [
      { name: "Level 61", rooms: [
        r("Pool terrace", "pool", 0, -4, 16, 4), r("Grand salon", "living", 0, 0, 9, 7), r("Dining", "dining", 9, 0, 7, 4), r("Kitchen", "kitchen", 9, 4, 4, 3),
        r("Powder room", "bath", 13, 4, 3, 3), r("Guest suite", "bedroom", 0, 7, 6, 5), r("Guest bath", "bath", 6, 7, 3, 3), r("Stair & lift", "stair", 6, 10, 3, 2), r("Study", "study", 9, 7, 7, 5),
      ] },
      { name: "Level 62", rooms: [
        r("Sky terrace", "terrace", 0, -3, 16, 3), r("Master suite", "master", 0, 0, 8, 6), r("Master spa", "bath", 8, 0, 4, 3.5), r("Dressing", "study", 8, 3.5, 4, 2.5, null),
        r("Family lounge", "family", 12, 0, 4, 6), r("Bedroom 3", "bedroom", 0, 6, 6, 6), r("Stair & lift", "stair", 6, 10, 3, 2), r("Bath", "bath", 6, 6, 3, 4), r("Bedroom 4", "bedroom", 9, 6, 7, 6),
      ] },
    ],
  },
  {
    id: "palm-villa", name: "Frond Signature Villa", type: "Villa", community: "Palm Jumeirah", building: "Frond G · Beachfront",
    beds: 5, baths: 6, sqft: 9800, priceAed: 38_000_000, status: "Ready", handover: "Ready", view: "Private beach & skyline", cover: "deck",
    photos: ["palm-villa-1", "palm-villa-2", "palm-villa-3"], developer: "Frond Estates", tags: ["Private beach","20 m pool","Signature villa"], yieldPct: 4.6,
    blurb: "A beachfront villa on the Palm with a 20-metre pool, a majlis and a private stretch of sand.",
    features: ["Private beach", "20 m pool", "Majlis", "Staff quarters"],
    levels: [
      { name: "Ground", rooms: [
        r("Pool deck", "pool", 0, -6, 20, 6), r("Living room", "living", 0, 0, 9, 7), r("Dining", "dining", 9, 0, 6, 5), r("Kitchen", "kitchen", 15, 0, 5, 5),
        r("Majlis", "majlis", 0, 7, 7, 6), r("Entrance hall", "entry", 7, 7, 6, 6), r("Stair", "stair", 9, 5, 4, 2), r("Maid's room", "maid", 15, 5, 5, 4), r("Garden", "garden", 13, 9, 7, 4),
      ] },
      { name: "First floor", rooms: [
        r("Master terrace", "terrace", 0, -3, 10, 3), r("Master suite", "master", 0, 0, 10, 7), r("Master bath", "bath", 10, 0, 4, 4), r("Bedroom 2", "bedroom", 14, 0, 6, 6),
        r("Bath", "bath", 10, 4, 4, 3), r("Bedroom 3", "bedroom", 0, 7, 7, 6), r("Family lounge", "family", 7, 7, 6, 6), r("Bedroom 4", "bedroom", 13, 6, 7, 7),
      ] },
    ],
  },
  {
    id: "hills-townhouse", name: "Hills Park Townhouse", type: "Townhouse", community: "Dubai Hills Estate", building: "Park Row · Unit 18",
    beds: 3, baths: 4, sqft: 2600, priceAed: 3_950_000, status: "Off-plan", handover: "Q1 2028", view: "Park & golf course", cover: "kitchen",
    photos: ["hills-1", "hills-2", "hills-3"], developer: "Hills Park Living", tags: ["Park-facing","Private garden","Golf course nearby"], yieldPct: 5.8,
    blurb: "A three-bedroom townhouse facing Dubai Hills Park, with a private garden and a roof terrace.",
    features: ["Private garden", "Roof terrace", "Park-facing", "Covered parking"],
    levels: [
      { name: "Ground", rooms: [
        r("Garden", "garden", 0, -4, 8, 4), r("Living room", "living", 0, 0, 8, 5), r("Kitchen & dining", "kitchen", 0, 5, 5, 5), r("Powder room", "bath", 5, 5, 3, 2),
        r("Stair", "stair", 5, 7, 3, 3),
      ] },
      { name: "First floor", rooms: [
        r("Master bedroom", "master", 0, 0, 5, 5), r("Master bath", "bath", 5, 0, 3, 3), r("Bedroom 2", "bedroom", 0, 5, 5, 5), r("Bath", "bath", 5, 3, 3, 2.5),
        r("Bedroom 3", "bedroom", 5, 5.5, 3, 4.5), r("Roof terrace", "terrace", 0, -3, 8, 3),
      ] },
    ],
  },
  {
    id: "jbr-2b", name: "JBR Seaview", type: "Apartment", community: "Jumeirah Beach Residence", building: "Sadaf 6 · Level 27",
    beds: 2, baths: 2, sqft: 1300, priceAed: 2_850_000, status: "Ready", handover: "Ready", view: "Ain Dubai & the Gulf", cover: "suite",
    photos: ["jbr-1", "jbr-2", "jbr-3"], developer: "Sadaf Residences", tags: ["Ain Dubai view","Beachfront","Furnished option"], yieldPct: 6.9,
    blurb: "A sea-view two-bedroom steps from the beach, with a balcony facing Ain Dubai.",
    features: ["Direct sea view", "Beach access", "Balcony", "Furnished option"],
    levels: [{ name: "Level 27", rooms: [
      r("Balcony", "balcony", 0, -2, 6, 2), r("Living & dining", "living", 0, 0, 6, 5), r("Kitchen", "kitchen", 6, 0, 3.5, 3.5), r("Entrance", "entry", 6, 3.5, 3.5, 1.5),
      r("Master bedroom", "master", 0, 5, 5, 4.5), r("Master bath", "bath", 5, 5, 2.5, 2.2), r("Bath", "bath", 5, 7.2, 2.5, 2.3), r("Bedroom 2", "bedroom", 7.5, 5, 2.5, 4.5),
    ] }],
  },
];

export const LISTING_BY_ID = new Map(LISTINGS.map((l) => [l.id, l]));
export const TYPES = ["All", "Apartment", "Penthouse", "Villa", "Townhouse"] as const;
export const COMMUNITIES = ["All areas", ...Array.from(new Set(LISTINGS.map((l) => l.community)))];
export const roomArea = (rm: Room) => Math.round(rm.w * rm.d);
export const isIndoor = (k: RoomKind) => !["balcony", "terrace", "pool", "garden"].includes(k);
