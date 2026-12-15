import { block, gable, type Tree, type V3, type Volume, type WallOpening } from './geometry';

/** Things on the plot, listed from the back of the drawing to the front. */
export type Item = { volume: Volume } | { tree: Tree };

export interface Patch {
  kind: 'paving' | 'water';
  points: V3[];
}

export interface Scene {
  /** Plot corners: x, y, width, depth. */
  plot: readonly [number, number, number, number];
  patches: Patch[];
  items: Item[];
  /** Open-air places people sit in, checked for sun like the rooms. */
  outside: { name: string; at: V3 }[];
}

export interface House {
  id: string;
  name: string;
  plot: string;
  area: string;
  storeys: string;
  note: string;
  scene: Scene;
}

const rect = (kind: Patch['kind'], x: number, y: number, w: number, d: number): Patch => ({
  kind,
  points: [[x, y, 0], [x + w, y, 0], [x + w, y + d, 0], [x, y + d, 0]],
});
const o = (wall: WallOpening['wall'], at: number, width: number, sill: number, head: number, room: string): WallOpening => ({ wall, at, width, sill, head, room });
const v = (volume: Volume): Item => ({ volume });
const t = (x: number, y: number, r: number, z = r * 1.15): Item => ({ tree: { x, y, r, z } });

export const lowWing: House = {
  id: 'low-wing',
  name: 'House with a low wing',
  plot: '24 by 26 m',
  area: '148 m²',
  storeys: 'Two, and one in the wing',
  note: 'The wing is one storey, so it never takes the afternoon sun from the garden room behind it.',
  scene: {
    plot: [-8, -9, 24, 26],
    patches: [rect('paving', 0, -3.2, 7.4, 7.2), rect('paving', 3, -9, 1.6, 5.8), rect('water', -5.6, -3.2, 3.4, 7.2)],
    items: [
      t(-5, 12.6, 1.9),
      t(14.2, 10.2, 1.7),
      v(gable({ x: 0, y: 4, w: 12.6, d: 6.2, eave: 5.1, ridge: 8.1, along: 'x', openings: [
        o('s', 0.9, 2.6, 0, 2.5, 'living room'), o('s', 4.3, 2.6, 0, 2.5, 'living room'),
        o('s', 0.9, 1.3, 3.3, 4.6, 'main bedroom'), o('s', 4.3, 2.6, 3.3, 4.6, 'main bedroom'), o('s', 9.3, 2.1, 3.3, 4.6, 'study'),
        o('w', 1.9, 2.4, 0, 2.5, 'living room'), o('w', 2.4, 1.4, 3.3, 5.6, 'main bedroom'),
        o('e', 1.8, 2.2, 3.3, 4.6, 'children’s room'),
      ] })),
      v(block({ x: 7.4, y: -3.2, w: 5.2, d: 7.2, h: 2.95, openings: [
        o('w', 0.8, 5.4, 0.3, 2.5, 'kitchen'), o('s', 0.9, 3.4, 0.9, 2.5, 'kitchen'), o('e', 2.4, 2.2, 0.9, 2.2, 'kitchen'),
      ] })),
      t(-5.4, -6.4, 1.5),
    ],
    outside: [{ name: 'terrace', at: [3.6, 0.4, 0] }],
  },
};

const narrow: House = {
  id: 'narrow',
  name: 'House on a six-metre plot',
  plot: '6 by 24 m',
  area: '96 m²',
  storeys: 'Three',
  note: 'Neighbours stand close on both sides. The roof tips south and brings daylight down the stairs to the kitchen.',
  scene: {
    plot: [0, 0, 6, 24],
    patches: [rect('paving', 0.4, 4.4, 5.2, 3.2)],
    items: [
      t(3.2, 20.6, 1.5),
      v(block({ x: 0.4, y: 7.6, w: 5.2, d: 8.4, h: 7.2, hNorth: 9.6, openings: [
        o('s', 0.6, 4, 0, 2.4, 'kitchen'), o('s', 0.6, 1.5, 3, 4.5, 'bedroom'), o('s', 3.1, 1.5, 3, 4.5, 'bedroom'), o('s', 0.6, 4, 5.3, 6.6, 'studio'),
        o('w', 1.2, 0.9, 3, 4.9, 'stairs'), o('w', 4.6, 2, 5.6, 7, 'studio'),
      ] })),
      t(1.9, 2, 1.15),
    ],
    outside: [{ name: 'front garden', at: [3, 6, 0] }],
  },
};

