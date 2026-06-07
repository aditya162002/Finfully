// this file holds the allowed values for every filterable field
// they are derived directly from the catalog so the llm can be given
// the exact list and can only return valid values

export const CATEGORIES = [
  "Accent Chair","Accessories","All Mattress","All Wallpaper",
  "Bar Stool","Bed","Bed Side Table","Blinds","Center Table",
  "Console","Corner Table","Curtain Accessories","Dining Chair",
  "Dining Set","Dining Table","Fabric","Fillers","Flooring",
  "Hardware","Linen","Mats","Office Chair","Ottoman","Outdoors",
  "Recliner","Samples","Shoe Rack","Sofa","Sofa Accessories",
  "Sofa Bed","Sofa Bench","Wall Unit",
] as const;

// maps each category to the subcategories that exist under it in the catalog
// used by the sidebar to show only relevant subcategory options
export const CATEGORY_SUBCATEGORY_MAP: Record<string, string[]> = {
  "Accent Chair":        ["Accent Chair E68 - Romania","Electric Accent Chair-Swgr","Lobby Set (1+2","Revolving Accent Chair"],
  "Accessories":         ["Artifacts","Artificial Flower","Vases"],
  "All Mattress":        ["Mattress"],
  "All Wallpaper":       ["Wallpaper"],
  "Bar Stool":           ["9200 - Bar Stool Derby"],
  "Bed":                 ["Bed"],
  "Bed Side Table":      ["Bed Side Table"],
  "Blinds":              ["Blind Components","Readymade Blinds"],
  "Center Table":        ["Coffee Table","Coffee Table Set","Kaleb Metal Coffee Table In Gold & Wenge"],
  "Console":             ["Console"],
  "Corner Table":        ["Angel End Table In Black & Gold Colour","Corner Table"],
  "Curtain Accessories": ["Lace","Tassels"],
  "Dining Chair":        ["Dining Chair"],
  "Dining Set":          ["Dining Set (1+6"],
  "Dining Table":        ["Dining Table 6 Seater","Dining Table 8 Seater"],
  "Fabric":              ["Artificial Leather","Curtain Fabric","Fabric","Sofa Fabric"],
  "Fillers":             ["Fibre Cushions","Pillows"],
  "Flooring":            ["Fitting Accessories","Wall To Wall Carpets","Wooden Flooring","Wooden Profiles"],
  "Hardware":            ["Curtain Track","Finials","Motorised Track","Motors","Rod","Side Hook","Wall Bracket"],
  "Linen":               ["Bed In Bag","Bedcover","Bedsheet","Blanket","Comfortor","Linen","Mattress Protector","Pillow Cover","Sofa Back Piece","Table Cover","Towels"],
  "Mats":                ["Bath Mats","Center Carpets","Door Mat","Runners"],
  "Office Chair":        ["High Back Chair","Revolving Chair"],
  "Ottoman":             ["Ottoman"],
  "Outdoors":            ["2 Seater Sofa","Garden Coffee Table Set","Outdoors","Swing Chair"],
  "Recliner":            ["1 Seater Rocker Recliner","Corner Sofa With Motorised Recliner","Electric Recliner 3 Seater","Power Recliner 2 Seater","Power Recliner 3 Seater","Recliner"],
  "Samples":             ["Blind Samples","Fabric Samples","Samples","Wall To Wall Carpets","Wallpaper Samples"],
  "Shoe Rack":           ["Shoe Rack"],
  "Sofa":                ["1 Seater Sofa","2 Seater Sofa","2.5+2 Seater Sofa","3 Seater Sofa","3+2 Seater Sofa","Corner Sofa","Electric Recliner 3 Seater","L Shape Sofa"],
  "Sofa Accessories":    ["Sofa Sheets"],
  "Sofa Bed":            ["Sofa Bed"],
  "Sofa Bench":          ["Bench"],
  "Wall Unit":           ["Tv Unit"],
};

// flat list of all subcategories (used by the llm prompt)
export const SUBCATEGORIES = Array.from(
  new Set(Object.values(CATEGORY_SUBCATEGORY_MAP).flat())
).sort();

export const ROOMS = [
  "Balcony","Bedroom","Dining Room","Guest Room",
  "Hotel Room","Kids Room","Living Room","Office",
] as const;

export const COLORS = [
  "Black","Blue","Brown","Cream","Gold","Green","Grey","Multi","Natural",
  "Navy","Off-white","Orange","Pink","Purple","Red","Silver","Teal",
  "Terracotta","White","Yellow",
] as const;

export const AVAILABILITY_VALUES = [
  "in_stock","low_stock","out_of_stock",
] as const;

export const CATALOG_STATUS_VALUES = [
  "Current","Non Current",
] as const;

// ──────────────────────────────────────────────────────────────────────────────
// helper: snap a string to the nearest value in an allowed list
// tries exact match first, then case-insensitive, then "starts with"
// returns undefined if nothing is close enough
// ──────────────────────────────────────────────────────────────────────────────
export function snapToEnum(
  input: string,
  allowed: readonly string[]
): string | undefined {
  if (!input) return undefined;

  const lower = input.toLowerCase().trim();

  // exact match
  const exact = allowed.find((v) => v.toLowerCase() === lower);
  if (exact) return exact;

  // one value starts with the input (e.g. "sofa" matches "Sofa")
  const startsWith = allowed.find((v) => v.toLowerCase().startsWith(lower));
  if (startsWith) return startsWith;

  // input starts with a value (e.g. "dining" matches "Dining Chair")
  const inputStartsWith = allowed.find((v) => lower.startsWith(v.toLowerCase()));
  if (inputStartsWith) return inputStartsWith;

  // input is a substring of a value (e.g. "chair" matches "Accent Chair")
  const contains = allowed.find((v) => v.toLowerCase().includes(lower));
  if (contains) return contains;

  return undefined;
}
