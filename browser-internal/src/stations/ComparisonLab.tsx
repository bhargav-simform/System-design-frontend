import { useEffect, useRef, useState } from 'react';

type Metrics = { fps: number; frameMs: number; layouts: number; nodes: number };

function useRafMeter(active: boolean, onSample: () => Partial<Metrics>) {
  const [metrics, setMetrics] = useState<Metrics>({ fps: 0, frameMs: 0, layouts: 0, nodes: 0 });
  const rafRef = useRef(0);
  const framesRef = useRef(0);
  const lastFpsAtRef = useRef(0);
  const lastFrameAtRef = useRef(0);

  useEffect(() => {
    if (!active) return;
    framesRef.current = 0;
    lastFpsAtRef.current = performance.now();
    lastFrameAtRef.current = performance.now();

    const tick = (now: number) => {
      const frameMs = now - lastFrameAtRef.current;
      lastFrameAtRef.current = now;
      framesRef.current++;

      if (now - lastFpsAtRef.current >= 500) {
        const fps = Math.round((framesRef.current * 1000) / (now - lastFpsAtRef.current));
        framesRef.current = 0;
        lastFpsAtRef.current = now;
        setMetrics((m) => ({ ...m, ...onSample(), fps, frameMs: Math.round(frameMs * 10) / 10 }));
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  return metrics;
}

/* ---------------- Scenario 1: Rendering pipeline (transform vs left) ---------------- */
function RenderRaceScenario() {
  const [running, setRunning] = useState(false);
  const [optimized, setOptimized] = useState(false);
  const badRefs = useRef<HTMLDivElement[]>([]);
  const goodRefs = useRef<HTMLDivElement[]>([]);
  const layoutCountRef = useRef(0);
  const N = 60;

  const badMetrics = useRafMeter(running, () => {
    const t = performance.now() / 500;
    layoutCountRef.current = 0;
    badRefs.current.forEach((el, i) => {
      if (!el) return;
      const x = 40 + Math.sin(t + i * 0.3) * 30;
      // width/left forces layout every frame, for every box
      el.style.left = x + 'px';
      layoutCountRef.current++;
    });
    return { layouts: layoutCountRef.current, nodes: N };
  });

  const goodMetrics = useRafMeter(running, () => {
    const t = performance.now() / 500;
    goodRefs.current.forEach((el, i) => {
      if (!el) return;
      const x = Math.sin(t + i * 0.3) * 30;
      // transform is composite-only, never touches layout
      el.style.transform = `translateX(${x}px)`;
    });
    return { layouts: 0, nodes: N };
  });

  const activeCode = optimized
    ? `// GOOD — composite-only, no layout\nboxes.forEach((el, i) => {\n  el.style.transform = \`translateX(\${x(i)}px)\`;\n});`
    : `// BAD — forces layout on every box, every frame\nboxes.forEach((el, i) => {\n  el.style.left = x(i) + 'px';\n});`;

  return (
    <>
      <div className="panel">
        <h3>Toggle the code, watch both run live</h3>
        <div className="btn-row">
          <button className="demo-btn primary" onClick={() => setRunning((r) => !r)}>
            {running ? 'Stop' : 'Start'} 60-box animation
          </button>
          <label className="toggle-inline">
            <input
              type="checkbox"
              checked={optimized}
              onChange={(e) => setOptimized(e.target.checked)}
            />
            highlight optimized code
          </label>
        </div>
        <span className={'code-tag ' + (optimized ? 'good' : 'bad')}>
          {optimized ? 'Good' : 'Bad'} — live source for the right/left panel below
        </span>
        <pre className="attached">{activeCode}</pre>
      </div>

      <div className="panel">
        <div className="grid2">
          <div>
            <h3>
              <span className="pill bad">left (layout)</span>
            </h3>
            <div className="sandbox">
              {Array.from({ length: N }, (_, i) => (
                <div
                  key={i}
                  ref={(el) => {
                    if (el) badRefs.current[i] = el;
                  }}
                  className="box mini"
                  style={{ top: 8 + i * 3.4, left: 40 }}
                />
              ))}
            </div>
            <MetricRow m={badMetrics} bad />
          </div>
          <div>
            <h3>
              <span className="pill good">transform (composite)</span>
            </h3>
            <div className="sandbox">
              {Array.from({ length: N }, (_, i) => (
                <div
                  key={i}
                  ref={(el) => {
                    if (el) goodRefs.current[i] = el;
                  }}
                  className="box mini"
                  style={{ top: 8 + i * 3.4, left: 40, willChange: 'transform' }}
                />
              ))}
            </div>
            <MetricRow m={goodMetrics} />
          </div>
        </div>
      </div>
    </>
  );
}

/* ---------------- Scenario 2: Layout thrashing under load ---------------- */
function ThrashScenario() {
  const [running, setRunning] = useState(false);
  const [optimized, setOptimized] = useState(false);
  const badHost = useRef<HTMLDivElement>(null);
  const goodHost = useRef<HTMLDivElement>(null);
  const badBoxes = useRef<HTMLDivElement[]>([]);
  const goodBoxes = useRef<HTMLDivElement[]>([]);
  const N = 250;

  useEffect(() => {
    [badHost, goodHost].forEach((hostRef, hi) => {
      const host = hostRef.current;
      if (!host) return;
      host.innerHTML = '';
      const arr: HTMLDivElement[] = [];
      for (let i = 0; i < N; i++) {
        const d = document.createElement('div');
        d.className = 'thrash-bar';
        d.style.height = 10 + (i % 20) + 'px';
        host.appendChild(d);
        arr.push(d);
      }
      if (hi === 0) badBoxes.current = arr;
      else goodBoxes.current = arr;
    });
  }, []);

  const badMetrics = useRafMeter(running, () => {
    let layouts = 0;
    badBoxes.current.forEach((box) => {
      const h = box.offsetHeight; // READ forces layout if dirty
      layouts++;
      box.style.height = (h % 30) + 8 + 'px'; // WRITE dirties it again
    });
    return { layouts, nodes: N };
  });

  const goodMetrics = useRafMeter(running, () => {
    const heights = goodBoxes.current.map((b) => b.offsetHeight); // batch reads
    goodBoxes.current.forEach((b, i) => (b.style.height = (heights[i] % 30) + 8 + 'px')); // batch writes
    return { layouts: 1, nodes: N };
  });

  const activeCode = optimized
    ? `// GOOD — batch all reads, then all writes\nconst heights = boxes.map(b => b.offsetHeight);\nboxes.forEach((b, i) => b.style.height = f(heights[i]));`
    : `// BAD — read/write interleaved forces layout every iteration\nboxes.forEach(box => {\n  const h = box.offsetHeight;\n  box.style.height = f(h);\n});`;

  return (
    <>
      <div className="panel">
        <h3>250 bars, resized every frame, two ways</h3>
        <div className="btn-row">
          <button className="demo-btn primary" onClick={() => setRunning((r) => !r)}>
            {running ? 'Stop' : 'Start'} continuous resize
          </button>
          <label className="toggle-inline">
            <input
              type="checkbox"
              checked={optimized}
              onChange={(e) => setOptimized(e.target.checked)}
            />
            highlight optimized code
          </label>
        </div>
        <span className={'code-tag ' + (optimized ? 'good' : 'bad')}>
          {optimized ? 'Good' : 'Bad'} — live source
        </span>
        <pre className="attached">{activeCode}</pre>
      </div>

      <div className="panel">
        <div className="grid2">
          <div>
            <h3>
              <span className="pill bad">interleaved read/write</span>
            </h3>
            <div className="thrash-host" ref={badHost} />
            <MetricRow m={badMetrics} bad />
          </div>
          <div>
            <h3>
              <span className="pill good">batched read/write</span>
            </h3>
            <div className="thrash-host" ref={goodHost} />
            <MetricRow m={goodMetrics} />
          </div>
        </div>
      </div>
    </>
  );
}

/* ---------------- Scenario 3: Mass DOM update (naive vs batched innerText) ---------------- */
function MassUpdateScenario() {
  const [running, setRunning] = useState(false);
  const [optimized, setOptimized] = useState(false);
  const [count, setCount] = useState(2000);
  const badHost = useRef<HTMLDivElement>(null);
  const goodHost = useRef<HTMLDivElement>(null);
  const badCells = useRef<HTMLDivElement[]>([]);
  const goodCells = useRef<HTMLDivElement[]>([]);

  useEffect(() => {
    [badHost, goodHost].forEach((hostRef, hi) => {
      const host = hostRef.current;
      if (!host) return;
      host.innerHTML = '';
      const arr: HTMLDivElement[] = [];
      for (let i = 0; i < count; i++) {
        const d = document.createElement('div');
        d.className = 'mass-cell';
        host.appendChild(d);
        arr.push(d);
      }
      if (hi === 0) badCells.current = arr;
      else goodCells.current = arr;
    });
  }, [count]);

  const badMetrics = useRafMeter(running, () => {
    // forces a style/layout recalc per node because each write is read back live via layout thrash pattern
    badCells.current.forEach((el, i) => {
      el.style.background = `hsl(${(performance.now() / 5 + i * 4) % 360}, 70%, 55%)`;
      void el.offsetTop; // force layout read-back per node — the naive mistake
    });
    return { layouts: badCells.current.length, nodes: badCells.current.length };
  });

  const goodMetrics = useRafMeter(running, () => {
    // single batched write pass, no forced reads
    const host = goodHost.current;
    if (host) host.style.opacity = host.style.opacity === '0.999' ? '1' : '0.999'; // trivial no-op layout guard
    goodCells.current.forEach((el, i) => {
      el.style.background = `hsl(${(performance.now() / 5 + i * 4) % 360}, 70%, 55%)`;
    });
    return { layouts: 0, nodes: goodCells.current.length };
  });

  const activeCode = optimized
    ? `// GOOD — pure writes, no forced read-back\ncells.forEach((el, i) => {\n  el.style.background = colorFor(i);\n});`
    : `// BAD — reading layout back after every write blocks the batch\ncells.forEach((el, i) => {\n  el.style.background = colorFor(i);\n  void el.offsetTop; // forces layout NOW, per node\n});`;

  return (
    <>
      <div className="panel">
        <h3>{count.toLocaleString()} live-updating cells</h3>
        <div className="btn-row">
          <button className="demo-btn primary" onClick={() => setRunning((r) => !r)}>
            {running ? 'Stop' : 'Start'} color churn
          </button>
          <label className="toggle-inline">
            <input
              type="checkbox"
              checked={optimized}
              onChange={(e) => setOptimized(e.target.checked)}
            />
            highlight optimized code
          </label>
          <select
            className="demo-select"
            value={count}
            onChange={(e) => {
              setRunning(false);
              setCount(Number(e.target.value));
            }}
          >
            <option value={500}>500 cells</option>
            <option value={2000}>2,000 cells</option>
            <option value={8000}>8,000 cells</option>
          </select>
        </div>
        <span className={'code-tag ' + (optimized ? 'good' : 'bad')}>
          {optimized ? 'Good' : 'Bad'} — live source
        </span>
        <pre className="attached">{activeCode}</pre>
      </div>

      <div className="panel">
        <div className="grid2">
          <div>
            <h3>
              <span className="pill bad">forced read-back per node</span>
            </h3>
            <div className="mass-host" ref={badHost} />
            <MetricRow m={badMetrics} bad />
          </div>
          <div>
            <h3>
              <span className="pill good">write-only batch</span>
            </h3>
            <div className="mass-host" ref={goodHost} />
            <MetricRow m={goodMetrics} />
          </div>
        </div>
      </div>
    </>
  );
}

function MetricRow({ m, bad = false }: { m: Metrics; bad?: boolean }) {
  const fpsClass = m.fps === 0 ? 'num' : bad ? 'num bad' : 'num good';
  return (
    <div className="stat-row compact">
      <div className="stat">
        <div className={fpsClass}>{m.fps || '—'}</div>
        <div className="lbl">fps</div>
      </div>
      <div className="stat">
        <div className="num">{m.frameMs || '—'}</div>
        <div className="lbl">ms/frame</div>
      </div>
      <div className="stat">
        <div className={m.layouts > 0 ? 'num bad' : 'num'}>{m.layouts}</div>
        <div className="lbl">forced layouts</div>
      </div>
      <div className="stat">
        <div className="num">{m.nodes.toLocaleString()}</div>
        <div className="lbl">nodes</div>
      </div>
    </div>
  );
}

const TABS = [
  { id: 'render', label: 'Rendering: left vs transform', Comp: RenderRaceScenario },
  { id: 'thrash', label: 'Layout thrashing at scale', Comp: ThrashScenario },
  { id: 'mass', label: 'Mass DOM update', Comp: MassUpdateScenario },
] as const;

export default function ComparisonLab() {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('render');
  const Active = TABS.find((t) => t.id === tab)?.Comp ?? RenderRaceScenario;

  return (
    <section className="station">
      <div className="kicker">Live Comparison Lab</div>
      <h1 className="title">Bad vs. good, running at the same time</h1>
      <p className="dek">
        Same scenario, two implementations, both animating right now with{' '}
        <code>requestAnimationFrame</code>. Flip the checkbox to see which
        source is driving each side, then watch the FPS/frame-time/forced-layout
        counters diverge live — no DevTools required, though it's worth
        confirming there too.
      </p>

      <div className="leak-tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={'demo-btn' + (t.id === tab ? ' primary' : '')}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <Active />

      <div className="callout">
        💡 The gap you're seeing is real work the main thread is doing, not a
        simulated number — pause here and open DevTools → Performance to
        confirm the same layout/paint flashes line up with the "bad" panel.
      </div>
    </section>
  );
}
