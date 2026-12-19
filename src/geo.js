// Geometry and "what is in front of you" picking. Pure functions, no DOM.

const R = 6371008.8;
const rad = (d) => (d * Math.PI) / 180;

/** Great-circle distance in metres between {lat,lon} points. */
export function distanceM(a, b) {
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Initial bearing from a to b, degrees 0–360, 0 = north. */
export function bearingDeg(a, b) {
  const y = Math.sin(rad(b.lon - a.lon)) * Math.cos(rad(b.lat));
  const x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lon - a.lon));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

/** Ray-casting test. ring is [[lon,lat], ...] (GeoJSON order). */
export function pointInPolygon(p, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if ((yi > p.lat) !== (yj > p.lat) && p.lon < ((xj - xi) * (p.lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

const angleDiff = (a, b) => Math.abs(((a - b + 540) % 360) - 180);

/**
 * The place in front of you: a polygon you stand inside wins; then the
 * nearest place within ±coneDeg of the heading; then the nearest place.
 * All within maxM metres. Returns null when nothing qualifies.
 */
export function pickInFront(pos, headingDeg, places, { coneDeg = 30, maxM = 150, strict = false } = {}) {
  const inside = places.find((p) => p.polygon && pointInPolygon(pos, p.polygon));
  if (inside) return inside;
  const near = places
    .map((p) => ({ p, d: distanceM(pos, p) }))
    .filter((x) => x.d <= maxM)
    .sort((a, b) => a.d - b.d);
  if (!near.length) return null;
  if (headingDeg != null) {
    const ahead = near.find((x) => angleDiff(bearingDeg(pos, x.p), headingDeg) <= coneDeg);
    if (ahead) return ahead.p;
    if (strict) return null;
  }
  return near[0].p;
}
