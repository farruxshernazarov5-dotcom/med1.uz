/** Home location for the native app: region/district + approximate coordinates. Not patient data. */
export type HomeLocation = { region: string; district?: string; lat: number; lng: number; gps?: boolean };

export const REGION_CENTERS: Record<string, [number, number]> = {
  "Toshkent shahri": [41.3111, 69.2797], "Toshkent viloyati": [41.0, 69.6],
  "Andijon viloyati": [40.7821, 72.3442], "Buxoro viloyati": [39.7747, 64.4286],
  "Farg'ona viloyati": [40.3864, 71.7864], "Jizzax viloyati": [40.1158, 67.8422],
  "Xorazm viloyati": [41.5506, 60.6317], "Namangan viloyati": [40.9983, 71.6726],
  "Navoiy viloyati": [40.1039, 65.3792], "Qashqadaryo viloyati": [38.8606, 65.7891],
  "Samarqand viloyati": [39.6542, 66.9597], "Sirdaryo viloyati": [40.4897, 68.7842],
  "Surxondaryo viloyati": [37.2242, 67.2783], "Qoraqalpog'iston Respublikasi": [42.4531, 59.6103],
};
export const DEFAULT_LOCATION: HomeLocation = { region: "Toshkent shahri", lat: 41.3111, lng: 69.2797 };
const KEY = "medall_home_location_v1";

export function regionCenter(region: string): [number, number] {
  const hit = Object.entries(REGION_CENTERS).find(([n]) => n.toLowerCase().startsWith(region.toLowerCase().split(" ")[0]));
  return hit ? hit[1] : [DEFAULT_LOCATION.lat, DEFAULT_LOCATION.lng];
}

/** Nearest region centre for a GPS fix. */
export function nearestRegion(lat: number, lng: number): string {
  let best = DEFAULT_LOCATION.region, d = Infinity;
  for (const [name, [a, b]] of Object.entries(REGION_CENTERS)) {
    const x = (a - lat) ** 2 + ((b - lng) * Math.cos((lat * Math.PI) / 180)) ** 2;
    if (x < d) { d = x; best = name; }
  }
  return best;
}

export function shortLabel(l: HomeLocation): string {
  const city = l.region.replace(/ (shahri|viloyati|Respublikasi)$/, "");
  return l.district ? `${city}, ${l.district}` : city;
}

export function loadHomeLocation(): HomeLocation {
  try { const v = JSON.parse(localStorage.getItem(KEY) || "null"); if (v?.region && Number.isFinite(v.lat)) return v; } catch { /* ignore */ }
  return DEFAULT_LOCATION;
}
export function saveHomeLocation(l: HomeLocation) {
  try { localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* ignore */ }
  window.dispatchEvent(new CustomEvent("medall:location", { detail: l }));
}
