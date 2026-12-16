# Captr

English · [Deutsch](README.de.md)

[![prüfen](https://github.com/Dschonas04/captr/actions/workflows/pruefen.yml/badge.svg)](https://github.com/Dschonas04/captr/actions/workflows/pruefen.yml)
[![Release](https://img.shields.io/github/v/release/Dschonas04/captr?label=release)](https://github.com/Dschonas04/captr/releases/latest)
[![Go 1.27](https://img.shields.io/badge/Go-1.27-00ADD8)](https://go.dev)
[![License: Apache 2.0](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE)

<img src="docs/logo.svg" alt="" width="96" align="right">

Collect, develop and compose photos in the browser, on your own server. Similar to Lightroom,
without a subscription and without a cloud.

![Captr in half a minute: picking photos in the library, developing one, comparing before and after and applying a preset](docs/bilder/rundgang.gif)

*Half a minute: browse the library, open a photo, drag white balance, contrast, shadows and
vibrance, before/after and the preset "Film".*

| Library | Develop | Presets |
| --- | --- | --- |
| ![Library with grid, stars, colour labels, histogram and filmstrip](docs/bilder/bibliothek.png) | ![Develop with sliders for white balance, tone and presence and the history](docs/bilder/entwickeln.png) | ![A photo with the preset hard black and white](docs/bilder/vorgabe.png) |
| Stars, colour labels, filters and filmstrip. | Every slider applies instantly, the original stays untouched. | Presets with one click, plus your own. |

- **Library**: drop in RAW (CR2, CR3, NEF, ARW, DNG, RAF, ORF, RW2 and many more), JPEG, PNG,
  TIFF, WebP and HEIC. Stars, flags, colour labels, filters, capture data.
- **Develop**, non-destructive: white balance, exposure, contrast, highlights, shadows, whites,
  blacks, clarity, dehaze, vibrance, saturation, tone curves (RGB and per channel),
  hue/saturation/luminance for eight colour ranges, sharpening, vignette, grain, crop with
  aspect ratio, rotate, flip. Histogram, before/after, 1:1 loupe, undo, presets, copy settings,
  export as JPEG, PNG or WebP at full resolution.
- **Canvas**: combine photos into collages, remove backgrounds with one click, add shapes and
  brush strokes, export as PNG or JPEG. The canvas comes from
  [ArtCraft](https://github.com/storytold/artcraft).

The interface is in German.

## How it works

The service (Go) takes the files, reads the capture data with ExifTool, develops RAWs with
LibRaw and sends the pixels to the browser: first a small version (1024 px) to start working
right away, then the sharp one (2560 px), and full resolution for the loupe. Both working
sizes are created on import; they are transferred with 12 bits per channel, more would not
survive the half-float texture anyway. There the whole development runs as a WebGL2 shader on
the GPU: every slider is just a parameter, the image reacts without delay. Only the settings
are stored; the original stays untouched. Background removal is done by
[rembg](https://github.com/danielgatis/rembg) in a neighbouring container: nothing leaves your
own network.

```
frontend/   React, TypeScript, Vite, Tailwind; canvas with Konva
backend/    Go, SQLite; the built interface is embedded
```

## Start

```sh
docker compose up -d --build
```

Captr then runs on port 8320. Data lives in the volume `captr-daten`.

| Variable | Meaning | Default |
|---|---|---|
| `CAPTR_KENNWORT` | Password for access; empty means open | empty |
| `CAPTR_REMBG` | Address of the rembg service; empty turns background removal off | `http://rembg:7000` |
| `CAPTR_REMBG_MODELL` | rembg model | `isnet-general-use` |
| `CAPTR_DATEN` | Data folder | `/daten` |

The browser needs WebGL2 with `EXT_color_buffer_float`, which all current desktop browsers
support.

## Single sign-on

Via the gear icon at the top right you can add an OpenID Connect provider such as Keycloak:
issuer URL, client ID, client secret and optionally the allowed accounts. At the provider,
register `https://<captr>/sso/zurueck` as redirect URI. With SSO on, only people who sign in
there get in; scripts using `X-Captr` keep working. The setting is stored in `sso.json` in the
data folder, `CAPTR_SSO_AUS=1` turns SSO off in an emergency.

## Development

```sh
cd backend && go run .                # service on :8080 (needs dcraw_emu and exiftool)
cd frontend && npm ci && npx vite     # interface with proxy to :8080
```

Tests: `go test ./...` in `backend/`, `npx tsc --noEmit` in `frontend/`.

## Keys

| Library | | Develop | |
|---|---|---|---|
| 0-5 | stars | \ | before/after |
| P / X / U | pick / reject / unflag | R | crop |
| 6-9 | colour label | Z, Space | 1:1 loupe |
| Enter, D | develop | ← / → | previous / next photo |
| Del | delete | Ctrl+Z | undo |
| Ctrl+A | select all | Ctrl+Shift+C / V | copy / paste settings |
| G / E | grid / loupe | I | info overlay on/off |
| Tab | side panels on/off | Tab | side panels on/off |
| F6 | filmstrip on/off | F6 | filmstrip on/off |
| Double-click | develop | Ctrl/Shift+click in filmstrip | add photos to selection |
| Right-click | menu for the selection | Right-click | menu for the selection |

The layout follows classic photo managers: on the left navigator, catalogue and collections by
date and camera, or presets and history; on the right histogram, metadata and sliders; at the
bottom toolbar and a filmstrip with all photos.

Several photos at once: Ctrl- or Shift-click to select, then right-click (rating, flag, colour,
auto, paste settings, preset, reset, delete) and the quick develop panel of the library apply
to all of them. In Develop, "Synchronisieren" copies the settings of the open photo to the
other selected ones. The browser re-renders their thumbnails in the background.

## Prebuilt images

Every release has images for amd64 and arm64 on GitHub Packages and Docker Hub
(`docker.io/dschohnas/…`, same names and tags):

- `ghcr.io/dschonas04/captr`

Tags: `latest`, the version (`1.2.3`) as well as `1.2` and `1`. In `docker-compose.yml`,
`image: ghcr.io/dschonas04/captr:1` can replace `build: .`.

## License

Apache 2.0, see [LICENSE](LICENSE). The canvas files from ArtCraft and the other third-party
parts are listed in [NOTICE](NOTICE).
