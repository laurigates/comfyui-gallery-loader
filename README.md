# comfyui-gallery-loader

Touch-friendly gallery picker for ComfyUI image, video and path widgets.

Four complementary entry points share one card-grid picker:

1. **`Load Image (Gallery)` node** — drop-in `LoadImage` replacement
   with the picker rendered inline on the node body. Cards scroll
   independently of the LiteGraph canvas, so it works on mobile and
   tablet.
2. **Modal picker over stock `LoadImage`** — clicking the `image`
   widget on any `LoadImage` / `LoadImageMask` / `LoadImageOutput`
   opens a card-grid modal with **Input / Output / Temp** tabs.
3. **Modal picker over the video, audio and folder loaders** — core
   `LoadVideo` and `LoadAudio`, plus VHS's `VHS_LoadVideo`,
   `VHS_LoadVideoFFmpeg`, `VHS_LoadAudioUpload` and `VHS_LoadImages`.
   Same three tabs, video posters on the cards, and a folder picker for
   the directory loader.
4. **Filesystem browser for VHS path-loader nodes** — `📁 Browse`
   button on `VHS_LoadImagePath`, `VHS_LoadImagesPath`,
   `VHS_LoadVideoPath`, `VHS_LoadVideoFFmpegPath` and `VHS_LoadAudio`
   opens the modal rooted at the ComfyUI install directory. Video files
   preview as `<video>` thumbnails; directory loaders get a footer "Use
   this folder" commit button.

## Why

ComfyUI's native image dropdown is alphabetical, single-column, and
unsearchable. The card grid is the same UX as the output panel:
mtime-sorted by default, fuzzy-searchable, with image thumbnails or
video posters. On mobile/tablet the grid is the only viable picker —
the native LiteGraph dropdown is unusable on touch.

## Install

ComfyUI Manager → "Install Custom Nodes" → search for **Gallery
Loader**. Or clone manually:

```sh
cd ComfyUI/custom_nodes
git clone https://github.com/laurigates/comfyui-gallery-loader
# restart ComfyUI; no Python deps beyond what ComfyUI core ships
```

## `Load Image (Gallery)` node

![inline gallery grid on the GalleryLoadImage node](docs/gallery.png)

| Output  | Type   | Notes                                          |
|---------|--------|------------------------------------------------|
| `image` | IMAGE  | Same loading semantics as the core `LoadImage`. |
| `mask`  | MASK   | Alpha channel inverted, matching core.          |
| `path`  | STRING | Resolved on-disk path — handy for SaveImage filename reuse / metadata. |

The widget stores either an annotated path (`subdir/foo.png [output]`)
or a bare absolute path. Annotated forms resolve via
`folder_paths.get_annotated_filepath`. Either way the resolved file must lie
inside ComfyUI's directories (see [The read reach](#the-read-reach)).

## Modal over stock LoadImage

![modal picker over LoadImage with Input/Output/Temp tabs](docs/picker.png)

Click the `image` combo widget — instead of the native dropdown, the
modal opens with three source tabs:

| Tab    | Reads from               | Commits value as     |
|--------|--------------------------|----------------------|
| Input  | `ComfyUI/input/`         | `subdir/foo.png`     |
| Output | `ComfyUI/output/`        | `subdir/foo.png [output]` |
| Temp   | `ComfyUI/temp/`          | `subdir/foo.png [temp]`   |

The annotated values are resolved transparently by core `LoadImage`
via `folder_paths.get_annotated_filepath`. Existing workflows that
target `input/` keep using the bare-relative form — no value churn.

A `📁 Browse gallery` button is also added below the widget so the
picker is reachable even on frontends that hijack the combo's click
through the Vue Asset Browser overlay.

## Video, audio and folder loaders

The same modal, the same three tabs, over the upload-flavour video,
audio and directory combos:

| Node                   | Widget      | Mode      | Lists                                  |
|------------------------|-------------|-----------|----------------------------------------|
| `LoadVideo` (core)     | `file`      | File      | `.mp4 .webm .mov .mkv .avi .m4v .mpg .mpeg` |
| `LoadAudio` (core)     | `audio`     | File      | audio formats **and** video containers  |
| `VHS_LoadVideo`        | `video`     | File      | `.webm .mp4 .mkv .gif .mov`            |
| `VHS_LoadVideoFFmpeg`  | `video`     | File      | `.webm .mp4 .mkv .gif .mov`            |
| `VHS_LoadAudioUpload`  | `audio`     | File      | `.mp3 .mp4 .wav .ogg`                  |
| `VHS_LoadImages`       | `directory` | Directory | (folder picker)                        |

