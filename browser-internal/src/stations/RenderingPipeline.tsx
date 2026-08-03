import { useRef, useState } from 'react';

type Stage = 'layout' | 'paint' | 'composite';

export default function RenderingPipeline() {
  const boxRef = useRef<HTMLDivElement>(null);
  const onRef = useRef(false);
  const [stageLabel, setStageLabel] = useState('—');
  const [stageClass, setStageClass] = useState('num');
  const [cost, setCost] = useState('—');

  function trigger(stage: Stage) {
    const box = boxRef.current;
    if (!box) return;
    box.style.transition = 'none';
    box.getBoundingClientRect();
    box.style.transition = 'left .6s ease, transform .6s ease, background .6s ease';
    const toggled = !onRef.current;
    onRef.current = toggled;

    if (stage === 'layout') {
      box.style.left = toggled ? '160px' : '20px';
      box.style.transform = 'none';
      box.style.background = 'linear-gradient(135deg, var(--accent), #8fa6ff)';
      setStageLabel('Style→Layout→Paint→Composite');
      setStageClass('num bad');
      setCost('high');
    } else if (stage === 'paint') {
      box.style.left = '20px';
      box.style.transform = 'none';
      box.style.background = toggled
        ? 'linear-gradient(135deg,#e0a530,#f0c96a)'
        : 'linear-gradient(135deg, var(--accent), #8fa6ff)';
      setStageLabel('Style→Paint→Composite');
      setStageClass('num');
      setCost('medium');
    } else {
      box.style.left = '20px';
      box.style.background = 'linear-gradient(135deg, var(--accent), #8fa6ff)';
      box.style.transform = toggled ? 'translateX(140px) scale(1.1)' : 'none';
      setStageLabel('Composite only');
      setStageClass('num good');
      setCost('lowest');
    }
  }

  return (
    <section className="station">
      <div className="kicker">Station 01</div>
      <h1 className="title">The rendering pipeline</h1>
      <p className="dek">
        Every visual change goes through some suffix of this chain:{' '}
        <b>Style → Layout → Paint → Composite</b>. Which properties you touch
        decides how much of the chain re-runs.
      </p>

      <div className="panel">
        <h3>Poke a property, watch which stage lights up</h3>
        <div className="sandbox">
          <div className="box" ref={boxRef} />
        </div>
        <div className="btn-row">
          <button className="demo-btn danger" onClick={() => trigger('layout')}>
            width / left (Layout+Paint+Composite)
          </button>
          <button
            className="demo-btn"
            style={{ borderColor: '#c98a1f', color: '#c98a1f' }}
            onClick={() => trigger('paint')}
          >
            background-color (Paint+Composite)
          </button>
          <button className="demo-btn primary" onClick={() => trigger('composite')}>
            transform (Composite only)
          </button>
        </div>
        <div className="stat-row">
          <div className="stat">
            <div className={stageClass}>{stageLabel}</div>
            <div className="lbl">stages triggered</div>
          </div>
          <div className="stat">
            <div className="num">{cost}</div>
            <div className="lbl">relative cost</div>
          </div>
        </div>
      </div>

      <div className="panel">
        <h3>Which CSS triggers what</h3>
        <table className="simple-table">
          <thead>
            <tr>
              <th>Trigger</th>
              <th>Examples</th>
              <th>Cost</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Layout+Paint+Composite</td>
              <td className="mono">width, height, top, left, margin, font-size</td>
              <td>
                <span className="pill bad">Most expensive</span>
              </td>
            </tr>
            <tr>
              <td>Paint+Composite</td>
              <td className="mono">color, background-color, box-shadow</td>
              <td>
                <span className="pill warn">Medium</span>
              </td>
            </tr>
            <tr>
              <td>Composite only</td>
              <td className="mono">transform, opacity, filter</td>
              <td>
                <span className="pill good">Cheapest</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="callout">
        💡 Rule of thumb for any animation review: if it animates{' '}
        <code>width/height/top/left</code>, ask "can this be a{' '}
        <code>transform</code> instead?"
      </div>
    </section>
  );
}
