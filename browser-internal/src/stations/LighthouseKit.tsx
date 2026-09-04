import { useState } from 'react';

type Page = {
  id: string;
  title: string;
  path: string;
  desc: string;
  bad: string;
  good: string;
};

const PAGES: Page[] = [
  {
    id: 'rendering',
    title: 'Rendering: left vs transform',
    path: '/lighthouse/rendering.html',
    desc: '600 boxes animate for 4s on load. left forces layout every frame; transform is composite-only.',
    bad: `document.getElementById('mode').textContent = 'BAD (left)';
function frameBad(t) {
  const s = t / 500;
  for (let i = 0; i < boxes.length; i++) {
    boxes[i].style.left = (20 + Math.sin(s + i * 0.1) * 200) + 'px';
  }
  if (t < 4000) requestAnimationFrame(frameBad);
}
requestAnimationFrame((t0) => requestAnimationFrame((t) => frameBad(t - t0)));`,
    good: `document.getElementById('mode').textContent = 'GOOD (transform)';
function frameGood(t) {
  const s = t / 500;
  for (let i = 0; i < boxes.length; i++) {
    boxes[i].style.transform = \`translateX(\${Math.sin(s + i * 0.1) * 200}px)\`;
  }
  if (t < 4000) requestAnimationFrame(frameGood);
}
requestAnimationFrame((t0) => requestAnimationFrame((t) => frameGood(t - t0)));`,
  },
  {
    id: 'thrashing',
    title: 'Layout thrashing',
    path: '/lighthouse/thrashing.html',
    desc: '1,500 bars resized every frame for 4s. Interleaved read/write forces a layout per element; batched read/write forces one per frame.',
    bad: `document.getElementById('mode').textContent = 'BAD (interleaved read/write)';
function frameBad(t) {
  for (let i = 0; i < bars.length; i++) {
    const h = bars[i].offsetHeight;             // READ — forces layout if dirty
    bars[i].style.height = ((h % 30) + 8) + 'px'; // WRITE — dirties layout again
  }
  if (t < 4000) requestAnimationFrame(frameBad);
}
requestAnimationFrame((t0) => requestAnimationFrame((t) => frameBad(t - t0)));`,
    good: `document.getElementById('mode').textContent = 'GOOD (batched read/write)';
function frameGood(t) {
  const heights = bars.map((b) => b.offsetHeight);          // all READS first
  bars.forEach((b, i) => (b.style.height = ((heights[i] % 30) + 8) + 'px')); // all WRITES after
  if (t < 4000) requestAnimationFrame(frameGood);
}
requestAnimationFrame((t0) => requestAnimationFrame((t) => frameGood(t - t0)));`,
  },
  {
    id: 'mass-dom',
    title: 'Mass DOM update',
    path: '/lighthouse/mass-dom.html',
    desc: '100,000 cells recolor every frame for 4s. Forcing a layout read-back per node blocks batching; write-only lets the browser batch the whole pass.',
    bad: `document.getElementById('mode').textContent = 'BAD (forced read-back per node)';
function frameBad(t) {
  for (let i = 0; i < cells.length; i++) {
    cells[i].style.background = \`hsl(\${(t / 5 + i * 4) % 360}, 70%, 55%)\`;
    void cells[i].offsetTop; // forces layout NOW, per node
  }
  if (t < 4000) requestAnimationFrame(frameBad);
}
requestAnimationFrame((t0) => requestAnimationFrame((t) => frameBad(t - t0)));`,
    good: `document.getElementById('mode').textContent = 'GOOD (write-only batch)';
function frameGood(t) {
  for (let i = 0; i < cells.length; i++) {
    cells[i].style.background = \`hsl(\${(t / 5 + i * 4) % 360}, 70%, 55%)\`;
  }
  if (t < 4000) requestAnimationFrame(frameGood);
}
requestAnimationFrame((t0) => requestAnimationFrame((t) => frameGood(t - t0)));`,
  },
  {
    id: 'leaks',
    title: 'Memory leak (mount/unmount churn)',
    path: '/lighthouse/leaks.html',
    desc: 'Mounts/unmounts a 5,000-node widget 40 times. No cleanup keeps listeners + closures + detached DOM alive; cleanup lets each cycle be collected.',
    bad: `document.getElementById('mode').textContent = 'BAD (no cleanup)';
function runBad() {
  const { host, bigPayload } = makeWidget();
  const onResize = () => bigPayload.length;   // closure keeps bigPayload alive
  window.addEventListener('resize', onResize);
  cache['widget-' + cycle] = host;            // cached ref outlives host.remove()
  host.remove();
  cycle++;
  countEl.textContent = cycle;
  if (cycle < 40) requestAnimationFrame(runBad);
}
requestAnimationFrame(runBad);`,
    good: `document.getElementById('mode').textContent = 'GOOD (cleaned up)';
function runGood() {
  const { host, bigPayload } = makeWidget();
  const onResize = () => bigPayload.length;
  window.addEventListener('resize', onResize);
  window.removeEventListener('resize', onResize);
  host.remove();
  cycle++;
  countEl.textContent = cycle;
  if (cycle < 40) requestAnimationFrame(runGood);
}
requestAnimationFrame(runGood);`,
  },
  {
    id: 'listeners',
    title: 'Event listener bloat',
    path: '/lighthouse/listeners.html',
    desc: '2,000 cells rebuilt 10 times on load. A listener per cell per rebuild piles up closures and DOM refs; one delegated listener on the container never grows.',
    bad: `document.getElementById('mode').textContent = 'BAD (per-node listeners, no cleanup)';
function buildBad(round) {
  stage.innerHTML = '';
  const bigPayload = new Array(2000).fill('round-' + round);
  for (let i = 0; i < N; i++) {
    const el = document.createElement('div');
    el.className = 'cell';
    el.addEventListener('click', () => {
      el.classList.add('hit');
      void bigPayload.length; // closure keeps bigPayload alive per cell
    });
    stage.appendChild(el);
  }
}
let roundBad = 0;
function runBad() {
  buildBad(roundBad);
  roundBad++;
  if (roundBad < ROUNDS) requestAnimationFrame(runBad);
}
requestAnimationFrame(runBad);`,
    good: `document.getElementById('mode').textContent = 'GOOD (delegated listener)';
function buildGood(round) {
  stage.innerHTML = '';
  const bigPayload = new Array(2000).fill('round-' + round);
  void bigPayload.length;
  for (let i = 0; i < N; i++) {
    const el = document.createElement('div');
    el.className = 'cell';
    stage.appendChild(el);
  }
}
function onStageClick(e) {
  if (e.target.classList.contains('cell')) e.target.classList.add('hit');
}
stage.addEventListener('click', onStageClick);
let roundGood = 0;
function runGood() {
  buildGood(roundGood);
  roundGood++;
  if (roundGood < ROUNDS) requestAnimationFrame(runGood);
}
requestAnimationFrame(runGood);`,
  },
];

