export default function Intro() {
  return (
    <section className="station">
      <div className="hero-station">
        <div className="kicker">Team walkthrough</div>
        <h1>
          Six things the browser does
          <br />
          that you can actually feel.
        </h1>
        <p className="dek">
          Every demo below is live and interactive — no slides pretending to
          be a browser. Click things, drag things, break things on purpose,
          then look at why. (We're deliberately skipping the event loop today
          — this is everything <em>after</em> your code runs.)
        </p>
        <div className="pipeline-strip">
          <span>Style</span>
          <span className="arr">→</span>
          <span>Layout</span>
          <span className="arr">→</span>
          <span>Paint</span>
          <span className="arr">→</span>
          <span>Composite</span>
          <span className="arr">→</span>
          <span>GC</span>
          <span className="arr">→</span>
          <span>Leak detection</span>
        </div>
      </div>
      <div className="panel" style={{ maxWidth: 848, margin: '0 56px' }}>
        <h3>How to run this session</h3>
        <p style={{ marginBottom: 0 }}>
          Pick a station from the left rail. Each one is self-contained — jump
          around based on what the team asks about. Suggested order for a
          first pass: <b>Rendering pipeline → Layout thrashing → Compositor vs.
          layout → Virtualization → GC → Memory leaks</b>.
        </p>
      </div>
    </section>
  );
}
