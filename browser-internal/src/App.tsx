import { useState } from 'react';
import './App.css';
import LayoutThrashing from './stations/LayoutThrashing';
import GarbageCollection from './stations/GarbageCollection';
import MemoryLeaks from './stations/MemoryLeaks';
import LighthouseKit from './stations/LighthouseKit';

const STATIONS = [
  { id: 'thrash', label: 'Layout thrashing', Component: LayoutThrashing },
  { id: 'gc', label: 'Garbage collection', Component: GarbageCollection },
  { id: 'leaks', label: 'Memory leaks', Component: MemoryLeaks },
  { id: 'lighthouse', label: 'Lighthouse kit', Component: LighthouseKit },
] as const;

function App() {
  const [active, setActive] = useState<string>('thrash');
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
