// Small 3D toolkit for the house drawings.
// World axes in metres: x = east, y = north, z = up.

export type V3 = readonly [number, number, number];
export type P2 = readonly [number, number];

export type FaceKind = 'wall' | 'roof';

export interface Face {
  points: V3[];
  normal: V3;
  kind: FaceKind;
}

export interface Opening {
  /** Outline on the wall, in world coordinates. */
  points: V3[];
  normal: V3;
  room: string;
}

export interface Volume {
  vertices: V3[];
  faces: Face[];
  openings: Opening[];
}

export interface Tree {
  x: number;
  y: number;
  /** Crown radius and height of the crown centre. */
  r: number;
  z: number;
}

const EPS = 1e-6;

export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const along = (a: V3, dir: V3, t: number): V3 => [a[0] + dir[0] * t, a[1] + dir[1] * t, a[2] + dir[2] * t];
const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: V3): V3 => {
  const l = Math.hypot(...a);
  return [a[0] / l, a[1] / l, a[2] / l];
};

// ---------------------------------------------------------------- projection

/** Plan oblique ("architect's axonometric"): the plan keeps its true shape,
 *  it is only turned, and heights are drawn straight up. */
const TURN = (28 * Math.PI) / 180;
const C = Math.cos(TURN);
const S = Math.sin(TURN);
const HEIGHT = 0.86;

export const project = (p: V3): P2 => [p[0] * C - p[1] * S, -(p[0] * S + p[1] * C + p[2] * HEIGHT)];

/** Direction from the drawing towards the viewer. */
const TO_VIEWER: V3 = [-HEIGHT * S, -HEIGHT * C, 1];

export const isVisible = (normal: V3): boolean => dot(normal, TO_VIEWER) > EPS;

export const planAngle = (dx: number, dy: number): number => {
  const [x, y] = project([dx, dy, 0]);
  return (Math.atan2(y, x) * 180) / Math.PI;
};

// ------------------------------------------------------------------- volumes

const face = (points: V3[], kind: FaceKind, inside: V3): Face => {
  let normal = unit(cross(sub(points[1]!, points[0]!), sub(points[2]!, points[0]!)));
  if (dot(normal, sub(points[0]!, inside)) < 0) normal = [-normal[0], -normal[1], -normal[2]];
  return { points, normal, kind };
};

export interface WallOpening {
  wall: 's' | 'w' | 'e' | 'n';
  /** Distance from the west corner (s, n walls) or the south corner (w, e walls). */
  at: number;
  width: number;
  sill: number;
  head: number;
  room: string;
}

interface Base {
  x: number;
  y: number;
  /** Size along x and y. */
  w: number;
  d: number;
  openings?: WallOpening[];
}

const cutOpenings = ({ x, y, w, d, openings = [] }: Base): Opening[] =>
  openings.map((o) => {
    const a = o.at;
    const b = o.at + o.width;
    const onX = o.wall === 's' || o.wall === 'n';
    const fixed = o.wall === 's' ? y : o.wall === 'n' ? y + d : o.wall === 'w' ? x : x + w;
    const pt = (t: number, z: number): V3 => (onX ? [x + t, fixed, z] : [fixed, y + t, z]);
    const normal: V3 = o.wall === 's' ? [0, -1, 0] : o.wall === 'n' ? [0, 1, 0] : o.wall === 'w' ? [-1, 0, 0] : [1, 0, 0];
    return { points: [pt(a, o.sill), pt(b, o.sill), pt(b, o.head), pt(a, o.head)], normal, room: o.room };
  });

/** Four corner heights cover flat and single-pitch roofs. */
export const block = (b: Base & { h: number; hNorth?: number; hEast?: number }): Volume => {
  const { x, y, w, d, h } = b;
  const hn = b.hNorth ?? h;
  const he = b.hEast ?? h;
  const hne = b.hNorth !== undefined ? hn : he;
  const sw: V3 = [x, y, 0], se: V3 = [x + w, y, 0], ne: V3 = [x + w, y + d, 0], nw: V3 = [x, y + d, 0];
  const SW: V3 = [x, y, h], SE: V3 = [x + w, y, he], NE: V3 = [x + w, y + d, hne], NW: V3 = [x, y + d, hn];
  const inside: V3 = [x + w / 2, y + d / 2, Math.min(h, hn, he) / 2];
  return {
    vertices: [sw, se, ne, nw, SW, SE, NE, NW],
    faces: [
      face([nw, ne, NE, NW], 'wall', inside),
      face([se, ne, NE, SE], 'wall', inside),
      face([sw, nw, NW, SW], 'wall', inside),
      face([sw, se, SE, SW], 'wall', inside),
      face([SW, SE, NE, NW], 'roof', inside),
    ],
    openings: cutOpenings(b),
  };
};

