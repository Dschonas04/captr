import { lazy, Suspense, useEffect, useState } from "react";
import { api, sso, type SSOStatus, type Status } from "./api";
import { SSODialog } from "./sso";
import { Kontextmenue } from "./lr";
import { Settings } from "lucide-react";
import Bibliothek from "./bibliothek/Bibliothek";
import Entwickeln from "./entwickeln/Entwickeln";
import { Feld, Hinweis, Knopf, Laedt, Meldungen, Rueckfragen, SymbolKnopf, cx, eingabe } from "./ui";

// Konva und die Leinwand erst laden, wenn jemand sie oeffnet
const Leinwaende = lazy(() => import("./leinwand/Leinwaende"));
const LeinwandEditor = lazy(() => import("./leinwand/Leinwand"));

function useWeg() {
  const [weg, setWeg] = useState(() => location.hash.slice(1) || "/");
  useEffect(() => {
    const h = () => setWeg(location.hash.slice(1) || "/");
    window.addEventListener("hashchange", h);
    return () => window.removeEventListener("hashchange", h);
  }, []);
  return weg;
}

function Anmeldung({ onFertig }: { onFertig: () => void }) {
  const [kennwort, setKennwort] = useState("");
  const [fehler, setFehler] = useState("");
  return (
    <div className="flex h-full items-center justify-center p-6">
      <form
        className="w-full max-w-sm space-y-4 rounded-lg border border-linie bg-feld p-6"
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            await api.anmelden(kennwort);
            onFertig();
          } catch {
            setFehler("Kennwort stimmt nicht");
          }
        }}
      >
        <Logo />
        <Feld name="Kennwort">
          <input className={eingabe} type="password" autoFocus value={kennwort} onChange={(e) => setKennwort(e.target.value)} />
        </Feld>
        {fehler && <Hinweis schlecht>{fehler}</Hinweis>}
        <Knopf art="licht" className="w-full">
          Anmelden
        </Knopf>
      </form>
    </div>
  );
}

function Logo() {
  return (
    <a href="#/" className="flex items-center gap-2" aria-label="Captr">
      <img src="/favicon.svg" width="22" height="22" alt="" />
      <span className="text-l font-semibold">Captr</span>
    </a>
  );
}

export default function App() {
  const weg = useWeg();
  const [status, setStatus] = useState<Status | null>(null);
  const [ssoStatus, setSsoStatus] = useState<SSOStatus | null>(null);
  const [einstellungen, setEinstellungen] = useState(false);

  const pruefe = () => api.status().then(setStatus, () => setStatus({ kennwort: false, angemeldet: true, freistellen: false }));
  useEffect(() => {
    void pruefe();
    sso.status().then(setSsoStatus, () => {});
    const h = () => setStatus((s) => (s ? { ...s, angemeldet: false } : s));
    window.addEventListener("captr:anmelden", h);
    return () => window.removeEventListener("captr:anmelden", h);
  }, []);

  if (!status)
    return (
      <div className="flex h-full items-center justify-center">
        <Laedt />
      </div>
    );
  if (!status.angemeldet) return <Anmeldung onFertig={pruefe} />;

  const teile = weg.split("/").filter(Boolean);
  const bereich = teile[0] ?? "";
  const reiter = [
    { name: "Bibliothek", href: "#/", an: bereich === "" },
    { name: "Entwickeln", href: teile[0] === "entwickeln" ? location.hash : "#/entwickeln", an: bereich === "entwickeln" },
    { name: "Leinwand", href: "#/leinwand", an: bereich === "leinwand" },
  ];

  let seite;
  if (bereich === "entwickeln" && teile[1]) seite = <Entwickeln key="e" id={teile[1]} />;
  else if (bereich === "entwickeln") seite = <OhneBild />;
  else if (bereich === "leinwand" && teile[1]) seite = <LeinwandEditor key={teile[1]} id={teile[1]} />;
  else if (bereich === "leinwand") seite = <Leinwaende />;
  else seite = <Bibliothek />;

  return (
    <div className="flex h-full flex-col">
      <header className="flex h-12 shrink-0 items-stretch gap-3 border-b border-linie bg-leiste px-3 sm:gap-6 sm:px-4">
        <div className="flex items-center max-sm:[&_span]:hidden">
          <Logo />
        </div>
        <nav className="flex items-stretch" aria-label="Module">
          {reiter.map((r) => (
            <a
              key={r.name}
              href={r.href}
              aria-current={r.an ? "page" : undefined}
              className={cx(
                "flex items-center border-y-2 border-transparent px-2 text-b font-medium transition-colors sm:px-3",
                r.an ? "border-b-licht text-text" : "text-text-2 hover:text-text",
              )}
            >
              {r.name}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex min-w-0 items-center gap-3">
          {ssoStatus?.nutzer && (
            <span className="truncate text-m text-text-2 max-sm:hidden">
              {ssoStatus.nutzer.name || ssoStatus.nutzer.nutzer} ·{" "}
              <a className="hover:text-text hover:underline" href="/sso/abmelden">
                Abmelden
              </a>
            </span>
          )}
          <SymbolKnopf onClick={() => setEinstellungen(true)} aria-label="Einstellungen" title="Einstellungen">
            <Settings size={16} />
          </SymbolKnopf>
        </div>
      </header>
      {einstellungen && <SSODialog status={ssoStatus} onSchliessen={() => setEinstellungen(false)} />}
      <main className="min-h-0 flex-1">
        <Suspense
          fallback={
            <div className="p-6">
              <Laedt />
            </div>
          }
        >
          {seite}
        </Suspense>
      </main>
      <Meldungen />
      <Rueckfragen />
      <Kontextmenue />
    </div>
  );
}

function OhneBild() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center text-b text-text-2">
      <div>
        <h1 className="mb-1 text-l font-semibold text-text">Kein Foto gewählt</h1>
        <p>Wähle in der Bibliothek ein Foto zum Entwickeln.</p>
      </div>
      <a href="#/">
        <Knopf art="rahmen">Zur Bibliothek</Knopf>
      </a>
    </div>
  );
}
