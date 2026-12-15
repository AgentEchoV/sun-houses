import { memo, useId } from 'react';
import { blocksSun, dot, faceShadow, groundShadow, isVisible, planAngle, project, type V3, type Volume } from './geometry';
import type { Scene } from './houses';
import { paletteAt, sunAt } from './sun';

const path = (points: V3[]): string =>
  points.length ? `M${points.map((p) => project(p).map((n) => n.toFixed(3)).join(' ')).join('L')}Z` : '';

const plotCorners = ([x, y, w, d]: Scene['plot']): V3[] => [[x, y, 0], [x + w, y, 0], [x + w, y + d, 0], [x, y + d, 0]];
const volumesOf = (scene: Scene): Volume[] => scene.items.flatMap((i) => ('volume' in i ? [i.volume] : []));

/** Bounding box of the drawing in screen metres: x, y, width, height. */
export const extent = (scene: Scene): [number, number, number, number] => {
  const pts = [...plotCorners(scene.plot), ...volumesOf(scene).flatMap((v) => v.vertices)].map(project);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return [x, y, Math.max(...xs) - x, Math.max(...ys) - y];
};

/** Rooms and gardens the sun reaches at this hour. */
export const sunnyPlaces = (scene: Scene, hour: number): { rooms: string[]; outside: string[] } => {
  const { dir, up } = sunAt(hour);
  if (!up) return { rooms: [], outside: [] };
  const volumes = volumesOf(scene);
  const rooms = new Set<string>();
  for (const v of volumes) {
    for (const o of v.openings) {
      if (dot(o.normal, dir) < 0.08) continue;
      const [a, , c] = o.points as [V3, V3, V3, V3];
      const mid: V3 = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2];
      if (!volumes.some((other) => other !== v && blocksSun(other, mid, dir))) rooms.add(o.room);
    }
  }
  return {
    rooms: [...rooms],
    outside: scene.outside.filter((p) => !volumes.some((v) => blocksSun(v, p.at, dir))).map((p) => p.name),
  };
};

interface Props {
  scene: Scene;
  hour: number;
  /** Draw the plot as its own piece of land and cut the shadows at its edge. */
  island?: boolean;
}

export const Drawing = memo(function Drawing({ scene, hour, island = false }: Props) {
  const id = useId();
  const { dir, up } = sunAt(hour);
  const c = paletteAt(hour);
  const volumes = volumesOf(scene);
  const plot = path(plotCorners(scene.plot));

  return (
    <g strokeLinejoin="round">
      {island && (
        <>
          <clipPath id={id}><path d={plot} /></clipPath>
          <path d={plot} fill={c.ground} />
        </>
      )}
      {scene.patches.map((p, i) => <path key={i} d={path(p.points)} fill={c[p.kind]} />)}

      <g clipPath={island ? `url(#${id})` : undefined} style={{ mixBlendMode: 'multiply' }}>
        {up && (
          <g opacity={c.shadowStrength * 0.5} fill={c.shadow}>
            <GroundShadows scene={scene} volumes={volumes} sun={dir} />
          </g>
        )}
      </g>

      {scene.items.map((item, i) => {
        if ('tree' in item) {
          const { x, y, r, z } = item.tree;
          const [cx, cy] = project([x, y, z]);
          const [fx, fy] = project([x, y, 0]);
          const [lx, ly] = project([dir[0] * r * 0.5, dir[1] * r * 0.5, dir[2] * r * 0.5]);
          return (
            <g key={i}>
              <line x1={fx} y1={fy} x2={cx} y2={cy} stroke={c.roofShade} strokeWidth={0.16} />
              <circle cx={cx} cy={cy} r={r} fill={c.leafShade} />
              {up && (
                <>
                  <clipPath id={`${id}t${i}`}><circle cx={cx} cy={cy} r={r} /></clipPath>
                  <circle cx={cx + lx} cy={cy + ly} r={r * 0.94} fill={c.leafLit} clipPath={`url(#${id}t${i})`} />
                </>
              )}
            </g>
          );
        }
        const v = item.volume;
        return (
          <g key={i}>
            {v.faces.filter((f) => isVisible(f.normal)).map((f, j) => {
              const light = up ? Math.max(0, dot(f.normal, dir)) : 0;
              const tone = f.kind === 'roof' ? c.roof : c.wall;
              const level = light > 0 ? (0.48 + 0.52 * Math.min(1, light * 1.25)) * c.shadowStrength : 0;
              const shade = level > 0 ? volumes.filter((o) => o !== v).map((o) => path(faceShadow(f, o, dir))).join('') : '';
              const openings = v.openings.filter((o) => dot(o.normal, f.normal) > 0.99);
              const fill = tone(level);
              return (
                <g key={j}>
                  <path d={path(f.points)} fill={fill} stroke={fill} strokeWidth={0.03} />
                  {openings.map((o, k) => <path key={k} d={path(o.points)} fill={c.window(level)} />)}
                  {shade && (
                    <>
                      <path d={shade} fill={tone(0)} />
                      {openings.map((o, k) => {
                        const wid = `${id}w${i}-${j}-${k}`;
                        return (
                          <g key={k}>
                            <clipPath id={wid}><path d={path(o.points)} /></clipPath>
                            <path d={shade} fill={c.window(0)} clipPath={`url(#${wid})`} />
                          </g>
                        );
                      })}
                    </>
                  )}
                </g>
              );
            })}
          </g>
        );
      })}
    </g>
  );
});

function GroundShadows({ scene, volumes, sun }: { scene: Scene; volumes: Volume[]; sun: V3 }) {
  return (
    <>
      {volumes.map((v, i) => <path key={i} d={path(groundShadow(v, sun))} />)}
      {scene.items.map((item, i) => {
        if (!('tree' in item)) return null;
        const { x, y, r, z } = item.tree;
        // The plan keeps its true shape here, so a round crown casts a plain ellipse.
        const [cx, cy] = project([x - (z * sun[0]) / sun[2], y - (z * sun[1]) / sun[2], 0]);
        return <ellipse key={i} rx={r / sun[2]} ry={r} transform={`translate(${cx} ${cy}) rotate(${planAngle(sun[0], sun[1])})`} />;
      })}
    </>
  );
}