export const gable = (b: Base & { eave: number; ridge: number; along: 'x' | 'y' }): Volume => {
  const { x, y, w, d, eave: e, ridge: r } = b;
  const sw: V3 = [x, y, 0], se: V3 = [x + w, y, 0], ne: V3 = [x + w, y + d, 0], nw: V3 = [x, y + d, 0];
  const SW: V3 = [x, y, e], SE: V3 = [x + w, y, e], NE: V3 = [x + w, y + d, e], NW: V3 = [x, y + d, e];
  const inside: V3 = [x + w / 2, y + d / 2, e / 2];
  const onX = b.along === 'x';
  const R1: V3 = onX ? [x, y + d / 2, r] : [x + w / 2, y, r];
  const R2: V3 = onX ? [x + w, y + d / 2, r] : [x + w / 2, y + d, r];
  const faces = onX
    ? [
        face([nw, ne, NE, NW], 'wall', inside),
        face([se, ne, NE, R2, SE], 'wall', inside),
        face([NW, NE, R2, R1], 'roof', inside),
        face([sw, nw, NW, R1, SW], 'wall', inside),
        face([sw, se, SE, SW], 'wall', inside),
        face([SW, SE, R2, R1], 'roof', inside),
      ]
    : [
        face([nw, ne, NE, R2, NW], 'wall', inside),
        face([se, ne, NE, SE], 'wall', inside),
        face([SE, NE, R2, R1], 'roof', inside),
        face([sw, nw, NW, SW], 'wall', inside),
        face([SW, NW, R2, R1], 'roof', inside),
        face([sw, se, SE, R1, SW], 'wall', inside),
      ];
  return { vertices: [sw, se, ne, nw, SW, SE, NE, NW, R1, R2], faces, openings: cutOpenings(b) };
};

// ---------------------------------------------------------------- flat maths

/** Convex hull, counter-clockwise (Andrew's monotone chain). */
export const hull = (points: P2[]): P2[] => {
  const pts = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (pts.length < 3) return pts;
  const turn = (o: P2, a: P2, b: P2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: P2[]) => {
    const out: P2[] = [];
    for (const p of list) {
      while (out.length >= 2 && turn(out[out.length - 2]!, out[out.length - 1]!, p) <= EPS) out.pop();
      out.push(p);
    }
    out.pop();
    return out;
  };
  return [...half(pts), ...half(pts.reverse())];
};

/** Sutherland–Hodgman: the part of `subject` inside the convex, counter-clockwise `clip`. */
const clipConvex = (subject: P2[], clip: P2[]): P2[] => {
  let out = subject;
  for (let i = 0; i < clip.length && out.length; i++) {
    const a = clip[i]!;
    const b = clip[(i + 1) % clip.length]!;
    const side = (p: P2) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    const next: P2[] = [];
    out.forEach((p, j) => {
      const q = out[(j + 1) % out.length]!;
      const sp = side(p);
      const sq = side(q);
      if (sp >= -EPS) next.push(p);
      if ((sp > EPS && sq < -EPS) || (sp < -EPS && sq > EPS)) {
        const t = sp / (sp - sq);
        next.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    });
    out = next;
  }
  return out;
};

// ------------------------------------------------------------------- shadows

/** Shadow of a volume on the ground, as points in plan. */
export const groundShadow = (v: Volume, sun: V3): V3[] =>
  hull(v.vertices.map((p): P2 => [p[0] - (p[2] * sun[0]) / sun[2], p[1] - (p[2] * sun[1]) / sun[2]])).map(
    ([x, y]): V3 => [x, y, 0],
  );

/** Shadow that `caster` throws on one sunlit face, already cut to the face. */
export const faceShadow = (target: Face, caster: Volume, sun: V3): V3[] => {
  const origin = target.points[0]!;
  const n = target.normal;
  const facing = dot(n, sun);
  if (facing <= EPS) return [];

  const height = (p: V3) => dot(n, sub(p, origin));
  const front: V3[] = [];
  const vs = caster.vertices;
  vs.forEach((p, i) => {
    const hp = height(p);
    if (hp > EPS) front.push(p);
    for (let j = i + 1; j < vs.length; j++) {
      const q = vs[j]!;
      const hq = height(q);
      // Every pair is safe here: the caster is convex, extra points fall inside the hull.
      if (hp * hq < -EPS) front.push(along(p, sub(q, p), hp / (hp - hq)));
    }
  });
  if (front.length < 3) return [];

  const u = unit(sub(target.points[1]!, origin));
  const w = cross(n, u);
  const flat = (p: V3): P2 => {
    const r = sub(p, origin);
    return [dot(r, u), dot(r, w)];
  };
  const cast = hull(front.map((p) => flat(along(p, sun, -height(p) / facing))));
  if (cast.length < 3) return [];
  const cut = clipConvex(cast, hull(target.points.map(flat)));
  return cut.length < 3
    ? []
    : cut.map(([a, b]): V3 => [origin[0] + u[0] * a + w[0] * b, origin[1] + u[1] * a + w[1] * b, origin[2] + u[2] * a + w[2] * b]);
};

/** Does the line from `from` towards the sun hit the volume? */
export const blocksSun = (v: Volume, from: V3, sun: V3): boolean => {
  let enter = 0.02;
  let leave = Infinity;
  for (const f of v.faces) {
    const slope = dot(f.normal, sun);
    const gap = dot(f.normal, sub(f.points[0]!, from));
    if (Math.abs(slope) < EPS) {
      if (gap < 0) return false;
      continue;
    }
    const t = gap / slope;
    if (slope < 0) enter = Math.max(enter, t);
    else leave = Math.min(leave, t);
  }
  return enter < leave;
};
