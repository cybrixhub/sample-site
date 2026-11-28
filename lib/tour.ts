export interface TourLink {
  to: string;
  /** Equirectangular position of the hotspot: u 0..1 left→right, v 0..1 top→bottom */
  u: number;
  v: number;
  label: string;
}

export interface TourScene {
  id: string;
  /** base name of the 4096×2048 panorama in /public/tour */
  file: string;
  name: string;
  caption: string;
  area: string;
  note: string;
  /** initial look direction */
  u: number;
  v: number;
  links: TourLink[];
  /** position on the schematic tour map (0..100) */
  map: { x: number; y: number };
}

/**
 * DEMO TOUR. Panoramas are CC0 360° photographs from Poly Haven (polyhaven.com),
 * taken in different buildings and joined here purely to demonstrate the experience.
 * Replace the files in /public/tour and edit this list to publish a real property.
 */
export const TOUR: TourScene[] = [
  { id: "arrival", file: "glasshouse_sunset", name: "Arrival", caption: "The glass pavilion at dusk", area: "Approach", note: "Private ridge-top setting", u: 0.07, v: 0.46, map: { x: 8, y: 82 },
    links: [{ to: "loft", u: 0.07, v: 0.5, label: "Enter the residence" }] },
  { id: "loft", file: "glasshouse_interior", name: "The Glass Loft", caption: "Floor-to-ceiling views in every direction", area: "86 m²", note: "Wraparound glazing, wood stove", u: 0.4, v: 0.52, map: { x: 24, y: 62 },
    links: [{ to: "lounge", u: 0.9, v: 0.52, label: "Media lounge" }, { to: "arrival", u: 0.13, v: 0.5, label: "Back outside" }] },
  { id: "lounge", file: "wooden_lounge", name: "Media Lounge", caption: "Warm timber, curved ceiling, cinema corner", area: "64 m²", note: "Oak-clad, concealed lighting", u: 0.5, v: 0.52, map: { x: 42, y: 74 },
    links: [{ to: "kitchen", u: 0.78, v: 0.5, label: "Kitchen & dining" }, { to: "loft", u: 0.2, v: 0.5, label: "Glass loft" }] },
  { id: "kitchen", file: "studio_country_hall", name: "Kitchen & Dining", caption: "Vaulted ceiling, timber floors", area: "58 m²", note: "Skylight, open plan", u: 0.57, v: 0.5, map: { x: 58, y: 56 },
    links: [{ to: "sky", u: 0.84, v: 0.5, label: "Sky room" }, { to: "lounge", u: 0.16, v: 0.5, label: "Media lounge" }] },
  { id: "sky", file: "cayley_interior", name: "Sky Room", caption: "Balcony living above the treeline", area: "46 m²", note: "Sliding glass, coffered ceiling", u: 0.12, v: 0.5, map: { x: 72, y: 38 },
    links: [{ to: "suite", u: 0.21, v: 0.47, label: "Master suite" }, { to: "kitchen", u: 0.78, v: 0.52, label: "Kitchen" }] },
  { id: "suite", file: "relax_inn_seaview_suite", name: "Master Suite", caption: "Sea-view bedroom with private balcony", area: "52 m²", note: "Super-king bed, dressing area", u: 0.8, v: 0.52, map: { x: 88, y: 22 },
    links: [{ to: "deck", u: 0.62, v: 0.5, label: "Balcony deck" }, { to: "sky", u: 0.1, v: 0.52, label: "Sky room" }] },
  { id: "deck", file: "cayley_lookout", name: "Lake Deck", caption: "Open-air timber deck over the water", area: "120 m²", note: "Fire pit, uninterrupted lake view", u: 0.62, v: 0.46, map: { x: 76, y: 70 },
    links: [{ to: "roof", u: 0.7, v: 0.5, label: "Roof terrace" }, { to: "suite", u: 0.15, v: 0.55, label: "Master suite" }] },
  { id: "roof", file: "hotel_rooftop_balcony", name: "Roof Terrace", caption: "Private lawn above the city", area: "210 m²", note: "Glass balustrade, 360° skyline", u: 0.8, v: 0.47, map: { x: 56, y: 90 },
    links: [{ to: "arrival", u: 0.8, v: 0.5, label: "Back to arrival" }, { to: "deck", u: 0.5, v: 0.55, label: "Lake deck" }] },
  { id: "spa", file: "modern_bathroom", name: "Spa Bathroom", caption: "Stone, skylight and a soaking tub", area: "14 m²", note: "Walk-in rain shower", u: 0.46, v: 0.52, map: { x: 50, y: 50 },
    links: [] },
];

export const SCENE_BY_ID = new Map(TOUR.map((s) => [s.id, s]));

export const ROOM_FOR_PROPERTY: Record<string, string> = {
  "obsidian-cove": "deck",
  "aurum-sky": "roof",
  "ridge-house": "arrival",
  "dune-pavilion": "lounge",
  "thornfield-estate": "kitchen",
  "meridian-tower": "loft",
};

export const OPEN_TOUR_EVENT = "aurelian:tour";
