import type { PortWaitTime } from "@/lib/border-wait-times";
import { portName } from "@/lib/ports";

/** Client-safe. No server imports. */

export type GeoPoint = { lat: number; lng: number };

/** A real latitude and longitude. Strings from the database are coerced first. */
export function geoPointFrom(lat: unknown, lng: unknown): GeoPoint | null {
  const latitude = typeof lat === "number" ? lat : typeof lat === "string" ? Number(lat) : NaN;
  const longitude = typeof lng === "number" ? lng : typeof lng === "string" ? Number(lng) : NaN;
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) return null;
  return { lat: latitude, lng: longitude };
}

export function isGeoPoint(value: unknown): value is GeoPoint {
  if (!value || typeof value !== "object") return false;
  const point = value as { lat?: unknown; lng?: unknown };
  const parsed = geoPointFrom(point.lat, point.lng);
  return parsed !== null && parsed.lat === point.lat && parsed.lng === point.lng;
}

/**
 * One point per CBP crossing city, keyed by `portName(port).city` lowercased.
 * Covers every city the feed has published. A city added later shows up here as
 * a missing key, not a wrong guess — `nearbyBridges` skips what it cannot place.
 */
const CITY_LOCATION: Record<string, GeoPoint> = {
  "alexandria bay": { lat: 44.3356, lng: -75.9199 },
  andrade: { lat: 32.7187, lng: -114.7122 },
  "bota cargo facility": { lat: 31.7067, lng: -106.4064 },
  blaine: { lat: 48.9975, lng: -122.7576 },
  "bridge of the americas": { lat: 31.7067, lng: -106.4064 },
  brownsville: { lat: 25.914, lng: -97.4891 },
  "buffalo/niagara falls": { lat: 42.9064, lng: -78.8847 },
  calais: { lat: 45.1807, lng: -67.2797 },
  calexico: { lat: 32.6789, lng: -115.4989 },
  champlain: { lat: 44.9864, lng: -73.4515 },
  columbus: { lat: 31.8273, lng: -107.6428 },
  "del rio": { lat: 29.348, lng: -100.8993 },
  "derby line": { lat: 45.0004, lng: -72.0968 },
  detroit: { lat: 42.3314, lng: -83.0458 },
  "douglas (raul hector castro)": { lat: 31.3375, lng: -109.5451 },
  "eagle pass": { lat: 28.7089, lng: -100.4942 },
  "el paso": { lat: 31.7619, lng: -106.485 },
  "fort hancock": { lat: 31.2998, lng: -105.8433 },
  gateway: { lat: 27.5064, lng: -99.5075 },
  "hidalgo/pharr": { lat: 26.1004, lng: -98.263 },
  "highgate springs": { lat: 44.996, lng: -73.0864 },
  houlton: { lat: 46.1334, lng: -67.8403 },
  "international falls": { lat: 48.6011, lng: -93.4109 },
  jackman: { lat: 45.6039, lng: -70.2525 },
  laredo: { lat: 27.5064, lng: -99.5075 },
  lukeville: { lat: 31.8808, lng: -112.8188 },
  lynden: { lat: 48.9492, lng: -122.4565 },
  madawaska: { lat: 47.3466, lng: -68.3236 },
  "marcelino serna": { lat: 31.4461, lng: -106.2436 },
  massena: { lat: 44.9292, lng: -74.8903 },
  naco: { lat: 31.3376, lng: -109.9487 },
  nogales: { lat: 31.3404, lng: -110.9343 },
  norton: { lat: 44.9995, lng: -71.7956 },
  ogdensburg: { lat: 44.6948, lng: -75.486 },
  "otay mesa": { lat: 32.5618, lng: -116.941 },
  "paso del norte": { lat: 31.7595, lng: -106.4877 },
  pembina: { lat: 48.9668, lng: -97.2397 },
  "port huron": { lat: 42.9711, lng: -82.4443 },
  presidio: { lat: 29.5611, lng: -104.3764 },
  progreso: { lat: 26.0909, lng: -97.9553 },
  "roma texas": { lat: 26.4056, lng: -99.0192 },
  "rio grande city": { lat: 26.3802, lng: -98.8203 },
  roma: { lat: 26.4056, lng: -99.0192 },
  "san luis": { lat: 32.485, lng: -114.7781 },
  "san ysidro": { lat: 32.5422, lng: -117.0295 },
  "santa teresa": { lat: 31.8126, lng: -106.6253 },
  "sault ste. marie": { lat: 46.4953, lng: -84.3453 },
  sumas: { lat: 49.0001, lng: -122.269 },
  sweetgrass: { lat: 48.9992, lng: -111.9586 },
  tecate: { lat: 32.5763, lng: -116.6275 },
  ysleta: { lat: 31.6975, lng: -106.3326 },
};

