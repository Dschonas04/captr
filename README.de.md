# Captr

[English](README.md) · Deutsch

[![prüfen](https://github.com/Dschonas04/captr/actions/workflows/pruefen.yml/badge.svg)](https://github.com/Dschonas04/captr/actions/workflows/pruefen.yml)
[![Release](https://img.shields.io/github/v/release/Dschonas04/captr?label=Version)](https://github.com/Dschonas04/captr/releases/latest)
[![Go 1.27](https://img.shields.io/badge/Go-1.27-00ADD8)](https://go.dev)
[![Lizenz: Apache 2.0](https://img.shields.io/badge/Lizenz-Apache%202.0-blue.svg)](LICENSE)

<img src="docs/logo.svg" alt="" width="96" align="right">

Fotos sammeln, entwickeln und zusammensetzen, im Browser, auf dem eigenen
Server. Ähnlich wie Lightroom, nur ohne Abo und ohne Cloud.

![Captr in einer halben Minute: Fotos in der Bibliothek auswählen, eines entwickeln, Vorher und Nachher vergleichen und eine Vorgabe anwenden](docs/bilder/rundgang.gif)

*Eine halbe Minute: in der Bibliothek blättern, ein Foto öffnen, Weißabgleich,
Kontrast, Tiefen und Dynamik ziehen, Vorher/Nachher und die Vorgabe „Film“.*

| Bibliothek | Entwickeln | Vorgaben |
| --- | --- | --- |
| ![Bibliothek mit Raster, Sternen, Farbetiketten, Histogramm und Filmstreifen](docs/bilder/bibliothek.png) | ![Entwickeln mit Reglern für Weißabgleich, Ton und Präsenz und dem Protokoll](docs/bilder/entwickeln.png) | ![Ein Foto mit der Vorgabe Schwarzweiß hart](docs/bilder/vorgabe.png) |
| Sterne, Farbetiketten, Filter und Filmstreifen. | Jeder Regler wirkt sofort, das Original bleibt unberührt. | Vorgaben mit einem Klick, eigene dazu. |

- **Bibliothek**: RAW (CR2, CR3, NEF, ARW, DNG, RAF, ORF, RW2 und viele mehr),
  JPEG, PNG, TIFF, WebP und HEIC hineinziehen. Sterne, Markierungen,
  Farbetiketten, Filter, Aufnahmedaten.
- **Entwickeln**: zerstörungsfrei: Weißabgleich, Belichtung, Kontrast,
  Lichter, Tiefen, Weiß, Schwarz, Klarheit, Dunst, Dynamik, Sättigung,
  Gradationskurven (RGB und je Kanal), Farbton/Sättigung/Luminanz für acht
  Farbbereiche, Schärfen, Vignette, Körnung, Zuschneiden mit
  Seitenverhältnis, Drehen, Spiegeln. Histogramm, Vorher/Nachher, 1:1-Lupe,
  Rückgängig, Vorlagen, Einstellungen übertragen, Export als JPEG, PNG oder
  WebP in voller Auflösung.
- **Leinwand**: Fotos zu Collagen zusammensetzen, Hintergrund per Klick
  entfernen, Formen und Pinselstriche darüberlegen, als PNG oder JPEG
  exportieren. Die Leinwand stammt aus [ArtCraft](https://github.com/storytold/artcraft).

## Wie es funktioniert

Der Dienst (Go) nimmt die Dateien an, liest die Aufnahmedaten mit ExifTool,
entwickelt RAWs mit LibRaw und liefert die Bildpunkte an den Browser, erst
eine kleine Fassung (1024 px) zum sofortigen Arbeiten, dann die scharfe
(2560 px), für die Lupe die volle Auflösung. Beide Arbeitsgrößen entstehen
schon beim Import; übertragen wird mit 12 Bit je Kanal, mehr kommt in der
Halbfloat-Textur ohnehin nicht an. Dort läuft die ganze Entwicklung als WebGL2-Shader auf der
Grafikkarte: jeder Regler ist nur ein Parameter, das Bild reagiert ohne
Verzögerung. Gespeichert werden nur die Einstellungen; das Original bleibt
unberührt. Das Freistellen übernimmt [rembg](https://github.com/danielgatis/rembg)
im Nachbarcontainer: nichts verlässt das eigene Netz.

```
frontend/   React, TypeScript, Vite, Tailwind; Leinwand mit Konva
backend/    Go, SQLite; die gebaute Oberfläche ist eingebettet
```

## Starten

```sh
docker compose up -d --build
```

Captr läuft dann auf Port 8320. Die Daten liegen im Volume `captr-daten`.

| Variable | Bedeutung | Vorgabe |
|---|---|---|
| `CAPTR_KENNWORT` | Kennwort für den Zugang; leer heißt offen | leer |
| `CAPTR_REMBG` | Adresse des rembg-Dienstes; leer schaltet Freistellen ab | `http://rembg:7000` |
| `CAPTR_REMBG_MODELL` | rembg-Modell | `isnet-general-use` |
| `CAPTR_DATEN` | Datenordner | `/daten` |

Der Browser braucht WebGL2 mit `EXT_color_buffer_float` - das können alle
aktuellen Desktop-Browser.

## Anmeldung per SSO

Über das Zahnrad oben rechts lässt sich ein OpenID-Connect-Anbieter wie
Keycloak eintragen: Aussteller-URL, Client-ID, Client-Geheimnis und auf Wunsch
die erlaubten Konten. Beim Anbieter wird `https://<captr>/sso/zurueck` als
Weiterleitung eingetragen. Ist SSO an, kommt nur noch herein, wer sich dort
anmeldet; Skripte mit `X-Captr` gehen weiter. Die Einstellung liegt in
`sso.json` im Datenordner, `CAPTR_SSO_AUS=1` schaltet SSO im Notfall ab.

## Entwickeln

```sh
cd backend && go run .                # Dienst auf :8080 (braucht dcraw_emu und exiftool)
cd frontend && npm ci && npx vite     # Oberfläche mit Proxy auf :8080
```

Tests: `go test ./...` in `backend/`, `npx tsc --noEmit` in `frontend/`.

## Tasten

| Bibliothek | | Entwickeln | |
|---|---|---|---|
| 0-5 | Sterne | \ | Vorher/Nachher |
| P / X / U | auswählen / ablehnen / aufheben | R | Zuschneiden |
| 6-9 | Farbetikett | Z, Leertaste | 1:1-Lupe |
| Enter, D | Entwickeln | ← / → | voriges / nächstes Foto |
| Entf | Löschen | Strg+Z | Rückgängig |
| Strg+A | alle wählen | Strg+Umschalt+C / V | Einstellungen kopieren / einfügen |
| G / E | Raster / Lupe | I | Info im Bild ein/aus |
| Tab | Seitenleisten ein/aus | Tab | Seitenleisten ein/aus |
| F6 | Filmstreifen ein/aus | F6 | Filmstreifen ein/aus |
| Doppelklick | Entwickeln | Strg/Umschalt+Klick im Filmstreifen | Fotos dazuwählen |
| Rechtsklick | Menü für die Auswahl | Rechtsklick | Menü für die Auswahl |

Die Oberfläche folgt dem Aufbau klassischer Fotoverwaltungen: links Navigator,
Katalog und Sammlungen nach Datum und Kamera bzw. Vorgaben und Protokoll,
rechts Histogramm, Metadaten und die Regler, unten Werkzeugleiste und
Filmstreifen mit allen Fotos.

Mehrere Fotos auf einmal: Strg- oder Umschalt-Klick wählt aus, dann wirken
Rechtsklick (Bewertung, Markierung, Farbe, Automatisch, Einstellungen
einfügen, Vorgabe, Zurücksetzen, Löschen) und die Schnellentwicklung der
Bibliothek auf alle. In Entwickeln überträgt „Synchronisieren“ die
Einstellungen des offenen Fotos auf die übrigen gewählten. Die Vorschaubilder
dieser Fotos rechnet der Browser dabei im Hintergrund neu.

## Fertige Images

Zu jedem Release liegen Images für amd64 und arm64 auf GitHub Packages und
auf Docker Hub (`docker.io/dschohnas/…`, gleiche Namen und Tags):

- `ghcr.io/dschonas04/captr`

Tags: `latest`, die Version (`1.2.3`) sowie `1.2` und `1`. In `docker-compose.yml` genügt `image: ghcr.io/dschonas04/captr:1` statt `build: .`.

## Lizenz

Apache 2.0, siehe [LICENSE](LICENSE). Die Leinwand-Dateien aus ArtCraft und
die übrigen Fremdbestandteile sind in [NOTICE](NOTICE) aufgeführt.
