/** Extract the upazila name from a GeoJSON feature's properties, trying common field names. */
export function extractUpazilaName(props: Record<string, unknown>): string {
  return String(
    props['name'] ??
    props['NAME'] ??
    props['NAME_3'] ??
    props['ADM3_EN'] ??
    props['upazila'] ??
    props['Upazila'] ??
    props['UPAZILA'] ??
    props['Upazila_N'] ??
    props['thana'] ??
    props['THANA'] ??
    '',
  ).trim()
}

/** Lowercase + collapse whitespace for fuzzy name matching. */
export function normalizeName(name: string): string {
  return name.toLowerCase().replace(/\s+/g, ' ').trim()
}

export type PaletteId = 'purple' | 'heat' | 'forest' | 'ocean' | 'pink' | 'amber'

export const PALETTES: Record<PaletteId, { label: string; fn: (t: number) => string }> = {
  purple: {
    label: 'Purple',
    fn: (t) => `hsl(${220 + t * 60},${65 + t * 20}%,${40 + t * 25}%)`,
    // hsl(220,65%,40%) → hsl(280,85%,65%)  blue → violet
  },
  heat: {
    label: 'Heat',
    fn: (t) => `hsl(${55 - t * 55},${85 + t * 5}%,${65 - t * 30}%)`,
    // hsl(55,85%,65%) → hsl(0,90%,35%)  yellow → deep red
  },
  forest: {
    label: 'Forest',
    fn: (t) => `hsl(${130 - t * 20},${50 + t * 30}%,${62 - t * 38}%)`,
    // hsl(130,50%,62%) → hsl(110,80%,24%)  light green → dark green
  },
  ocean: {
    label: 'Ocean',
    fn: (t) => `hsl(${200 - t * 20},${55 + t * 30}%,${65 - t * 40}%)`,
    // hsl(200,55%,65%) → hsl(180,85%,25%)  sky blue → deep teal
  },
  pink: {
    label: 'Pink',
    fn: (t) => `hsl(${270 + t * 50},${65 + t * 15}%,${70 - t * 30}%)`,
    // hsl(270,65%,70%) → hsl(320,80%,40%)  lavender → deep magenta
  },
  amber: {
    label: 'Amber',
    fn: (t) => `hsl(${48 - t * 28},${80 + t * 10}%,${75 - t * 45}%)`,
    // hsl(48,80%,75%) → hsl(20,90%,30%)  pale cream → deep amber
  },
}

/** Map a 0–1 value to a colour from the given palette. */
export function valueToColor(t: number, palette: PaletteId = 'purple'): string {
  return PALETTES[palette].fn(Math.max(0, Math.min(1, t)))
}

/** Compute the fill colour for a feature given the dataset value range. */
export function getFeatureColor(
  value: number | undefined,
  min: number,
  max: number,
  palette: PaletteId = 'purple',
  isDark = true,
): string {
  if (value === undefined || isNaN(value)) return isDark ? '#374151' : '#94a3b8'
  if (max <= min) return valueToColor(0.5, palette)
  return valueToColor((value - min) / (max - min), palette)
}

/** Friendly number formatter for tooltips / stat cards. */
export function fmt(n: number): string {
  if (Math.abs(n) >= 1_000_000) return (n / 1_000_000).toFixed(2) + 'M'
  if (Math.abs(n) >= 1_000) return (n / 1_000).toFixed(1) + 'K'
  return n.toLocaleString(undefined, { maximumFractionDigits: 2 })
}