export function haversineMiles(a: GeoPoint, b: GeoPoint): number {
  const R = 3958.8; // Earth radius, miles.
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/** Where a crossing is, to the precision of its city. Null when the feed names a city this file lacks. */
export function portLocation(port: PortWaitTime): GeoPoint | null {
  return CITY_LOCATION[portName(port).city.toLowerCase()] ?? null;
}

/** Exact bridge coordinates for major multi-bridge ports, keyed by CBP port number. */
const CROSSING_BY_PORT: Readonly<Record<string, GeoPoint>> = {
  "535501": { lat: 25.8919, lng: -97.5037 }, // Brownsville B&M (Viejo)
  "535502": { lat: 25.8842, lng: -97.4765 }, // Brownsville Veterans International (De los tomates)
  "535503": { lat: 26.0289, lng: -97.7385 }, // Brownsville Free Trade (Los Indios)
  "535504": { lat: 25.8998, lng: -97.4974 }, // Brownsville Gateway (Nuevo)
  "230401": { lat: 27.5008, lng: -99.5074 }, // Laredo Bridge I (Gateway to the Americas)
  "230402": { lat: 27.5004, lng: -99.5026 }, // Laredo Bridge II (Juarez-Lincoln)
  "230403": { lat: 27.7001, lng: -99.7459 }, // Laredo Bridge III (Colombia Solidarity)
  "230404": { lat: 27.5966, lng: -99.537 }, // Laredo Bridge IV (World Trade)
  "260401": { lat: 31.3328, lng: -110.9429 }, // Nogales DeConcini
  "260402": { lat: 31.3324, lng: -110.9684 }, // Nogales Mariposa
  "260403": { lat: 31.3328, lng: -110.9413 }, // Nogales Morley Gate
  "380001": { lat: 42.3119, lng: -83.074 }, // Detroit Ambassador Bridge
  "380002": { lat: 42.3239, lng: -83.0405 }, // Detroit-Windsor Tunnel
  "380201": { lat: 42.9985, lng: -82.4235 }, // Port Huron Blue Water Bridge
  "300401": { lat: 49.0022, lng: -122.7354 }, // Blaine Pacific Highway
  "300402": { lat: 49.0021, lng: -122.7565 }, // Blaine Peace Arch
};

/** Exact bridge coordinates matched by normalized city and crossing substring, before falling back to `CITY_LOCATION`. */
const CROSSING_BY_NAME: readonly { city: string; match: string; point: GeoPoint }[] = [
  { city: "brownsville", match: "veterans", point: { lat: 25.8842, lng: -97.4765 } },
  { city: "brownsville", match: "los indios", point: { lat: 26.0289, lng: -97.7385 } },
  { city: "brownsville", match: "free trade", point: { lat: 26.0289, lng: -97.7385 } },
  { city: "brownsville", match: "gateway", point: { lat: 25.8998, lng: -97.4974 } },
  { city: "brownsville", match: "b&m", point: { lat: 25.8919, lng: -97.5037 } },
  { city: "hidalgo/pharr", match: "pharr", point: { lat: 26.0668, lng: -98.2054 } },
  { city: "hidalgo/pharr", match: "anzalduas", point: { lat: 26.1157, lng: -98.3183 } },
  { city: "hidalgo/pharr", match: "donna", point: { lat: 26.0659, lng: -98.0756 } },
  { city: "hidalgo/pharr", match: "hidalgo", point: { lat: 26.0951, lng: -98.2715 } },
  { city: "laredo", match: "world trade", point: { lat: 27.5966, lng: -99.537 } },
  { city: "laredo", match: "colombia", point: { lat: 27.7001, lng: -99.7459 } },
  { city: "laredo", match: "juarez", point: { lat: 27.5004, lng: -99.5026 } },
  { city: "laredo", match: "lincoln", point: { lat: 27.5004, lng: -99.5026 } },
  { city: "laredo", match: "gateway", point: { lat: 27.5008, lng: -99.5074 } },
  { city: "el paso", match: "paso del norte", point: { lat: 31.7478, lng: -106.4867 } },
  { city: "el paso", match: "pdn", point: { lat: 31.7478, lng: -106.4867 } },
  { city: "el paso", match: "stanton", point: { lat: 31.7478, lng: -106.4841 } },
  { city: "el paso", match: "americas", point: { lat: 31.7646, lng: -106.4513 } },
  { city: "el paso", match: "bota", point: { lat: 31.7646, lng: -106.4513 } },
  { city: "el paso", match: "ysleta", point: { lat: 31.6656, lng: -106.3366 } },
  { city: "el paso", match: "zaragoza", point: { lat: 31.6656, lng: -106.3366 } },
  { city: "el paso", match: "santa teresa", point: { lat: 31.7839, lng: -106.6795 } },
  { city: "el paso", match: "marcelino", point: { lat: 31.4258, lng: -106.1434 } },
  { city: "eagle pass", match: "ii", point: { lat: 28.6975, lng: -100.5094 } },
  { city: "eagle pass", match: "camino real", point: { lat: 28.6975, lng: -100.5094 } },
  { city: "eagle pass", match: "bridge i", point: { lat: 28.7057, lng: -100.511 } },
  { city: "nogales", match: "mariposa", point: { lat: 31.3324, lng: -110.9684 } },
  { city: "nogales", match: "morley", point: { lat: 31.3328, lng: -110.9413 } },
  { city: "nogales", match: "deconcini", point: { lat: 31.3328, lng: -110.9429 } },
  { city: "calexico", match: "east", point: { lat: 32.6733, lng: -115.388 } },
  { city: "calexico", match: "west", point: { lat: 32.6651, lng: -115.4959 } },
  { city: "san ysidro", match: "pedwest", point: { lat: 32.5432, lng: -117.0345 } },
  { city: "san ysidro", match: "cross border", point: { lat: 32.549, lng: -116.9708 } },
  { city: "otay mesa", match: "commercial", point: { lat: 32.5535, lng: -116.931 } },
  { city: "buffalo/niagara falls", match: "peace", point: { lat: 42.9069, lng: -78.9059 } },
  { city: "buffalo/niagara falls", match: "rainbow", point: { lat: 43.0902, lng: -79.0678 } },
  { city: "buffalo/niagara falls", match: "whirlpool", point: { lat: 43.1091, lng: -79.0584 } },
  { city: "buffalo/niagara falls", match: "lewiston", point: { lat: 43.1531, lng: -79.0444 } },
  { city: "detroit", match: "ambassador", point: { lat: 42.3119, lng: -83.074 } },
  { city: "detroit", match: "tunnel", point: { lat: 42.3239, lng: -83.0405 } },
  { city: "blaine", match: "peace arch", point: { lat: 49.0021, lng: -122.7565 } },
  { city: "blaine", match: "pacific", point: { lat: 49.0022, lng: -122.7354 } },
];

/** Exact bridge coordinate when known, falling back to `portLocation(port)` (city center). */
export function crossingLocation(port: PortWaitTime): GeoPoint | null {
  const byPort = CROSSING_BY_PORT[port.portNumber];
  if (byPort) return byPort;
  const city = portName(port).city.toLowerCase();
  const crossing = (port.crossingName ?? "").toLowerCase();
  if (crossing) {
    const matched = CROSSING_BY_NAME.find((entry) => entry.city === city && crossing.includes(entry.match));
    if (matched) return matched.point;
  }
  return portLocation(port);
}

/** Alias keys in `CITY_LOCATION` that repeat a canonical border city name. */
const CITY_ALIASES = new Set([
  "bota cargo facility",
  "bridge of the americas",
  "gateway",
  "paso del norte",
  "roma texas",
]);

function formatCityLabel(key: string): string {
  return key
    .split(/(\s+|\/)/)
    .map((part) => {
      if (!part || part === "/" || /^\s+$/.test(part)) return part;
      if (part === "(raul") return "(Raul";
      if (part === "ste.") return "Ste.";
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join("");
}

/** The closest known border city to a shared GPS coordinate, with distance in miles. */
export function nearestBorderCity(point: GeoPoint): { city: string; point: GeoPoint; miles: number } | null {
  let best: { city: string; point: GeoPoint; miles: number } | null = null;
  for (const [key, center] of Object.entries(CITY_LOCATION)) {
    if (CITY_ALIASES.has(key)) continue;
    const miles = haversineMiles(point, center);
    if (!best || miles < best.miles) {
      best = { city: formatCityLabel(key), point: center, miles };
    }
  }
  return best;
}

/** A city close enough to count as "nearby" once at least one city has been found. */
const NEARBY_RADIUS_MILES = 40;
/** However many cities are within the radius, a wallet does not open with more than this. */
const MAX_NEARBY_PORTS = 10;

type CityGroup = { border: string; city: string; miles: number; ports: PortWaitTime[] };

export type NearbyBridges = {
  /** Every city within the radius, nearest first. Each is pinned. */
  cities: readonly { border: string; city: string }[];
  /** Every crossing in those cities, grouped by city and capped at `MAX_NEARBY_PORTS`. */
  ports: readonly PortWaitTime[];
};

/**
 * Every published city within `NEARBY_RADIUS_MILES` of `origin`, not just the single
 * closest one — sister crossings a town over (El Paso's Ysleta and Santa Teresa, the
 * Rio Grande Valley's Hidalgo and Progreso) are "nearby" too. The nearest city is kept
 * even past the radius, so a rider far from every border still gets its bridges rather
 * than nothing. Null only when nothing in `ports` has a known location.
 */
export function nearbyBridges(ports: readonly PortWaitTime[], origin: GeoPoint): NearbyBridges | null {
  const byCity = new Map<string, CityGroup>();
  for (const port of ports) {
    const name = portName(port);
    const key = name.city.toLowerCase();
    const point = CITY_LOCATION[key];
    if (!point) continue;
    const entry = byCity.get(key);
    if (entry) entry.ports.push(port);
    else byCity.set(key, { border: port.border, city: name.city, miles: haversineMiles(origin, point), ports: [port] });
  }
  if (byCity.size === 0) return null;

  const cities = [...byCity.values()].sort((a, b) => a.miles - b.miles);
  const cutoff = Math.max(cities[0].miles, NEARBY_RADIUS_MILES);
  const within = cities.filter((group) => group.miles <= cutoff);

  const ports2: PortWaitTime[] = [];
  for (const group of within) {
    for (const port of group.ports) {
      if (ports2.length >= MAX_NEARBY_PORTS) break;
      ports2.push(port);
    }
  }

  return {
    cities: within.map((group) => ({ border: group.border, city: group.city })),
    ports: ports2,
  };
}