const twins: House = {
  id: 'twins',
  name: 'Two gables for two sisters',
  plot: '17 by 18 m',
  area: '2 × 82 m²',
  storeys: 'Two each',
  note: 'One house stands three metres forward, so each garden keeps its own hours of sun.',
  scene: {
    plot: [0, 0, 17, 18],
    patches: [rect('paving', 1.6, 3.4, 5.4, 3), rect('paving', 9.8, 0.6, 5.4, 2.8)],
    items: [
      t(2.6, 15.8, 1.3),
      t(14.6, 15.2, 1.6),
      v(gable({ x: 9.8, y: 3.4, w: 5.4, d: 8.2, eave: 4.4, ridge: 7.6, along: 'y', openings: [
        o('s', 0.6, 4.2, 0, 2.4, 'kitchen'), o('s', 1.6, 2.2, 3.1, 5.4, 'bedroom'), o('w', 1, 1.2, 3, 4, 'bathroom'), o('w', 5, 1.8, 0.8, 2.3, 'living room'),
      ] })),
      v(gable({ x: 1.6, y: 6.4, w: 5.4, d: 8.2, eave: 4.4, ridge: 7.6, along: 'y', openings: [
        o('s', 0.6, 4.2, 0, 2.4, 'kitchen'), o('s', 1.6, 2.2, 3.1, 5.4, 'bedroom'), o('w', 1, 2.6, 0.8, 2.3, 'living room'), o('w', 5.2, 1.6, 3, 4, 'bathroom'),
      ] })),
      t(7.9, 1.9, 1),
    ],
    outside: [{ name: 'first garden', at: [4.2, 4.8, 0] }, { name: 'second garden', at: [12.4, 1.8, 0] }],
  },
};

const wallHouse: House = {
  id: 'wall',
  name: 'House behind a wall',
  plot: '15 by 16 m',
  area: '104 m²',
  storeys: 'One',
  note: 'Every room opens to the court. The wall hides the road and stays warm until late evening.',
  scene: {
    plot: [0, 0, 15, 16],
    patches: [rect('paving', 1, 3.2, 8.6, 5.8), rect('water', 2, 4.4, 1.5, 3.4)],
    items: [
      v(block({ x: 1, y: 9, w: 13, d: 5, h: 2.9, hNorth: 4.5, openings: [
        o('s', 0.6, 2.6, 0, 2.4, 'living room'), o('s', 3.8, 2.6, 0, 2.4, 'living room'), o('s', 7, 1.4, 0, 2.4, 'hall'), o('w', 1.4, 2, 0.9, 2.5, 'study'),
      ] })),
      v(block({ x: 9.6, y: 3.2, w: 4.4, d: 5.8, h: 2.9, openings: [
        o('w', 0.8, 1.7, 0, 2.4, 'bedroom'), o('w', 3.3, 1.7, 0, 2.4, 'kitchen'), o('s', 1.2, 1.6, 0.9, 2.3, 'bedroom'),
      ] })),
      t(7.2, 5.6, 1.2, 2.1),
      v(block({ x: 1, y: 2.9, w: 8.6, d: 0.3, h: 2.1 })),
      v(block({ x: 0.7, y: 2.9, w: 0.3, d: 6.1, h: 2.1 })),
    ],
    outside: [{ name: 'court', at: [5.4, 7.6, 0] }],
  },
};

export const houses: House[] = [narrow, lowWing, twins, wallHouse];
