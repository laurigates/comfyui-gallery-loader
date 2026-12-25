# Video, audio, folder and VHS path loaders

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
