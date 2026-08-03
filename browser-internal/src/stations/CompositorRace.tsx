import { useRef } from 'react';

export default function CompositorRace() {
  const layoutRef = useRef<HTMLDivElement>(null);
  const compositeRef = useRef<HTMLDivElement>(null);

  function run() {
    const a = layoutRef.current;
    const b = compositeRef.current;
    if (!a || !b) return;
    [a, b].forEach((el) => {
      el.style.transition = 'none';
      el.style.left = '20px';
      el.style.transform = 'none';
      el.getBoundingClientRect();
    });
    requestAnimationFrame(() => {
      a.style.transition = 'left 1.6s ease-in-out';
      b.style.transition = 'transform 1.6s ease-in-out';
      a.style.left = '260px';
      b.style.transform = 'translateX(240px)';
    });
  }

  return (
    <section className="station">
      <div className="kicker">Station 03</div>
      <h1 className="title">Compositor-only vs. layout-triggering animation</h1>
      <p className="dek">
        Same visual move, two engines. One re-runs layout every frame; the
        other hands the whole thing to the GPU compositor.
      </p>

      <div className="panel">
        <div className="grid2">
          <div>
            <h3>
              <span className="pill bad">Layout path</span> animates{' '}
              <code>left</code>
            </h3>
            <div className="sandbox">
              <div className="box" ref={layoutRef} />
              <div className="track-label">left: 0 → 300px</div>
            </div>
          </div>
          <div>
            <h3>
              <span className="pill good">Compositor path</span> animates{' '}
              <code>transform</code>
            </h3>
            <div className="sandbox">
              <div className="box" ref={compositeRef} style={{ willChange: 'transform' }} />
              <div className="track-label">transform: translateX(300px)</div>
            </div>
          </div>
        </div>
        <div className="btn-row">
          <button className="demo-btn primary" onClick={run}>
            Run both simultaneously
          </button>
        </div>
        <p style={{ margin: 0, fontSize: 13.5 }}>
          Open <b>Performance</b> or <b>Rendering → Paint flashing</b> in
          DevTools before clicking — the left box repaints the whole track
          every frame; the right box paints once and just moves a layer.
        </p>
      </div>
    </section>
  );
}
