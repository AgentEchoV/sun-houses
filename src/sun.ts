// Where the sun stands, and what colour the day is, for a clock hour in mid-May at 52° north.
import type { V3 } from './geometry';

const rad = (d: number) => (d * Math.PI) / 180;
const LATITUDE = rad(52);
const DECLINATION = rad(17.5);
/** Summer time runs one hour ahead of the sun. */
const CLOCK_AHEAD = 1;

export const FIRST_HOUR = 5.5;
export const LAST_HOUR = 21.5;

export interface Sun {
  /** Unit vector from the ground to the sun. */
  dir: V3;
  up: boolean;
}

export const sunAt = (clock: number): Sun => {
  const h = rad(15 * (clock - CLOCK_AHEAD - 12));
  const dir: V3 = [
    -Math.cos(DECLINATION) * Math.sin(h),
    Math.sin(DECLINATION) * Math.cos(LATITUDE) - Math.cos(DECLINATION) * Math.sin(LATITUDE) * Math.cos(h),
    Math.sin(LATITUDE) * Math.sin(DECLINATION) + Math.cos(LATITUDE) * Math.cos(DECLINATION) * Math.cos(h),
  ];
  return { dir, up: dir[2] > 0.012 };
};

export const clockText = (clock: number): string => {
  const minutes = Math.round((clock * 60) / 5) * 5;
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
};

// -------------------------------------------------------------------- colours

type RGB = [number, number, number];

const hex = (s: string): RGB => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)) as RGB;
const css = (c: RGB): string => `rgb(${c.map((v) => Math.round(v)).join(' ')})`;
const mixRgb = (a: RGB, b: RGB, t: number): RGB => a.map((v, i) => v + (b[i]! - v) * t) as RGB;
const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const ease = (from: number, to: number, v: number): number => {
  const t = clamp((v - from) / (to - from));
  return t * t * (3 - 2 * t);
};

const KEYS = ['ground', 'paving', 'shadow', 'wallLit', 'wallShade', 'roofLit', 'roofShade', 'leafLit', 'leafShade', 'water', 'glass'] as const;
type Key = (typeof KEYS)[number];

const DAY: { at: number; colours: Record<Key, string> }[] = [
  { at: 5.5, colours: { ground: '#8f9cc6', paving: '#a3add2', shadow: '#7380ad', wallLit: '#d9d3e8', wallShade: '#7f8cb8', roofLit: '#6a78ab', roofShade: '#4d5a8c', leafLit: '#7f93b4', leafShade: '#5f739b', water: '#7d95cf', glass: '#3a4878' } },
  { at: 7, colours: { ground: '#cfcbe4', paving: '#e0dcee', shadow: '#a0a3d0', wallLit: '#fff3e6', wallShade: '#a7abd3', roofLit: '#8e97c4', roofShade: '#5d6a9f', leafLit: '#a9c3b6', leafShade: '#7f95ad', water: '#9fb6e3', glass: '#3d4c80' } },
  { at: 10, colours: { ground: '#bfdcc9', paving: '#dcebe2', shadow: '#84b0b4', wallLit: '#ffffff', wallShade: '#a5c0d2', roofLit: '#7c9cc4', roofShade: '#46679a', leafLit: '#7fbb8f', leafShade: '#4f8f86', water: '#8ec7e2', glass: '#2c4a78' } },
  { at: 14, colours: { ground: '#c3dfb9', paving: '#e0eed8', shadow: '#83b09f', wallLit: '#ffffff', wallShade: '#a6c1cd', roofLit: '#7f9dc0', roofShade: '#47678f', leafLit: '#83bd79', leafShade: '#4f8f74', water: '#8ccbdd', glass: '#2c4a73' } },
  { at: 17.5, colours: { ground: '#dfdfa6', paving: '#eeedc6', shadow: '#9aae96', wallLit: '#fff8df', wallShade: '#aab7b9', roofLit: '#8f9bb0', roofShade: '#536586', leafLit: '#a3b85f', leafShade: '#6a8a68', water: '#a3c8c4', glass: '#33456c' } },
  { at: 19.6, colours: { ground: '#f1c48c', paving: '#f7d5a6', shadow: '#b58f98', wallLit: '#ffe6b4', wallShade: '#a88ca8', roofLit: '#b4919a', roofShade: '#62557f', leafLit: '#c79a58', leafShade: '#8a6a73', water: '#d9ab9f', glass: '#4a3d6c' } },
  { at: 20.6, colours: { ground: '#8a7eb1', paving: '#9a8fbe', shadow: '#6f659a', wallLit: '#b3a1cb', wallShade: '#776ca6', roofLit: '#665c96', roofShade: '#4a437a', leafLit: '#6c6a97', leafShade: '#565585', water: '#8d8cc4', glass: '#3a3569' } },
  { at: 21.5, colours: { ground: '#27355f', paving: '#324170', shadow: '#202c52', wallLit: '#51609a', wallShade: '#43528a', roofLit: '#1f2b55', roofShade: '#1a2449', leafLit: '#2d4468', leafShade: '#23375a', water: '#33477f', glass: '#1c2750' } },
];

export type Palette = Record<Key, string> & {
  ink: string;
  wall: (light: number) => string;
  roof: (light: number) => string;
  window: (light: number) => string;
  shadowStrength: number;
  night: number;
};

const INK_DAY = hex('#14264a');
const INK_NIGHT = hex('#eef1fb');
const LAMP = hex('#ffd45e');
const GLASS_SUN = hex('#f3fbff');

const luminance = (c: RGB): number => {
  const [r, g, b] = c.map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as RGB;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: RGB, b: RGB): number => {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m) as [number, number];
  return (x + 0.05) / (y + 0.05);
};

export const paletteAt = (clock: number): Palette => {
  const i = clamp(DAY.findIndex((d) => d.at >= clock), 1, DAY.length - 1);
  const a = DAY[i - 1]!;
  const b = DAY[i]!;
  const t = clamp((clock - a.at) / (b.at - a.at));
  const c = Object.fromEntries(KEYS.map((k) => [k, mixRgb(hex(a.colours[k]), hex(b.colours[k]), t)])) as Record<Key, RGB>;
  const night = ease(20.3, 21.2, clock);
  const glass = mixRgb(c.glass, LAMP, night);
  return {
    ...(Object.fromEntries(KEYS.map((k) => [k, css(c[k])])) as Record<Key, string>),
    ink: css(contrast(INK_DAY, c.ground) >= contrast(INK_NIGHT, c.ground) ? INK_DAY : INK_NIGHT),
    wall: (light) => css(mixRgb(c.wallShade, c.wallLit, clamp(light))),
    roof: (light) => css(mixRgb(c.roofShade, c.roofLit, clamp(light))),
    window: (light) => css(mixRgb(glass, GLASS_SUN, clamp(light) * 0.42 * (1 - night))),
    shadowStrength: ease(0.01, 0.1, sunAt(clock).dir[2]),
    night,
  };
};
