// @vitest-environment jsdom
// The audio cards' length labels (issue #116). jsdom has no media pipeline, so
// a probe's answer is dispatched by hand; tests/e2e/audio-preview.spec.js is
// where a real engine reads a real file's length.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { formatDuration, installDurationLabels } from "../../src/audio-duration.ts";

describe("formatDuration", () => {
  it.each([
    [0, "0:00"],
    [0.3, "0:01"],
    [9.6, "0:10"],
    [59.7, "1:00"],
    [754, "12:34"],
    [3599.6, "1:00:00"],
    [3725, "1:02:05"],
  ])("%s s reads %s", (s, text) => {
    expect(formatDuration(s)).toBe(text);
  });

  it.each([null, Number.NaN, Number.POSITIVE_INFINITY, -1])("%s has no label", (s) => {
    expect(formatDuration(s)).toBe("");
  });
});

describe("installDurationLabels", () => {
  let probes;
  let observers;
  let prefix = 0;

  beforeEach(() => {
    prefix++; // The module remembers lengths, so every test uses its own keys.
    probes = [];
    observers = [];
    vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => {});
    const create = document.createElement.bind(document);
    vi.spyOn(document, "createElement").mockImplementation((tag, opts) => {
      const el = create(tag, opts);
      if (tag === "audio") probes.push(el);
      return el;
    });
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(cb, opts) {
          Object.assign(this, { cb, opts, targets: new Set() });
          observers.push(this);
        }
        observe(el) {
          this.targets.add(el);
        }
        unobserve(el) {
          this.targets.delete(el);
        }
        disconnect() {
          this.targets.clear();
        }
        show(...els) {
          this.cb(els.map((target) => ({ target, isIntersecting: true })));
        }
      },
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  function grid(count) {
    const el = document.createElement("div");
    for (let i = 0; i < count; i++) {
      const label = document.createElement("div");
      label.dataset.durationSrc = `/view/${i}.wav`;
      label.dataset.key = `${prefix}/${i}`;
      label.textContent = "-";
      el.appendChild(label);
    }
    return el;
  }

  const answer = (el, seconds) => {
    Object.defineProperty(el, "duration", { value: seconds, configurable: true });
    el.dispatchEvent(new Event("loadedmetadata"));
  };

  it("probes a label only once it is near the scroller, then releases the probe", () => {
    const el = grid(2);
    const root = document.createElement("div");
    installDurationLabels(el, { root });
    expect(observers[0].opts.root).toBe(root);
    expect(probes).toHaveLength(0);

    observers[0].show(el.children[1]);
    expect(probes.map((p) => p.getAttribute("src"))).toEqual(["/view/1.wav"]);
    expect(probes[0].preload).toBe("metadata");
    answer(probes[0], 65);
    expect([...el.children].map((c) => c.textContent)).toEqual(["-", "1:05"]);
    expect(probes[0].hasAttribute("src")).toBe(false);
  });

  it("runs at most four probes at once, and a finished one lets the next start", () => {
    const el = grid(6);
    installDurationLabels(el, { root: el });
    observers[0].show(...el.children);
    expect(probes).toHaveLength(4);
    answer(probes[0], 1);
    expect(probes).toHaveLength(5);
    // An unreadable file frees its slot too, and leaves its label alone.
    probes[1].dispatchEvent(new Event("error"));
    expect(probes).toHaveLength(6);
    expect(el.children[1].textContent).toBe("-");
  });

  it("repaints a known length without probing; an unknown one is still probed", () => {
    const first = grid(1);
    installDurationLabels(first, { root: first });
    observers[0].show(first.children[0]);
    answer(probes[0], 10);

    const again = grid(2);
    installDurationLabels(again, { root: again });
    expect(again.children[0].textContent).toBe("0:10");
    expect([...observers[1].targets]).toEqual([again.children[1]]);
  });

  it("disposing aborts the running probes and starts none of the queued ones", () => {
    const el = grid(6);
    const dispose = installDurationLabels(el, { root: el });
    observers[0].show(...el.children);
    expect(probes.filter((p) => p.hasAttribute("src"))).toHaveLength(4);
    dispose();
    expect(probes).toHaveLength(4);
    expect(probes.filter((p) => p.hasAttribute("src"))).toHaveLength(0);
    answer(probes[0], 10);
    expect(el.children[0].textContent).toBe("-");
  });
});