Every one of these resolves its value through
`folder_paths.get_annotated_filepath`, so the `[output]` / `[temp]`
forms load exactly like the bare input names their native dropdowns
offer — which is what lets you pick a render straight out of `output/`
without copying it into `input/` first.

The VHS video and audio sets mirror VHS's own `video_extensions` /
`audio_extensions` lists, so the grid shows precisely what each node's
native dropdown would. `.gif` is in the video list and renders as a
still thumbnail rather than a `<video>`; `.mp4` is in the *audio* list
because `VHS_LoadAudioUpload` reads the audio track out of a video
container, and it still renders as a video card.

Core `LoadAudio` is offered audio formats **and** video containers,
because it builds its own combo with
`folder_paths.filter_files_content_types(files, ["audio", "video"])` —
an audio-only grid would hide files its native dropdown lists.

Audio cards carry a 🎵 glyph and a **▶** button in the thumbnail's
corner. Tapping ▶ previews the file without selecting it or closing the
picker; tapping it again (■) stops. One take plays at a time — starting
another stops the first — and closing the picker stops playback. Tapping
anywhere else on the card selects it as usual. The take's length shows under
its name; a file your browser cannot decode shows none.

`VHS_LoadImages` opens **inside** its currently selected folder: file
cards are inert, clicking a folder descends, and the footer
**"Use this folder"** button commits. At a root the committed value is
`.` (which resolves to the root itself) rather than an empty string.

Video cards use a `<video preload="metadata">` poster, loaded lazily as
the card scrolls into view — the same treatment the VHS path loaders
already got. There is no `ⓘ` metadata button on a video card; the
metadata endpoint reads image formats only.

## Pins

Two kinds of pin, one list:

- **`📌` in the toolbar** pins the folder you're in. Pinned folders render as
  chips on their own toolbar row — tap to jump there, `✕` to unpin.
- **`📌` on an image card** pins that single file. The **`📌 pinned`** tab then
  shows every pinned file, from every root, in one grid — each labelled with its
  full address (`output/2026-08-04/`). Tapping the label navigates there;
  **tapping the card commits the value immediately**, so a favourite image is one
  tap from any `LoadImage` node with no navigation at all.

