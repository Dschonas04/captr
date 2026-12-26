// Einstellungen: Anmeldung per SSO (OpenID Connect, z. B. Keycloak).

import { useEffect, useState } from "react";
import { sso, type SSOStand, type SSOStatus } from "./api";
import { Dialog, Feld, Hinweis, Knopf, Laedt, eingabe, frage } from "./ui";

export function SSODialog({ status, onSchliessen }: { status: SSOStatus | null; onSchliessen: () => void }) {
  const [stand, setStand] = useState<SSOStand | null>(null);
  const [k, setK] = useState({ aktiv: false, aussteller: "", clientId: "", adresse: "", erlaubt: "" });
  const [geheimnis, setGeheimnis] = useState("");
  const [meldung, setMeldung] = useState<{ text: string; schlecht?: boolean } | null>(null);

  useEffect(() => {
    sso.lesen().then(
      (s) => {
        setStand(s);
        setK(s.einstellung);
      },
      (f: Error) => setMeldung({ text: f.message, schlecht: true }),
    );
  }, []);

  const speichern = () => {
    if (k.aktiv && !stand?.einstellung.aktiv) {
      frage({
        title: "Anmeldung einschalten?",
        message: "Danach kommt nur noch herein, wer sich beim Anbieter anmeldet.",
        primaryActionText: "Einschalten",
        harmlos: true,
        onPrimaryAction: () => void sichern(),
      });
      return;
    }
    void sichern();
  };

  const sichern = async () => {
    setMeldung({ text: "Speichere …" });
    try {
      const s = await sso.speichern({ ...k, geheimnis });
      setStand(s);
      setGeheimnis("");
      if (k.aktiv && !status?.angemeldet) {
        location.href = "/sso/anmelden?ziel=" + encodeURIComponent("/" + location.hash);
        return;
      }
      setMeldung({ text: "Gespeichert." });
    } catch (f) {
      setMeldung({ text: (f as Error).message, schlecht: true });
    }
  };

  const testen = async () => {
    setMeldung({ text: "Prüfe …" });
    try {
      const t = await sso.testen(k.aussteller);
      setMeldung({ text: t.meldung, schlecht: !t.ok });
    } catch (f) {
      setMeldung({ text: (f as Error).message, schlecht: true });
    }
  };

  const feld = (name: keyof typeof k) => ({
    className: eingabe,
    value: k[name] as string,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setK({ ...k, [name]: e.target.value }),
  });

  return (
    <Dialog titel="Einstellungen" onSchliessen={onSchliessen} breite="max-w-lg">
      {!stand ? (
        meldung ? <Hinweis schlecht={meldung.schlecht}>{meldung.text}</Hinweis> : <Laedt />
      ) : (
        <div className="space-y-3">
          <h3 className="text-b font-semibold">Anmeldung (SSO)</h3>
          {stand.notaus && <Hinweis>Per CAPTR_SSO_AUS=1 abgeschaltet.</Hinweis>}
          <label className="schalter text-b">
            <input type="checkbox" role="switch" checked={k.aktiv} onChange={(e) => setK({ ...k, aktiv: e.target.checked })} />
            Nur mit Anmeldung nutzbar
          </label>
          <Feld name="Aussteller (Issuer-URL)">
            <input {...feld("aussteller")} placeholder="https://vm-debian-docker:8180/realms/homelab" />
          </Feld>
          <div className="grid gap-3 sm:grid-cols-2">
            <Feld name="Client-ID">
              <input {...feld("clientId")} placeholder="captr" />
            </Feld>
            <Feld name="Client-Geheimnis" hilfe={stand.geheimnisDa ? "Gespeichert, leer lassen zum Behalten." : "Leer bei öffentlichem Client."}>
              <input className={eingabe} type="password" autoComplete="new-password" value={geheimnis} onChange={(e) => setGeheimnis(e.target.value)} />
            </Feld>
          </div>
          <Feld name="Erlaubte Konten" hilfe="E-Mail oder Nutzername, mit Komma getrennt. Leer lässt alle zu.">
            <input {...feld("erlaubt")} />
          </Feld>
          <Feld name="Adresse von Captr" hilfe="Leer gilt die Adresse aus dem Browser.">
            <input {...feld("adresse")} />
          </Feld>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-s">
            <dt className="text-text-2">Weiterleitung beim Anbieter</dt>
            <dd className="break-all font-mono">{stand.rueckweg}</dd>
            <dt className="text-text-2">Nach dem Abmelden</dt>
            <dd className="break-all font-mono">{stand.abmeldeweg}</dd>
          </dl>
          {meldung && <Hinweis schlecht={meldung.schlecht}>{meldung.text}</Hinweis>}
          <div className="flex gap-2 pt-1">
            <Knopf art="licht" onClick={speichern}>
              Speichern
            </Knopf>
            <Knopf art="rahmen" onClick={testen}>
              Verbindung testen
            </Knopf>
          </div>
          <div className="mt-5 space-y-2 border-t border-linie pt-4">
            <h3 className="text-b font-semibold">Konten mit Passwort</h3>
            <p className="text-m text-text-2">
              Anmelden mit Benutzername und Passwort, auf derselben Anmeldeseite wie SSO.{" "}
              {status?.konten ? "Konten sind eingerichtet." : "Noch kein Konto; das erste schaltet die Anmeldung ein."}{" "}
              <a className="text-text underline" href="/sso/konten">
                Konten verwalten
              </a>
            </p>
            {status?.nutzer && (
              <p className="text-m text-text-2">
                Angemeldet als {status.nutzer.name || status.nutzer.nutzer} ·{" "}
                <a className="text-text underline" href="/sso/abmelden">
                  Abmelden
                </a>
              </p>
            )}
          </div>
        </div>
      )}
    </Dialog>
  );
}
