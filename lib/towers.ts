

/** DEMO: four fictional towers. Availability is generated deterministically for the demo. */
export interface UnitType {
  code: "A" | "B" | "C" | "D";
  name: string;
  beds: number;
  sqft: number;
  basePrice: number; // AED on the lowest residential floor
  view: string;
  rooms: { label: string; clip: string; count: number }[]; // walkthrough, in order
}
export interface Tower {
  id: string;
  name: string;
  community: string;
  floors: number;
  firstResidential: number;
  height: number; // metres
  handover: string;
  photo: string;
  listing: string; // listing id used for booking
  shape: "slim" | "twisted" | "stepped" | "crown";
  blurb: string;
  types: UnitType[];
}

const W = {
  hall: { clip: "hall", count: 72 },
  kitchen: { clip: "kitchen", count: 120 },
  villa: { clip: "villa", count: 80 },
  dining: { clip: "dining", count: 110 },
  ocean: { clip: "ocean", count: 56 },
};

const types = (k: number, views: [string, string, string, string]): UnitType[] => [
  { code: "A", name: "1 Bedroom", beds: 1, sqft: 820, basePrice: 1_650_000 * k, view: views[0], rooms: [{ label: "Entrance & living", ...W.hall }, { label: "Kitchen & stair", ...W.kitchen }] },
  { code: "B", name: "2 Bedroom", beds: 2, sqft: 1_380, basePrice: 2_750_000 * k, view: views[1], rooms: [{ label: "Dining & library", ...W.dining }, { label: "Sea-view lounge", ...W.ocean }] },
  { code: "C", name: "3 Bedroom", beds: 3, sqft: 2_050, basePrice: 4_200_000 * k, view: views[2], rooms: [{ label: "Kitchen & salon", ...W.kitchen }, { label: "Master suite", ...W.villa }] },
  { code: "D", name: "4 Bedroom Sky Residence", beds: 4, sqft: 3_400, basePrice: 7_900_000 * k, view: views[3], rooms: [{ label: "Gallery & dining", ...W.dining }, { label: "Living & terrace", ...W.ocean }, { label: "Master suite", ...W.villa }] },
];

export const TOWERS: Tower[] = [
  { id: "burj-vista", name: "Burj Vista", community: "Downtown Dubai", floors: 42, firstResidential: 4, height: 186, handover: "Q4 2027", photo: "burj-vista-1", listing: "burj-vista-2b", shape: "slim",
    blurb: "Two slender towers facing the Burj Khalifa and the Dubai Fountain.", types: types(1.2, ["Boulevard", "Burj Khalifa", "Fountain & Burj", "Burj & Downtown 270°"]) },
  { id: "marina-edge", name: "Marina Edge", community: "Dubai Marina", floors: 56, firstResidential: 5, height: 238, handover: "Ready", photo: "marina-edge-1", listing: "marina-edge-1b", shape: "twisted",
    blurb: "A rotating glass tower above the Marina promenade and the yachts.", types: types(1.05, ["Marina", "Marina & sea", "Palm & sea", "Sea, Palm & Ain Dubai"]) },
  { id: "creek-horizon", name: "Creek Horizon", community: "Dubai Creek Harbour", floors: 38, firstResidential: 3, height: 162, handover: "Q3 2028", photo: "creek-1", listing: "creek-3b", shape: "stepped",
    blurb: "Stepped terraces looking across the Creek to the Downtown skyline.", types: types(0.95, ["Creek park", "Creek", "Skyline & Creek", "Skyline 300°"]) },
  { id: "aurelian-tower", name: "Aurelian Tower", community: "Downtown Dubai", floors: 62, firstResidential: 6, height: 268, handover: "Ready", photo: "penthouse-1", listing: "sky-penthouse", shape: "crown",
    blurb: "A crowned landmark with sky villas, a sky pool and private elevators.", types: types(1.6, ["City", "Burj Khalifa", "Burj & sea", "360° city, sea & desert"]) },
];

export type Status = "available" | "reserved" | "sold";
const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967295; };

export function unitStatus(tower: Tower, floor: number, code: string): Status {
  const r = hash(`${tower.id}-${floor}-${code}`);
  const lowFloorSold = floor < tower.floors * 0.35 ? 0.2 : 0;
  return r < 0.22 + lowFloorSold ? "sold" : r < 0.36 + lowFloorSold ? "reserved" : "available";
}
/** top floors only hold the sky residences (type D) */
export function typesOnFloor(tower: Tower, floor: number) {
  return floor > tower.floors - 3 ? tower.types.filter((t) => t.code === "D") : tower.types;
}
export const unitPrice = (tower: Tower, floor: number, t: UnitType) =>
  Math.round((t.basePrice * (1 + (floor - tower.firstResidential) * 0.012)) / 10_000) * 10_000;
export const floorAvailability = (tower: Tower, floor: number) =>
  typesOnFloor(tower, floor).filter((t) => unitStatus(tower, floor, t.code) === "available").length;