The list lives on the **server**, in `<user_dir>/comfy-pins.json` — not in the
browser. That is what makes it work across devices (your phone and your desktop
are two browsers against one ComfyUI, which `localStorage` structurally cannot
span) and across packs: [comfyui-image-browser](https://github.com/laurigates/comfyui-image-browser)
reads and writes the same file, so a pin made in either shows up in the other.
An older browser-side pin list is migrated into it once, automatically.

Because the store is a file on the ComfyUI host, pins are **per-install, not
per-user** — a second person using that same ComfyUI shares the list.

A pin whose file has been deleted or moved is not silently dropped ("the file
moved" and "you never pinned it" are different facts): it renders dimmed,
refuses to commit, and can be cleared individually with `📌` or in bulk with
**Prune missing**.

The pinned tab is offered on file pickers only — a directory picker commits a
folder, so a pinned-media view has nothing to offer there — and pins address the
three sandboxed roots only, never a VHS absolute path.

## Safe View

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

### Marking a file sensitive (`🙈`)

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

### Matching the generation prompt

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

### What it does not cover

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

## VHS path-loader integration

VHS path widgets are detected via `widget.options.vhs_path_extensions`.
A `📁 Browse files` / `📁 Browse folder` button opens the modal in
path-mode, rooted at `folder_paths.base_path` (or inside the widget's
current value if set). Selected files commit as a raw absolute path —
the format VHS already accepts.

| Node                          | Mode      | Extensions      |
|-------------------------------|-----------|-----------------|
| `VHS_LoadImagePath`           | File      | Image formats   |
| `VHS_LoadImagesPath`          | Directory | (folder picker) |
| `VHS_LoadVideoPath`           | File      | Video formats   |
| `VHS_LoadVideoFFmpegPath`     | File      | Video formats   |
| `VHS_LoadAudio`               | File      | Audio formats   |

Directory mode: file cards render but are inert; clicking a folder
descends, clicking the footer **"Use this folder"** button commits
the current absolute path.

## Endpoints

| Route                         | Purpose                                                                 |
|-------------------------------|-------------------------------------------------------------------------|
| `GET /gallery_loader/list`    | Directory listing. Params: `type=input\|output\|temp\|path`, `subfolder`, `path`, `extensions` (CSV), plus `safe_kw` (CSV keywords) + `safe_hide=1` for Safe View's server-side hide. Both Safe View params are required together; either alone filters nothing. `safe_prompt=1` (also with `safe_kw`) turns on the prompt tier: each file with a metadata reader carries `prompt_match` — `true`, `false`, or `"unscanned"` — and the response carries `safe_unscanned`, the count of the last. A file outside the tier has no `prompt_match` key at all. With `safe_hide=1` as well, prompt matches and unscanned files are dropped above the cap like any other match. Name/path hiding is applied **above** the newest-N cap, and the `dc:subject` keyword tier (which needs the XMP read) tops the page back up as it probes, so a mostly-sensitive folder still returns a full page of the rest. Every row carries `tags` — the file's `dc:subject` keywords, read in the same pass as the rating. Image dims (width/height) are populated for image entries only. |
| `GET /gallery_loader/base`    | Returns `base_path`, `input_dir`, `output_dir`, `temp_dir`, `user_dir`. Used by the modal to default VHS path-mode to the ComfyUI install root. |
| `GET /gallery_loader/thumb`   | Webp 512px thumbnail for an image in a sandboxed root or at an absolute path inside the read reach. Managed-type listings use core `/api/view` directly. |
| `GET /gallery_loader/file`    | Streams a whitelisted-extension file (images + common video formats) at an absolute path inside the read reach. Used for video posters in path-mode where core `/api/view` doesn't apply. |
| `POST /gallery_loader/tag`    | Add or remove ONE `dc:subject` keyword: `{type, subfolder, name, tag, present}`. A delta — the file's other keywords, its rating and every foreign XMP property survive. Answers `{ok, tags, backend}` where `tags` is read back off the file **after** the write, not echoed from the request. |
| `POST /gallery_loader/safeview_warm` | Scan and cache the prompt text of freshly rendered files: `{items: [{type, subfolder, name}, ...]}`, at most 64, sandboxed roots only. A non-participating or invalid item is skipped, not refused. Answers `{ok, scanned}`. Driven by the frontend's `executed` listener. |
| `GET /gallery_loader/pins`    | The pin list, every entry resolved: `{ok, max, pins}`, each pin carrying `exists` plus (for a live file pin) the same per-file keys `/list` emits. An unresolvable pin is returned with `exists: false`, never dropped. |
| `POST /gallery_loader/pins`   | One **delta** — `{op: "add"\|"remove"\|"prune", item?}` — never a whole-list PUT (two open browsers would each send their own list and the second write would discard the first's pin). Answers with the same whole list as the GET. `add` on an existing pin is a successful no-op. |

### The read reach

`/list`, `/thumb`, `/file` and `/metadata` accept `type=path` and serve
an absolute path behind an extension whitelist, because the VHS path browser
has to preview files outside `input/output/temp` (in `models/`, for example).
That reach stops at **ComfyUI's own directories**: `base_path`, the
input/output/temp/user directories, and every folder registered in
`folder_paths`, including the entries of `extra_model_paths.yaml`. A path
anywhere else answers `403` before anything on disk is touched. The
`Load Image (Gallery)` node applies the same check to the path it is given.

ComfyUI has no authentication, so whatever these routes can read, anyone who
can reach the port can read too. That includes every device on the LAN when
ComfyUI listens on `0.0.0.0`. To make another folder browsable, list it in
`extra_model_paths.yaml` or symlink it inside the ComfyUI tree, then restart.
Both need access to the server's filesystem. A ComfyUI setting would not
work as the boundary, because core's `POST /settings/{id}` lets any caller
change one.

### The write perimeter

Reads reach further than writes, on purpose.

`/rating` and `/tag` do **not**. A metadata write is contained to
`input`, `output` and `temp`: the address must name one of those three
roots, the filename must be a single component with no separators, the
extension must be on the media whitelist, and the resolved target is
checked against the root both lexically and after `realpath`, so a
symlinked subfolder cannot carry the write outside. Anything else is
answered `400 {"error": "writes are only allowed in input/output/temp"}`.

Consequences you will see in the UI: the star row and the 🙈
mark-sensitive control are not offered in path mode, and a symlinked
subfolder under `output/` can be browsed and previewed but not rated or
tagged.

Every mutating POST (`/rating`, `/tag`, `/pins`) also requires
`Content-Type: application/json` and answers `415` otherwise. That is a
CSRF gate rather than a parsing preference: it makes a cross-origin POST
non-simple, so the browser must preflight it.


## Compatibility

- ComfyUI frontend `>= 1.40` (widget `onPointerDown` hook).
- Works alongside the legacy node combo and the modern Vue Asset
  Browser — the modal strips `image_upload` / `video_upload` from node
  specs before the widget is constructed, falling back to a plain
  canvas combo whose click we can intercept. `audio_upload` and
  `mesh_upload` combos are left alone; the picker can't serve them, so
  they keep their native control.

## License

MIT — see `LICENSE`.
