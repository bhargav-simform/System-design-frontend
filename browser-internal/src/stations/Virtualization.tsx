import { useEffect, useRef, useState } from 'react';

const TOTAL = 10000;
const ROW_H = 34;
const VIEWPORT_H = 260;

type Mode = 'none' | 'all' | 'virtual';

export default function Virtualization() {
  const [mode, setMode] = useState<Mode>('none');
  const [scrollTop, setScrollTop] = useState(0);
  const [renderMs, setRenderMs] = useState<string>('—');
  const [renderClass, setRenderClass] = useState('num');
  const t0Ref = useRef(0);

  function startAll() {
    t0Ref.current = performance.now();
    setMode('all');
  }
  function startVirtual() {
    t0Ref.current = performance.now();
    setScrollTop(0);
    setMode('virtual');
  }

  const start = Math.max(0, Math.floor(scrollTop / ROW_H) - 2);
  const visibleCount = Math.ceil(VIEWPORT_H / ROW_H) + 4;
  const visibleRows =
    mode === 'virtual'
      ? Array.from(
          { length: Math.min(visibleCount, TOTAL - start) },
          (_, i) => start + i,
        )
      : [];

  const mountedCount = mode === 'all' ? TOTAL : mode === 'virtual' ? visibleRows.length : 0;

  // Measure paint cost after the DOM actually commits, not during render.
  useEffect(() => {
    if (mode === 'none') return;
    const raf = requestAnimationFrame(() => {
      const t1 = performance.now();
      setRenderMs((t1 - t0Ref.current).toFixed(1));
      setRenderClass(mode === 'all' ? 'num bad' : 'num good');
    });
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  return (
    <section className="station">
      <div className="kicker">Station 04</div>
      <h1 className="title">List virtualization</h1>
      <p className="dek">
        10,000 DOM nodes means 10,000 nodes for style/layout/paint to chew
        through. Rendering only what's on screen turns an O(n) render into
        O(viewport).
      </p>

      <div className="panel">
        <div className="btn-row">
          <button className="demo-btn danger" onClick={startAll}>
            Render all 10,000 rows
          </button>
          <button className="demo-btn primary" onClick={startVirtual}>
            Render virtualized (~12 rows)
          </button>
        </div>
        <div className="stat-row">
          <div className="stat">
            <div className={mode === 'all' ? 'num bad' : mode === 'virtual' ? 'num good' : 'num'}>
              {mountedCount.toLocaleString()}
            </div>
            <div className="lbl">DOM nodes mounted</div>
          </div>
          <div className="stat">
            <div className={renderClass}>{renderMs}</div>
            <div className="lbl">ms to render</div>
          </div>
        </div>
        <div
          className="list-demo"
          style={{ height: VIEWPORT_H }}
          onScroll={(e) => {
            if (mode === 'virtual') setScrollTop(e.currentTarget.scrollTop);
          }}
        >
          {mode === 'all' &&
            Array.from({ length: TOTAL }, (_, i) => (
              <div className="list-row" key={i}>
                <b>#{i}</b>
                <span>row item — full DOM node</span>
              </div>
            ))}
          {mode === 'virtual' && (
            <div style={{ height: TOTAL * ROW_H, position: 'relative' }}>
              {visibleRows.map((i) => (
                <div
                  className="list-row"
                  key={i}
                  style={{ position: 'absolute', top: i * ROW_H, left: 0, right: 0 }}
                >
                  <b>#{i}</b>
                  <span>row item — recycled node</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="callout">
        💡 This is what <code>react-window</code> / <code>react-virtualized</code>{' '}
        and CSS <code>content-visibility: auto</code> both solve — just at
        different layers.
      </div>
    </section>
  );
}
