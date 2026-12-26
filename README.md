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
inside ComfyUI's directories (see [The read reach](docs/endpoints.md#the-read-reach)).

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

## Documentation

| Page | Covers |
|---|---|
| [Video, audio, folder and VHS path loaders](docs/loaders.md) | Which nodes and widgets the picker covers, and the file types each one lists |
| [Pins](docs/pins.md) | Pinned folders and files, shared between devices and with comfyui-image-browser |
| [Safe View](docs/safe-view.md) | Blurring sensitive thumbnails, marking files, matching prompts, and the limits |
| [Endpoints](docs/endpoints.md) | HTTP routes, and which paths they may read and write |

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
