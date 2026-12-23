// audio-duration.ts — the length label on the picker's audio cards (issue #116).
//
// The browser reads the length, not the backend: image_meta.py parses image and
// video containers only, and an <audio preload="metadata"> already knows how to
// read every format the card's own ▶ can play. A file the browser cannot decode
// gets no label, which is also a file ▶ cannot preview.
//
// The probe element is never put in the card or anywhere in the document. It is
// released as soon as it has answered, because an engine caps how many live
// media players one page may hold, and a flat listing has thousands of cards.

/** How many files are probed at once. */
const MAX_PROBES = 4;

export interface DurationLabelOptions {
  /** The element that actually scrolls, for the reason installLazyMedia requires one. */
  root: Element;
  rootMargin?: string;
}

// Lengths already read, so a re-render (a star, a filter keystroke) repaints
// from memory. Keyed by the label's `data-key`, which carries the file's mtime:
// a re-rendered take under the same name is probed again. `null` is a file the
// browser could not read, which is not retried.
const known = new Map<string, number | null>();

/** `m:ss`, or `h:mm:ss` from an hour up. "" for a length nobody knows. */
export function formatDuration(seconds: number | null): string {
  if (seconds === null || !Number.isFinite(seconds) || seconds < 0) return "";
  // A 0.4 s effect is a real, playable file: "0:00" would call it empty.
  const total = seconds > 0 ? Math.max(1, Math.round(seconds)) : 0;
  const s = String(total % 60).padStart(2, "0");
  const minutes = Math.floor(total / 60);
  if (minutes < 60) return `${minutes}:${s}`;
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}:${s}`;
}

/**
 * Fill every `[data-duration-src]` label under `container` as it scrolls near
 * `root`. Returns a disposer that drops the queue and aborts running probes;
 * call it before the next render and on teardown.
 */
export function installDurationLabels(container: Element, opts: DurationLabelOptions): () => void {
  const waiting: HTMLElement[] = [];
  const running = new Set<() => void>();
  let disposed = false;

  const paint = (label: HTMLElement, seconds: number | null) => {
    const text = formatDuration(seconds);
    if (text) label.textContent = text;
  };

  const pump = () => {
    while (!disposed && running.size < MAX_PROBES) {
      const label = waiting.shift();
      if (!label) return;
      probe(label);
    }
  };

  const probe = (label: HTMLElement) => {
    const { durationSrc: src = "", key = "" } = label.dataset;
    const el = document.createElement("audio");
    const release = () => {
      el.onloadedmetadata = null;
      el.onerror = null;
      el.removeAttribute("src");
      el.load();
      running.delete(release);
    };
    const settle = (seconds: number | null) => {
      release();
      known.set(key, seconds);
      paint(label, seconds);
      pump();
    };
    el.onloadedmetadata = () => settle(el.duration);
    el.onerror = () => settle(null);
    running.add(release);
    el.preload = "metadata";
    el.src = src;
  };

  const pending: HTMLElement[] = [];
  for (const label of container.querySelectorAll<HTMLElement>("[data-duration-src]")) {
    const seconds = known.get(label.dataset.key ?? "");
    if (seconds === undefined) pending.push(label);
    else paint(label, seconds);
  }
  if (!pending.length || typeof IntersectionObserver === "undefined") return () => {};

  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        waiting.push(e.target as HTMLElement);
      }
      pump();
    },
    { root: opts.root, rootMargin: opts.rootMargin ?? "300px" },
  );
  for (const label of pending) io.observe(label);

  return () => {
    disposed = true;
    io.disconnect();
    waiting.length = 0;
    for (const release of [...running]) release();
  };
}
