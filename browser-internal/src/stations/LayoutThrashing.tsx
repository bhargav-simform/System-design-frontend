import { useState } from 'react';

function buildThrashBoxes(n: number) {
  const host = document.createElement('div');
  host.style.cssText = 'position:absolute;left:-9999px;';
  const arr: HTMLDivElement[] = [];
  for (let i = 0; i < n; i++) {
    const d = document.createElement('div');
    d.style.cssText =
      'display:inline-block;width:8px;height:20px;margin:1px;background:#3d5aff;';
    host.appendChild(d);
    arr.push(d);
  }
  document.body.appendChild(host);
  return { host, arr };
}

export default function LayoutThrashing() {
  const [time, setTime] = useState<string>('—');
  const [timeClass, setTimeClass] = useState('num');
  const [layouts, setLayouts] = useState<string | number>('—');
  const [layoutsClass, setLayoutsClass] = useState('num');

  function runBad() {
    const { host, arr } = buildThrashBoxes(400);
    const t0 = performance.now();
    let count = 0;
    arr.forEach((box) => {
      const h = box.offsetHeight; // READ — forces layout if dirty
      count++;
      box.style.height = h * 1.02 + 'px'; // WRITE — dirties layout again
    });
    const t1 = performance.now();
    document.body.removeChild(host);
    setTime((t1 - t0).toFixed(2));
    setTimeClass('num bad');
    setLayouts(count);
    setLayoutsClass('num bad');
  }

  function runGood() {
    const { host, arr } = buildThrashBoxes(400);
    const t0 = performance.now();
    const heights = arr.map((b) => b.offsetHeight); // all READS
    arr.forEach((b, i) => (b.style.height = heights[i] * 1.02 + 'px')); // all WRITES
    const t1 = performance.now();
    document.body.removeChild(host);
    setTime((t1 - t0).toFixed(2));
    setTimeClass('num good');
    setLayouts(1);
    setLayoutsClass('num good');
  }

  return (
    <section className="station">
      <div className="kicker">Station 02</div>
      <h1 className="title">Layout thrashing, live</h1>
      <p className="dek">
        Interleaving reads (<code>offsetHeight</code>) with writes (
        <code>style.height</code>) forces a synchronous layout on every single
        iteration. Batching reads then writes collapses it to one.
      </p>

      <div className="panel">
        <h3>Resize 400 boxes two ways — same result, different cost</h3>
        <div className="btn-row">
          <button className="demo-btn danger" onClick={runBad}>
            Run: read/write interleaved (bad)
          </button>
          <button className="demo-btn primary" onClick={runGood}>
            Run: batched reads then writes (good)
          </button>
        </div>
        <div className="stat-row">
          <div className="stat">
            <div className={timeClass}>{time}</div>
            <div className="lbl">ms elapsed</div>
          </div>
          <div className="stat">
            <div className={layoutsClass}>{layouts}</div>
            <div className="lbl">forced layouts</div>
          </div>
        </div>
      </div>

      <span className="code-tag bad">Bad — forced synchronous layout</span>
      <pre className="attached">{`const boxes = document.querySelectorAll('.box');
boxes.forEach(box => {
  // READ (needs fresh layout)
  const h = box.offsetHeight;
  // WRITE (dirties layout again) — next iteration's READ forces it to run NOW
  box.style.height = (h * 1.02) + 'px';
});`}</pre>

      <span className="code-tag good">Good — batch reads, then batch writes</span>
      <pre className="attached">{`const boxes = Array.from(document.querySelectorAll('.box'));
const heights = boxes.map(b => b.offsetHeight);      // all READS first
boxes.forEach((b, i) => b.style.height = (heights[i] * 1.02) + 'px'); // all WRITES after`}</pre>

      <div className="callout">
        💡 This is exactly what FastDOM, React's batched updates, and{' '}
        <code>requestAnimationFrame</code> schedulers exist to enforce
        automatically.
      </div>
    </section>
  );
}
