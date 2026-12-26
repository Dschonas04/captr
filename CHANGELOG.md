# Änderungen

## Unveröffentlicht

- Sicherheit: Anmeldung und Konten ändern nur noch Verwalter und wer das Kennwort der App kennt. Vorher reichte jede SSO-Anmeldung.
- Akzent Weiß statt Blau, App-Zeichen schwarzweiß, Anmeldeseite in den Tönen von Nexora.
- SSO: eigene Keks-Namen je App. Apps auf demselben Host überschrieben sich Sitzung und Rückweg, die Anmeldung endete mit „Die Anmeldung ist abgelaufen“. Einmal neu anmelden nötig.
- Sicherheit: Wird SSO abgeschaltet, gilt keine bestehende SSO-Sitzung mehr.
- Aussehen nach dem Designsystem des Baukastens (0.14.0), weiter dunkel: Reiter statt Strichen im Kopf, Seitenleisten links und rechts gleich aufgebaut, einheitliche Schriftgrößen und Ecken. Farbmarken, Status und Meldungen sind kleine Quadrate oder Striche neben neutralem Text.
- Telefon: Die Seitenleisten sind anfangs zu und legen sich beim Öffnen über das Bild. Vorher blieb für das Foto kein Platz.
- Behoben: „Alles zeigen“ bei leerem Suchergebnis setzte die alte Suche nach kurzer Zeit wieder ein.
- Baukasten 0.14.0 mit der dortigen Fassung der Anmeldung.

## 1.1.0: 2026-11-29

- Aussehen wie Nexora im dunklen Grundton: neutrale Grautöne, Blau als Akzent statt Bernstein, Systemschrift statt Instrument Sans, App-Zeichen in der Leiste.

## 1.0.0: 2026-11-16

Erste Version mit fertigen Container-Images auf GitHub Packages (amd64, arm64).

- Go 1.27.4
