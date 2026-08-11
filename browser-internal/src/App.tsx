import { useState } from 'react';
import './App.css';
import Intro from './stations/Intro';
import RenderingPipeline from './stations/RenderingPipeline';
import LayoutThrashing from './stations/LayoutThrashing';
import CompositorRace from './stations/CompositorRace';
import Virtualization from './stations/Virtualization';
import GarbageCollection from './stations/GarbageCollection';
import MemoryLeaks from './stations/MemoryLeaks';
import ComparisonLab from './stations/ComparisonLab';
import LighthouseKit from './stations/LighthouseKit';
import InterviewTemplate from './stations/InterviewTemplate';

const STATIONS = [
  { id: 'intro', label: 'Start here', Component: Intro },
  { id: 'pipeline', label: 'Rendering pipeline', Component: RenderingPipeline },
  { id: 'thrash', label: 'Layout thrashing', Component: LayoutThrashing },
  { id: 'race', label: 'Compositor vs. layout', Component: CompositorRace },
  { id: 'virtual', label: 'List virtualization', Component: Virtualization },
  { id: 'gc', label: 'Garbage collection', Component: GarbageCollection },
  { id: 'leaks', label: 'Memory leaks', Component: MemoryLeaks },
  { id: 'compare', label: 'Live comparison lab', Component: ComparisonLab },
  { id: 'lighthouse', label: 'Lighthouse kit', Component: LighthouseKit },
  { id: 'template', label: 'Interview template', Component: InterviewTemplate },
] as const;

function App() {
  const [active, setActive] = useState<string>('intro');
  const current = STATIONS.find((s) => s.id === active) ?? STATIONS[0];
  const Current = current.Component;

  return (
    <div className="shell">
      <nav className="rail">
        <div className="brand">Under the Hood</div>
        <div className="brand-sub">Rendering &amp; Memory Lab</div>
        {STATIONS.map((s) => (
          <button
            key={s.id}
            type="button"
            className={'rail-btn' + (s.id === active ? ' active' : '')}
            onClick={() => {
              setActive(s.id);
              window.scrollTo(0, 0);
            }}
          >
            <span className="dot" />
            {s.label}
          </button>
        ))}
        <div className="rail-note">
          Everything here runs live in your DOM — open DevTools → Performance
          to watch real paint/layout flashes while you click. (Event loop is
          skipped on purpose — this is everything after your code runs.)
        </div>
      </nav>
      <main>
        <Current />
      </main>
    </div>
  );
}

export default App;
