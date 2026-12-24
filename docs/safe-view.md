# Safe View

Matches a keyword list against file and folder names **and the file's own XMP
keywords**, and blurs the thumbnails that hit, blocks out their names, and —
optionally — drops them from the listing entirely. It exists for the ordinary
case of browsing your own renders on a phone with someone else in the room.

**This is discretion, not access control.** A CSS blur is one devtools override
away from gone, and the blurred bytes are still downloaded and still sit in the
browser cache. It defeats a shoulder, not an adversary. Nothing here is a
permission boundary: every endpoint still serves any file you address directly,
exactly as it did before.

The toolbar `👁` / `🙈` toggles it; the eye is also a row in the Touch Tools
chooser. Settings live under **Settings → Touch Tools → Safe View**:

| Setting | Default | What it does |
|---|---|---|
| Safe View | on | Master switch. With no keywords it filters nothing, so "on" is inert until you add one. |
| Keywords | `nsfw` | Comma- or space-separated. |
| Remove matches from the listing entirely | off | Drops matches server-side so they never reach the browser. |
| Block out names too | on | Replaces the name, its folder label and its tooltip with a solid block. |
| Also match the generation prompt and model | off | Matches the prompt and checkpoint name embedded in each render — see [below](#matching-the-generation-prompt). |

Keywords match **whole words**, never substrings. `nsfw` matches
`output/nsfw/pic.png` and `my_nsfw_pic.png`; it does **not** match
`nsfwish.png`, and `ass` does **not** match `assets/`. Matching is
case-insensitive and runs against the file name plus every folder above it,
including the root — so `temp` blurs everything under the temp tab. A blurred
card carries a `👁` that reveals just that card, until you change folder or
close the picker.

## Marking a file sensitive (`🙈`)

Names and folders are whatever you happened to call them. The third thing a
keyword is matched against is the file's own **`dc:subject` keywords** — the
standard "Keywords" field every photo manager reads and writes — so a marked
file stays marked through a rename, a move, or a copy to another machine.

Every file card carries a `🙈`. Tapping it writes your **first configured
keyword** into the file's XMP and the card blurs immediately; tapping it again
removes that keyword. The button says which word it will write, because that
word is what the file ends up carrying. (With an empty keyword list there is
nothing it could write that your own filter would match, so the button is not
shown at all.)

The write is the same read-modify-write the star rating uses: your other
keywords, your caption, the creator field and every other property already on
the file are preserved, and a file whose XMP cannot be parsed safely is never
overwritten — the keyword goes to a `.xmp` sidecar instead. Formats without
in-file XMP support (WebP, MP4, WebM) always use the sidecar.

**It is interoperable in both directions.** A file you tag `nsfw` in digiKam,
Lightroom, Bridge, XnView, ExifTool or Windows Explorer is matched here with no
extra step; a file you mark here shows up tagged in all of them (the keyword is
mirrored to `MicrosoftPhoto:LastKeywordXMP` too, which is what Windows reads).

Marking is still **discretion, not access control** — it changes what the grid
blurs and what `/list` returns, and nothing else. Anyone who addresses the file
directly gets the same bytes as before.

The keywords and every toggle are **shared with
[comfyui-image-browser](https://github.com/laurigates/comfyui-image-browser)** —
both packs register the same settings, so one keyword list covers both, and
because ComfyUI stores settings server-side it follows you across devices. If
both packs are installed you will see one benign `console.warn` about a
duplicate setting id at load; that is the sharing mechanism working, not a
fault.

## Matching the generation prompt

With **Also match the generation prompt and model** on, a fourth haystack joins
the name, the folders and the `dc:subject` keywords: the positive and negative
prompt and the model name ComfyUI embedded in the file. A render called
`ComfyUI_00042_.png` in an innocent folder is blurred because of what its
prompt says. Matching is the same whole-word rule as everywhere else.

Reading a prompt means opening the file, so the text is cached server-side in
`<user_dir>/comfy-safeview.sqlite`, keyed on path + modification time + size.
The cache holds the text, not the verdict, so changing your keywords costs no
re-scan; the prompt itself is never sent to the browser, only one yes/no per
file. The cache is **shared with comfyui-image-browser**, so a file either pack
has scanned is known to both.

A file that has not been scanned yet is **blurred** — the cautious reading of
an unknown — and the toolbar shows a `🔍 scanning N` pill while that is the
case (the inline node grid puts the count in its status line). Two things fill
the cache:

- the first listing that finds unscanned files starts a one-off background
  sweep of input/output/temp, which covers everything already on disk. In a
  folder the sweep does not walk (a VHS path outside those three, or behind a
  symlink) the files in that listing are scanned instead;
- every finished render is scanned the moment it lands, while a ComfyUI tab is
  open, so the newest card is not the one stuck blurred.

Files the metadata reader cannot open (`.avi`, audio, folder cards) are outside
this tier entirely: never blurred by it, never counted as waiting.

## What it does not cover

Worth reading before relying on it — these are known gaps, not bugs:

- **Folders are matched by name only.** A blandly-named folder full of
  sensitive files is not caught in folder view, because a folder card carries
  nothing else to match on — a folder has no XMP. Flat view (`≣`) lists the
  files themselves and does catch them, keywords included.
- **A keyword written by `🙈` is a keyword, not a flag.** Anything that reads
  the file's metadata can see it, and anything that strips metadata (some
  upload pipelines, some editors' "export") removes it. That is the price of
  it being interoperable at all.
- **Confirmations and toasts name files in plain text.** A rating failure or a
  pin error names the file it was about, unblurred.
- **The metadata panel (`ⓘ`) shows the full prompt**, whether or not the card
  is blurred.
- **A symlinked subfolder is scanned only when you open it.** The background
  sweep does not follow links, so files under
  `output/renders -> /mnt/nas/renders` start out "not scanned", and blurred,
  the first time that folder is listed.
- **The pinned view carries no prompt verdicts.** Pinned cards are matched on
  name, path and keywords only.
- **A node's own canvas preview is untouched.** A fresh render appears
  full-size on the graph, unfiltered — that is ComfyUI's own output preview and
  nothing in this pack can reach it.
- **Nothing is encrypted, moved, or access-controlled.** The files stay exactly
  where they are, readable by anything else on the machine.
