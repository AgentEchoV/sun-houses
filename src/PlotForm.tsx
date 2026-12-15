import { useState, type FormEvent } from 'react';

const round = (v: number, to: number) => Math.round(v / to) * to;

/** A first guess at what fits: one metre free on each side, at most 40% of the length built. */
const fit = (width: number, length: number) => {
  const w = Math.min(Math.max(width - 2, 0), 12);
  const d = Math.min(length * 0.4, 10);
  return { w, d, area: round(w * d * 2 * 0.82, 5), tight: width < 5.5 || width * length < 90 };
};

const LIMIT = { min: 3, max: 60 };
const inRange = (v: number) => Number.isFinite(v) && v >= LIMIT.min && v <= LIMIT.max;

export function PlotForm() {
  const [width, setWidth] = useState('9');
  const [length, setLength] = useState('26');
  const [email, setEmail] = useState('');
  const [problem, setProblem] = useState<{ field: 'size' | 'email'; text: string } | null>(null);
  const [sent, setSent] = useState(false);

  const w = Number(width);
  const l = Number(length);
  const ok = inRange(w) && inRange(l);
  const house = ok ? fit(w, l) : null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!ok) return setProblem({ field: 'size', text: `Enter a width and length between ${LIMIT.min} and ${LIMIT.max} metres.` });
    if (!/^\S+@\S+\.\S+$/.test(email)) return setProblem({ field: 'email', text: 'Enter your full email address, like anna@example.com.' });
    setProblem(null);
    setSent(true);
  };

  return (
    <section className="plot" id="plot" aria-labelledby="plot-title">
      <div className="sketch">
        <svg viewBox="-1 -1 62 62" role="img" aria-label={house ? `Plan of a plot ${w} by ${l} metres with a house of about ${house.area} square metres` : 'Plan of your plot'}>
          {house && (
            <g transform={`translate(${30 - (w * scaleFor(w, l)) / 2} ${30 - (l * scaleFor(w, l)) / 2}) scale(${scaleFor(w, l)})`}>
              <rect className="land" width={w} height={l} />
              <rect className="cast" x={(w - house.w) / 2 + 1.6} y={l * 0.16 - 2.2} width={house.w} height={house.d + 0.6} />
              <rect className="home" x={(w - house.w) / 2} y={l * 0.16} width={house.w} height={house.d} />
              <line className="ridge" x1={(w - house.w) / 2} x2={(w + house.w) / 2} y1={l * 0.16 + house.d / 2} y2={l * 0.16 + house.d / 2} />
            </g>
          )}
        </svg>
      </div>

      <form onSubmit={submit} noValidate>
        <h2 id="plot-title">What fits on your plot?</h2>
        <fieldset aria-describedby="answer">
          <legend>Plot size in metres</legend>
          <label>Width<input inputMode="decimal" value={width} aria-invalid={problem?.field === 'size'} onChange={(e) => { setWidth(e.target.value.replace(',', '.')); setSent(false); }} /></label>
          <label>Length<input inputMode="decimal" value={length} aria-invalid={problem?.field === 'size'} onChange={(e) => { setLength(e.target.value.replace(',', '.')); setSent(false); }} /></label>
        </fieldset>

        <p className="answer" id="answer" aria-live="polite">
          {!house
            ? 'Enter both sides to see a first plan.'
            : house.tight
              ? 'That is tight for a house. Send it anyway, tight plots are our favourites.'
              : `Room for a two-storey house of about ${house.area} m², with the garden on the south side.`}
        </p>

        <label className="email">Your email<input type="email" autoComplete="email" value={email} aria-invalid={problem?.field === 'email'} onChange={(e) => { setEmail(e.target.value); setSent(false); }} /></label>
        <button type="submit">Ask for a plot visit</button>
        <p className={problem ? 'result bad' : 'result'} role="status">
          {problem ? problem.text : sent ? 'This is a demo, so nothing was sent. On a live site you would get a visit date by email.' : ''}
        </p>
      </form>
    </section>
  );
}

function scaleFor(w: number, l: number): number {
  return Math.min(58 / l, 58 / w, 2.6);
}
