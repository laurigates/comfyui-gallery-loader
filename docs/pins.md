# Pins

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