export default function LighthouseKit() {
  const [active, setActive] = useState(0);
  const page = PAGES[active];

  return (
    <section className="station">
      <div className="kicker">Lighthouse Kit</div>
      <h1 className="title">Comment/uncomment, then run Lighthouse for real</h1>
      <p className="dek">
        Each topic below is a plain standalone HTML page under{' '}
        <code>public/lighthouse/</code> — no React, no bundler in the loop, so
        Lighthouse scores the demo itself. Open the file, comment out the{' '}
        <b>BAD</b> block, uncomment the <b>GOOD</b> block (or vice versa),
        save, reload the URL, and run Lighthouse again to get two real,
        comparable reports.
      </p>

      <div className="leak-tabs">
        {PAGES.map((p, i) => (
          <button
            key={p.id}
            className={'demo-btn' + (i === active ? ' primary' : '')}
            onClick={() => setActive(i)}
          >
            {p.title}
          </button>
        ))}
      </div>

      <div className="panel">
        <h3>{page.title}</h3>
        <p style={{ marginBottom: 14 }}>{page.desc}</p>
        <div className="btn-row">
          <a
            className="demo-btn primary"
            href={page.path}
            target="_blank"
            rel="noreferrer"
          >
            Open standalone page ↗
          </a>
          <span className="pill warn">File: public{page.path}</span>
        </div>

        <span className="code-tag bad">Bad block (comment this out to switch)</span>
        <pre className="attached">{page.bad}</pre>
        <span className="code-tag good">Good block (uncomment this instead)</span>
        <pre className="attached">{page.good}</pre>
      </div>

      <div className="panel">
        <h3>How to run the comparison</h3>
        <ol style={{ margin: 0, paddingLeft: 20, color: 'var(--ink-soft)' }}>
          <li style={{ marginBottom: 8 }}>
            Open <code>public{page.path}</code> in your editor. Only one of
            the two blocks above should be active at a time — the other
            commented out.
          </li>
          <li style={{ marginBottom: 8 }}>
            With the <b>bad</b> block active, open the page at{' '}
            <code>{page.path}</code> in Chrome, run DevTools → Lighthouse
            (Performance category, throttled), and save the score.
          </li>
          <li style={{ marginBottom: 8 }}>
            Comment out the bad block, uncomment the good block, save the
            file, hard-reload the page, run Lighthouse again.
          </li>
          <li>
            Compare Total Blocking Time, TBT-driving long tasks, and CLS
            between the two runs — the diff is directly attributable to the
            one code change.
          </li>
        </ol>
      </div>

      <div className="callout">
        💡 Lighthouse does a fresh cold load every run — it can't click a
        toggle for you. That's exactly why these are separate static files
        with a real code edit between runs, not a UI switch.
      </div>
    </section>
  );
}
