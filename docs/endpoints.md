# Endpoints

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

## The read reach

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

## The write perimeter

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
