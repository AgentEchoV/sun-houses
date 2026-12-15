import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Drawing, extent, sunnyPlaces } from './Drawing';
import { houses, lowWing } from './houses';
import { PlotForm } from './PlotForm';
import { clockText, ease, FIRST_HOUR, LAST_HOUR, paletteAt, sunAt } from './sun';

/** `?hour=9.5` opens the page at a fixed hour, without the opening move. */
const askedHour = Number(new URLSearchParams(location.search).get('hour')) || null;
const OPENING = { from: 6.2, to: 9.7, ms: 2600 };

const join = (list: string[]): string =>
  list.length < 2 ? (list[0] ?? '') : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`;

const lightNow = (hour: number): string => {
  if (!sunAt(hour).up) return hour < 12 ? 'The sun is not up yet.' : 'The sun is down and the lamps are on.';
  const { rooms, outside } = sunnyPlaces(lowWing.scene, hour);
  const parts = [...rooms, ...outside].map((r) => `the ${r}`);
  return parts.length ? `Sun in ${join(parts)}.` : 'The house is in its own shade.';
};

const steps = [
  { name: 'A day on your plot', weeks: 1, text: 'We stay from sunrise to sunset and mark where the light falls each hour.' },
  { name: 'Sketches', weeks: 6, text: 'Three different houses for the same plot. You live with them, then pick one.' },
  { name: 'Planning permission', weeks: 10, text: 'We prepare the application and talk to the neighbours with you.' },
  { name: 'Building drawings', weeks: 9, text: 'Every window, joint and socket, priced by three builders.' },
  { name: 'Building', weeks: 34, text: 'One of us is on site every week until you have the keys.' },
];
const totalWeeks = steps.reduce((n, s) => n + s.weeks, 0);

export function App() {
  const [hour, setHour] = useState(askedHour ?? OPENING.from);
  const [openId, setOpenId] = useState(houses[0]!.id);
  const touched = useRef(askedHour !== null);

  useEffect(() => {
    if (touched.current) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setHour(OPENING.to);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const move = (now: number) => {
      if (touched.current) return;
      const t = Math.min(1, (now - start) / OPENING.ms);
      setHour(OPENING.from + (OPENING.to - OPENING.from) * ease(0, 1, t));
      if (t < 1) frame = requestAnimationFrame(move);
    };
    frame = requestAnimationFrame(move);
    return () => cancelAnimationFrame(frame);
  }, []);

  const c = paletteAt(hour);
  const open = houses.find((h) => h.id === openId)!;
  const day = { '--ground': c.ground, '--ink-day': c.ink, '--paving': c.paving } as CSSProperties;

  const widest = Math.max(...houses.map((h) => extent(h.scene)[2]));

  return (
    <div style={day}>
      <section className="hero" aria-labelledby="title">
        <header className="bar">
          <a className="name" href="#top" id="top">Vane &amp; Sorrel</a>
          <nav aria-label="Main">
            <a href="#houses">Houses</a>
            <a href="#steps">How we work</a>
            <a href="#plot">Your plot</a>
          </nav>
        </header>

        <svg className="site" viewBox="-13 -22 27 31" overflow="visible" role="img" aria-label={`Drawing of a house and its garden at ${clockText(hour)}`}>
          <Drawing scene={lowWing.scene} hour={hour} />
        </svg>

        <div className="lead">
          <h1 id="title"><span>Small houses,</span> <span>placed for</span> <span>the sun</span></h1>
          <p>We are two architects. Before we draw a single room, we spend a day on your plot and watch where the light goes.</p>
        </div>

        <div className="day">
          <p className="now" aria-live="off">
            <strong>{clockText(hour)}</strong>
            <span>{lightNow(hour)}</span>
          </p>
          <label htmlFor="hour">Move the sun through a day in May</label>
          <input
            id="hour"
            type="range"
            min={FIRST_HOUR}
            max={LAST_HOUR}
            step={1 / 12}
            value={hour}
            aria-valuetext={`${clockText(hour)}. ${lightNow(hour)}`}
            onChange={(e) => {
              touched.current = true;
              setHour(Number(e.target.value));
            }}
          />
        </div>
      </section>

      <main>
        <section className="houses" id="houses" aria-labelledby="houses-title">
          <div className="intro">
            <h2 id="houses-title">Four houses at the same scale</h2>
            <p>All drawn at {clockText(hour)}, the hour you set at the top of the page.</p>
          </div>

          <div className="row">
            {houses.map((h) => {
              const [x, y, w, d] = extent(h.scene);
              return (
                <button
                  key={h.id}
                  type="button"
                  aria-pressed={h.id === openId}
                  aria-controls="house-detail"
                  style={{ '--share': w / widest, flexGrow: w } as CSSProperties}
                  onClick={() => setOpenId(h.id)}
                >
                  <svg viewBox={`${x} ${y} ${w} ${d}`} aria-hidden="true"><Drawing scene={h.scene} hour={hour} island /></svg>
                  <span>{h.name}</span>
                </button>
              );
            })}
          </div>

          <div className="detail" id="house-detail" aria-live="polite">
            <p className="note">{open.note}</p>
            <dl>
              <div><dt>Plot</dt><dd>{open.plot}</dd></div>
              <div><dt>Floor area</dt><dd>{open.area}</dd></div>
              <div><dt>Storeys</dt><dd>{open.storeys}</dd></div>
            </dl>
          </div>
        </section>

        <section className="steps" id="steps" aria-labelledby="steps-title">
          <h2 id="steps-title">From the first visit to the keys in {totalWeeks} weeks</h2>
          <ol>
            {steps.map((s, i) => {
              const before = steps.slice(0, i).reduce((n, p) => n + p.weeks, 0);
              return (
                <li key={s.name}>
                  <div>
                    <h3>{s.name}</h3>
                    <p>{s.text}</p>
                  </div>
                  <div className="time">
                    <span className="length" style={{ marginLeft: `${(before / totalWeeks) * 100}%`, width: `${(s.weeks / totalWeeks) * 100}%` }} />
                    <span className="weeks" style={{ marginLeft: `${(before / totalWeeks) * 100}%` }}>{s.weeks === 1 ? '1 week' : `${s.weeks} weeks`}</span>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        <PlotForm />
      </main>

      <footer>
        <p>Vane &amp; Sorrel is an invented practice, and the houses are invented too. Concept website designed and built by Victor S., 2026.</p>
      </footer>
    </div>
  );
}
