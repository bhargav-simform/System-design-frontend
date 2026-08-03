export default function InterviewTemplate() {
  return (
    <section className="station">
      <div className="kicker">Station 07</div>
      <h1 className="title">Structuring the system design answer</h1>
      <p className="dek">
        When an interviewer (or a teammate) asks "how would you make this
        performant," walk the same pipeline in order.
      </p>
      <div className="panel">
        <ul style={{ margin: 0, paddingLeft: 20 }}>
          <li style={{ marginBottom: 10 }}>
            <b>Rendering:</b> which CSS you touch decides Layout vs Paint vs
            Composite — prefer <code>transform</code>/<code>opacity</code>,
            use <code>content-visibility</code> or virtualization for long
            lists.
          </li>
          <li style={{ marginBottom: 10 }}>
            <b>DOM access patterns:</b> batch reads before writes; name the
            scheduler abstraction (FastDOM-style) if the team is large.
          </li>
          <li style={{ marginBottom: 10 }}>
            <b>Memory:</b> call out listener/timer cleanup,{' '}
            <code>WeakMap</code> for object-keyed caches, detached-node risk on
            SPA route changes.
          </li>
          <li>
            <b>Verification:</b> name concrete DevTools techniques — heap
            snapshots, Performance Monitor, Lighthouse — not just the
            concepts.
          </li>
        </ul>
      </div>
      <div className="callout">
        💡 Naming the DevTools workflow, not just the concept, is usually what
        separates a strong answer from a memorized one.
      </div>
    </section>
  );
}
