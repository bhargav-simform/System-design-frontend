import { useEffect, useRef, useState } from 'react';

type HeapObj = { reachable: boolean };

export default function GarbageCollection() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const objsRef = useRef<HeapObj[]>([]);
  const [live, setLive] = useState(0);
  const [ghost, setGhost] = useState(0);

  function draw() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const objs = objsRef.current;
    const cols = 10;
    objs.forEach((o, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = 30 + col * ((w - 60) / (cols - 1 || 1));
      const y = 30 + row * 28;
      ctx.beginPath();
      ctx.arc(x, y, 8, 0, Math.PI * 2);
      ctx.fillStyle = o.reachable ? '#3d5aff' : 'rgba(217,67,43,0.85)';
      ctx.fill();
      if (!o.reachable) {
        ctx.strokeStyle = '#d9432b';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    });

    if (objs.length === 0) {
      ctx.fillStyle = '#5d7093';
      ctx.font = '13px IBM Plex Mono, monospace';
      ctx.fillText('heap empty — click "Allocate"', 16, h / 2);
    }
  }

  function updateStats() {
    const objs = objsRef.current;
    setLive(objs.filter((o) => o.reachable).length);
    setGhost(objs.filter((o) => !o.reachable).length);
  }

  useEffect(() => {
    draw();
    const onResize = () => draw();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  function allocate() {
    for (let i = 0; i < 20; i++) objsRef.current.push({ reachable: true });
    draw();
    updateStats();
  }
  function dropRefs() {
    objsRef.current.forEach((o) => (o.reachable = false));
    draw();
    updateStats();
  }
  function sweep() {
    objsRef.current = objsRef.current.filter((o) => o.reachable);
    draw();
    updateStats();
  }

  return (
    <section className="station">
      <div className="kicker">Station 05</div>
      <h1 className="title">Garbage collection: mark-and-sweep</h1>
      <p className="dek">
        V8 doesn't count references — it starts at "roots" (globals, the call
        stack) and marks everything reachable. Anything left unmarked,
        including objects that reference <em>each other</em>, gets swept.
      </p>

      <div className="panel">
        <h3>Watch the heap: allocate objects, drop references, force a sweep</h3>
        <div className="heap-wrap">
          <canvas ref={canvasRef} />
        </div>
        <div className="btn-row">
          <button className="demo-btn" onClick={allocate}>
            Allocate 20 objects (some circular)
          </button>
          <button className="demo-btn primary" onClick={dropRefs}>
            Drop all references
          </button>
          <button className="demo-btn danger" onClick={sweep}>
            Run mark-and-sweep
          </button>
        </div>
        <div className="stat-row">
          <div className="stat">
            <div className="num">{live}</div>
            <div className="lbl">reachable objects</div>
          </div>
          <div className="stat">
            <div className={ghost > 0 ? 'num bad' : 'num'}>{ghost}</div>
            <div className="lbl">unreachable (awaiting sweep)</div>
          </div>
        </div>
      </div>

      <pre>{`let a = { name: 'A' }, b = { name: 'B' };
a.ref = b; b.ref = a;              // circular reference
a = null;  b = null;               // both now unreachable from roots
// mark-and-sweep frees both anyway — it never looked at ref counts`}</pre>
    </section>
  );
}
