// The media-extension sets exist on both sides of the wire: the frontend takes
// them from the kit, and gallery_loader.py declares its own because Python
// cannot import the kit. The backend clamps /list to its copy, so a set that
// drifts lists nothing for the missing extension and reports no error.
//
// The Python literal is read from the source rather than copied here, since a
// third copy would drift the same way.

import { readFileSync } from "node:fs";
import { AUDIO_EXTS, IMG_EXTS, VIDEO_EXTS } from "@laurigates/comfy-modal-kit";
import { describe, expect, it } from "vitest";

const BACKEND = readFileSync(new URL("../../gallery_loader.py", import.meta.url), "utf8");

/** The members of a top-level `NAME = {".a", ".b"}` set literal, sorted. */
function backendSet(name) {
  const literal = BACKEND.match(new RegExp(`^${name} = \\{([^}]*)\\}`, "m"));
  if (!literal) throw new Error(`${name} is not a set literal in gallery_loader.py`);
  return [...literal[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]).sort();
}

describe("media extensions match between the kit and the backend", () => {
  it.each([
    ["IMG_EXTS", IMG_EXTS],
    ["VIDEO_EXTS", VIDEO_EXTS],
    ["AUDIO_EXTS", AUDIO_EXTS],
  ])("%s", (name, kitSet) => {
    expect(backendSet(name)).toEqual([...kitSet].sort());
  });
});
