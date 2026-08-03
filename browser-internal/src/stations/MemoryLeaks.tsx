import { useRef, useState } from 'react';

type LeakEntry = { title: string; bad: string; good: string };

const LEAKS: LeakEntry[] = [
  {
    title: 'Forgotten event listeners',
    bad: `class WidgetBad {
  constructor() {
    this.onResize = () => this.render();
    window.addEventListener('resize', this.onResize);
  }
  // no cleanup — window keeps this.onResize (and 'this') alive forever
}`,
    good: `class WidgetGood {
  constructor() {
    this.onResize = () => this.render();
    window.addEventListener('resize', this.onResize);
  }
  destroy() {
    window.removeEventListener('resize', this.onResize);
  }
}`,
  },
  {
    title: 'Detached DOM nodes',
    bad: `const cache = {};
cache['big-list'] = document.getElementById('big-list');
document.getElementById('big-list').remove();
// removed from DOM, but cache still refs it — whole subtree stays in memory`,
    good: `function removeAndClear(id) {
  document.getElementById(id)?.remove();
  delete cache[id];
}`,
  },
  {
    title: 'Timers holding closures',
    bad: `function startPolling(largeData) {
  setInterval(() => console.log(largeData.length), 5000);
  // closure keeps largeData alive as long as the interval runs
}`,
    good: `function startPolling(largeData) {
  const id = setInterval(() => console.log(largeData.length), 5000);
  return () => clearInterval(id);
}`,
  },
  {
    title: 'Accidental globals',
    bad: `function leaky() {
  accidental = 'attached to window'; // missing let/const/var
}`,
    good: `function clean() {
  const local = 'scoped properly';
}`,
  },
  {
    title: 'Over-capturing closures',
    bad: `function makeCounter(hugeArray) {
  const length = hugeArray.length;
  return () => length; // hugeArray still reachable via closure scope
}`,
    good: `function makeCounter(hugeArray) {
  const length = hugeArray.length;
  hugeArray = null; // explicitly drop the reference
  return () => length;
}`,
  },
  {
    title: 'Map vs WeakMap for object-keyed caches',
    bad: `const cache = new Map();
cache.set(domNode, computeExpensive(domNode));
// domNode stays alive even after being removed from the document`,
    good: `const cache = new WeakMap();
cache.set(domNode, computeExpensive(domNode));
// no other refs -> both key and value become collectible`,
  },
];

export default function MemoryLeaks() {
  const [activeLeak, setActiveLeak] = useState(0);
  const [handlerCount, setHandlerCount] = useState(0);
  const handlersRef = useRef<Array<() => void>>([]);
  const runningRef = useRef(false);

  function mountUnmount(withCleanup: boolean) {
    if (runningRef.current) return;
    runningRef.current = true;
    if (withCleanup) {
      handlersRef.current = [];
      setHandlerCount(0);
    }
    let i = 0;
    const iv = setInterval(() => {
      const handler = () => {};
      window.addEventListener('scroll', handler);
      if (withCleanup) {
        window.removeEventListener('scroll', handler);
      } else {
        handlersRef.current.push(handler);
        setHandlerCount(handlersRef.current.length);
      }
      i++;
      if (i >= 8) {
        clearInterval(iv);
        runningRef.current = false;
      }
    }, 140);
  }

  const leak = LEAKS[activeLeak];

  return (
    <section className="station">
      <div className="kicker">Station 06</div>
      <h1 className="title">Memory leaks — the six patterns</h1>
      <p className="dek">Pick a pattern to see the bad version and its fix side by side.</p>

      <div className="leak-tabs">
        {LEAKS.map((l, i) => (
          <button
            key={l.title}
            className={'demo-btn' + (i === activeLeak ? ' primary' : '')}
            onClick={() => setActiveLeak(i)}
          >
            {l.title}
          </button>
        ))}
      </div>

      <div className="panel">
        <h3>{leak.title}</h3>
        <span className="code-tag bad">Bad</span>
        <pre className="attached">{leak.bad}</pre>
        <span className="code-tag good">Good</span>
        <pre className="attached">{leak.good}</pre>
      </div>

      <div className="panel">
        <h3>Simulate it: mount / unmount a widget 8 times</h3>
        <div className="btn-row">
          <button className="demo-btn danger" onClick={() => mountUnmount(false)}>
            Mount+unmount without cleanup
          </button>
          <button className="demo-btn primary" onClick={() => mountUnmount(true)}>
            Mount+unmount with cleanup
          </button>
        </div>
        <div className="leak-grid">
          {Array.from({ length: 24 }, (_, i) => (
            <div key={i} className={'leak-cell' + (i < handlerCount ? ' alive' : '')} />
          ))}
        </div>
        <div className="stat-row">
          <div className={handlerCount > 0 ? 'stat' : 'stat'}>
            <div className={handlerCount > 0 ? 'num bad' : 'num good'}>{handlerCount}</div>
            <div className="lbl">listeners still attached</div>
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>Detecting these for real</h3>
        <ul style={{ margin: 0, paddingLeft: 20, color: 'var(--ink-soft)' }}>
          <li>
            <b>Performance Monitor</b> — a JS Heap line that only trends up is
            your first signal.
          </li>
          <li>
            <b>Heap Snapshot comparison</b> — snapshot, repeat an action,
            snapshot again, diff.
          </li>
          <li>
            <b>Three-snapshot technique</b> — objects present in both deltas
            are real leaks, not noise.
          </li>
        </ul>
      </div>
    </section>
  );
}
