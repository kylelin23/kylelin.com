// Shared numbers for the canal city so every part lines up.

// Three round tiers, from the bottom up
export const TIERS = [
  { radius: 12, top: 1.5 },
  { radius: 8, top: 3.5 },
  { radius: 4.5, top: 5.5 },
]

// Straight canals run down the hill in these four directions
export const CANAL_ANGLES = [0, 1, 2, 3].map((i) => Math.PI / 4 + (i * Math.PI) / 2)
export const CANAL_WIDTH = 0.6

// Ring canals sit just outside the wall of the tier above
export const RINGS = [
  { inner: 8.25, outer: 9.05, y: TIERS[0].top },
  { inner: 4.75, outer: 5.45, y: TIERS[1].top },
]

// Spots for project buildings: [tier, angle, radius]
export const PROJECT_SPOTS = [
  [1, 0, 6.7],
  [1, Math.PI / 2, 6.7],
  [1, Math.PI, 6.7],
  [1, (3 * Math.PI) / 2, 6.7],
  [2, CANAL_ANGLES[0], 3.07], // Home: on the top tier in front of the fountain, facing the sea gate
  [0, Math.PI / 2 + 0.35, 10.5],
  [0, Math.PI + 0.35, 10.5],
  [0, (3 * Math.PI) / 2 + 0.35, 10.5],
]

export const polar = (radius, angle, y = 0) => [radius * Math.cos(angle), y, radius * Math.sin(angle)]

// Smallest difference between two angles
export const angleGap = (a, b) => {
  const d = Math.abs(a - b) % (Math.PI * 2)
  return Math.min(d, Math.PI * 2 - d)
}

// Seeded random numbers, so the city looks the same on every load
export function seededRandom(seed) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}
