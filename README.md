# Modern Fashion & Fabrics — Scroll Sequence

Interactive scroll-driven showcase for the **Olive Oversized Tee** (320 GSM organic cotton) built with HTML, CSS, Tailwind CSS, and vanilla JavaScript.

## Features
- **168-frame scroll animation** (`frames/ezgif-frame-001.jpg` – `ezgif-frame-168.jpg`) with anchor-first progressive preloading and smooth lerp scrubbing
- **Persistent editorial header** (`Instrument Serif` + `Outfit`) with a subheadline that fades out cleanly at `30%` scroll
- **Transparent navigation bar** with smooth section scrolling, active link indicator, and responsive mobile dropdown
- **Transparent search bar** under the headline that hides during the shirt animation and reappears once settled, with live section jump suggestions
- **Editorial product sections**: Material Study (`#craft`), Lookbook (`#lookbook`), Fit & Sizing with `IN` / `CM` tabs (`#sizing`), Wearer Notes (`#reviews`), Details & Care accordion (`#care`), and Batch 05 dispatch footer

## Run Locally
```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\server.ps1 -Port 8080
```
Then open `http://localhost:8080/`.
