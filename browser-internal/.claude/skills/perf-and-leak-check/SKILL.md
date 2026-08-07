---
name: perf-and-leak-check
description: Review React/TS code in this repo for layout-thrashing (forced synchronous reflow), unbatched style reads/writes, and JS memory-leak patterns (detached DOM refs, uncleared listeners/timers, oversized closures, accidental globals). Use before committing changes that touch the DOM directly, add refs/caches, or register listeners/timers/intervals.
---

# Perf & leak check

This repo (browser-internal) teaches rendering-pipeline and GC concepts via interactive
stations. Code changes here should not themselves demonstrate the bugs being explained.
Apply this checklist to any diff that touches the DOM directly, refs, listeners, timers,
or module/component-level caches.

## 1. Layout thrashing (forced synchronous reflow)

Flag any loop or sequence that interleaves a style **write** then a geometry **read**
(`offsetHeight`, `offsetWidth`, `getBoundingClientRect`, `scrollTop/Left`, `clientWidth`, etc.)
on different elements without batching:

```js
// BAD: write, read, write, read — each read forces a synchronous reflow
els.forEach(el => {
  el.style.height = `${x}px`;
  console.log(el.offsetHeight);
});

// GOOD: batch all writes, then all reads
els.forEach(el => { el.style.height = `${x}px`; });
els.forEach(el => { console.log(el.offsetHeight); });
```

In React specifically, watch for reading layout in the same tick as a state-driven style
change (e.g. inside `useLayoutEffect` right after setting inline styles from props) without
batching across elements.

Also flag `transform`/`opacity` alternatives being replaced with `top`/`left`/`width`/`height`
animations — the former can skip Layout+Paint; the latter cannot.

## 2. Memory leak patterns

- **Detached DOM refs / caches**: any `Map`/object keyed by id that stores DOM nodes or
  React refs (`useRef` maps, manual `Map<id, HTMLElement>`) must delete entries when the
  underlying item is removed from the list/state. Flag caches that only ever `.set()`.
- **Uncleared listeners/timers**: every `addEventListener`, `setInterval`, `setTimeout`
  (recurring), or subscription started in a component/`useEffect` must have a matching
  `removeEventListener`/`clearInterval`/`clearTimeout`/unsubscribe in the cleanup path
  (`useEffect` return function, or explicit teardown for class components/vanilla code).
- **Closures over large scope**: a small callback that outlives a large local
  (array/object built for one-time use) should have that large local dereferenced/nulled
  or scoped so it isn't retained by the closure.
- **Accidental globals / unbounded module-level state**: flag assignments to `window.*`
  outside of intentional, documented globals, and module-level caches/arrays that grow
  without a bound or eviction policy.

## How to apply

- On review, grep the diff for `addEventListener`, `setInterval`, `setTimeout`, `useRef`,
  `useEffect`, `.style.`, `offsetHeight|offsetWidth|getBoundingClientRect|scrollTop|scrollLeft|clientWidth|clientHeight`.
- For each hit, check the corresponding cleanup/batching exists.
- Report findings inline with the specific line and the fix (batch reads/writes separately,
  add cleanup, delete cache entries on removal, avoid retaining large closures).
