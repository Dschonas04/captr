// Bausteine im Stil einer klassischen Fotoverwaltung: Seitenleisten mit
// Klapp-Panels, Navigator, Filmstreifen, Histogramm aus einem Vorschaubild.

import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { create } from "zustand";
import { formatiereBelichtung, miniUrl, vorschauUrl, type Bild } from "./api";
import type { Histogramm } from "./entwickeln/gpu";
import { HistogrammAnzeige } from "./entwickeln/Kurve";
import { ChevronDown, ChevronLeft, ChevronRight, Check, Star, X } from "lucide-react";
import { cx, farbeCss } from "./ui";

// ---------- Ein- und ausblendbare Leisten ----------

// Auf dem Telefon liegen die Seitenleisten ueber dem Bild und sind anfangs zu.
const SCHMAL = matchMedia("(max-width: 767px)").matches;
const LEISTE = SCHMAL ? "captr-leiste-schmal-" : "captr-leiste-";

function gemerkt(k: string, standard: boolean) {
  try {
    const w = localStorage.getItem(LEISTE + k);
    return w === null ? standard : w === "1";
  } catch {
    return standard;
  }
}

type Leiste = "links" | "rechts" | "film";

export const useLeisten = create<{ links: boolean; rechts: boolean; film: boolean; umschalten: (k: Leiste | "seiten") => void }>((set, get) => ({
  links: gemerkt("links", !SCHMAL),
  rechts: gemerkt("rechts", !SCHMAL),
  film: gemerkt("film", true),
  umschalten: (k) => {
    const s = get();
    const neu: Partial<Record<Leiste, boolean>> = k === "seiten" ? { links: !(s.links || s.rechts), rechts: !(s.links || s.rechts) } : { [k]: !s[k] };
    if (SCHMAL && neu.links) neu.rechts = false;
    else if (SCHMAL && neu.rechts) neu.links = false;
    for (const [n, w] of Object.entries(neu)) {
      try {
        localStorage.setItem(LEISTE + n, w ? "1" : "0");
      } catch {
        /* egal */
      }
    }
    set(neu);
  },
}));

// Tab blendet die Seitenleisten aus, F6 den Filmstreifen - wie gewohnt.
export function useLeistenTasten() {
  const umschalten = useLeisten((s) => s.umschalten);
  useEffect(() => {
    const taste = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName) || document.querySelector("[role=dialog]")) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === "Tab") {
        e.preventDefault();
        umschalten("seiten");
      } else if (e.key === "F6") {
        e.preventDefault();
        umschalten("film");
      }
    };
    window.addEventListener("keydown", taste);
    return () => window.removeEventListener("keydown", taste);
  }, [umschalten]);
}

// Schmaler Rand mit Dreieck, wenn die Leiste zu ist; sonst die Leiste selbst.
export function Seitenleiste({ seite, breite = 260, children, fuss }: { seite: "links" | "rechts"; breite?: number; children: ReactNode; fuss?: ReactNode }) {
  const offen = useLeisten((s) => s[seite]);
  const umschalten = useLeisten((s) => s.umschalten);
  const rand = seite === "links" ? "border-r" : "border-l";
  if (!offen)
    return (
      <button
        className={cx("group flex w-3 shrink-0 items-center justify-center bg-flaeche max-md:w-6 text-text-3 hover:bg-feld hover:text-text-2", rand, "border-linie")}
        onClick={() => umschalten(seite)}
        title="Leiste einblenden (Tab)"
        aria-label={seite === "links" ? "Linke Leiste einblenden" : "Rechte Leiste einblenden"}
      >
        <Dreieck richtung={seite === "links" ? "rechts" : "links"} />
      </button>
    );
  return (
    <aside
      className={cx("relative flex max-w-full shrink-0 flex-col bg-flaeche max-md:absolute max-md:inset-y-0 max-md:z-30 max-md:shadow-2xl", rand, "border-linie", seite === "links" ? "max-md:left-0" : "max-md:right-0")}
      style={{ width: breite }}
    >
      <button className="flex h-10 shrink-0 items-center justify-between border-b border-linie px-3 text-m text-text-2 md:hidden" onClick={() => umschalten(seite)}>
        Leiste schließen <X size={16} />
      </button>
      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">{children}</div>
      {fuss && <div className="shrink-0 border-t border-linie p-2.5">{fuss}</div>}
      <button
        className={cx(
          "absolute top-1/2 z-10 flex h-10 w-2.5 -translate-y-1/2 items-center justify-center text-text-3 opacity-0 transition-opacity hover:text-text hover:opacity-100 max-md:hidden",
          seite === "links" ? "-right-[1px]" : "-left-[1px]",
        )}
        onClick={() => umschalten(seite)}
        title="Leiste ausblenden (Tab)"
        aria-label={seite === "links" ? "Linke Leiste ausblenden" : "Rechte Leiste ausblenden"}
      >
        <Dreieck richtung={seite === "links" ? "links" : "rechts"} />
      </button>
    </aside>
  );
}

export function Dreieck({ richtung, className }: { richtung: "links" | "rechts" | "unten"; className?: string }) {
  const Zeichen = { rechts: ChevronRight, links: ChevronLeft, unten: ChevronDown }[richtung];
  return <Zeichen size={14} className={cx("shrink-0", className)} aria-hidden />;
}

// ---------- Panel ----------

// Klappbares Panel: Titel links, Aktionen rechts, auf beiden Seiten gleich.
export function Panel({
  titel,
  offen: anfangOffen = true,
  rechts,
  children,
  ohneRand,
}: {
  titel: string;
  offen?: boolean;
  rechts?: ReactNode;
  children: ReactNode;
  ohneRand?: boolean;
}) {
  const schluessel = "captr-abschnitt-" + titel;
  const [offen, setOffen] = useState(() => {
    try {
      const w = localStorage.getItem(schluessel);
      return w === null ? anfangOffen : w === "1";
    } catch {
      return anfangOffen;
    }
  });
  const umschalten = () => {
    setOffen(!offen);
    try {
      localStorage.setItem(schluessel, offen ? "0" : "1");
    } catch {
      /* egal */
    }
  };
  return (
    <section className="border-b border-linie">
      <div className="flex h-9 items-center gap-2 px-3">
        <button className="flex h-full min-w-0 flex-1 items-center gap-1.5 text-left text-m font-semibold text-text" onClick={umschalten} aria-expanded={offen}>
          <Dreieck richtung={offen ? "unten" : "rechts"} className="text-text-3" />
          <span className="truncate">{titel}</span>
        </button>
        {rechts}
      </div>
      {offen && <div className={ohneRand ? "" : "px-3 pb-3 pt-1"}>{children}</div>}
    </section>
  );
}

// ---------- Navigator ----------

export function Navigator({ bild, rechts, children }: { bild: Bild | null | undefined; rechts?: ReactNode; children?: ReactNode }) {
  return (
    <Panel titel="Navigator" rechts={rechts} ohneRand>
      <div className="relative flex aspect-[3/2] items-center justify-center bg-buehne p-2">
        {bild ? (
          <img src={vorschauUrl(bild)} alt="" className="max-h-full max-w-full object-contain shadow-[0_2px_10px_rgba(0,0,0,0.6)]" draggable={false} />
        ) : (
          <span className="text-s text-text-3">Kein Foto gewählt</span>
        )}
        {children}
      </div>
    </Panel>
  );
}

// ---------- Aufnahmedaten ----------

export function exifTeile(b: Bild): string[] {
  return [
    b.iso ? `ISO ${b.iso}` : "",
    b.brennweite ? `${Math.round(b.brennweite)} mm` : "",
    b.blende ? `f/${String(b.blende).replace(".", ",")}` : "",
    formatiereBelichtung(b.belichtungszeit),
  ].filter(Boolean);
}

export function ExifZeile({ b }: { b: Bild | null | undefined }) {
  const t = b ? exifTeile(b) : [];
  return (
    <div className="zahl mt-1.5 flex justify-between px-0.5 text-xs text-text-3">
      {t.length ? t.map((x) => <span key={x}>{x}</span>) : <span>Keine Aufnahmedaten</span>}
    </div>
  );
}

// ---------- Histogramm aus einem Vorschaubild ----------

export function useBildHistogramm(bild: Bild | null | undefined): Histogramm | null {
  const [h, setH] = useState<Histogramm | null>(null);
  const url = bild ? miniUrl(bild) : "";
  useEffect(() => {
    if (!url) return setH(null);
    let weg = false;
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      if (weg) return;
      const f = Math.min(1, 320 / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * f));
      const hh = Math.max(1, Math.round(img.naturalHeight * f));
      const c = document.createElement("canvas");
      c.width = w;
      c.height = hh;
      const ctx = c.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, w, hh);
      const d = ctx.getImageData(0, 0, w, hh).data;
      const r = new Uint32Array(256),
        g = new Uint32Array(256),
        b = new Uint32Array(256),
        l = new Uint32Array(256);
      for (let i = 0; i < d.length; i += 4) {
        r[d[i]]++;
        g[d[i + 1]]++;
        b[d[i + 2]]++;
        l[Math.round(0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2])]++;
      }
      setH({ r, g, b, l, anzahl: w * hh });
    };
    img.src = url;
    return () => {
      weg = true;
    };
  }, [url]);
  return h;
}

export function HistogrammPanel({ h, bild, children }: { h: Histogramm | null; bild: Bild | null | undefined; children?: ReactNode }) {
  return (
    <Panel titel="Histogramm">
      <HistogrammAnzeige h={h} />
      <ExifZeile b={bild} />
      {children}
    </Panel>
  );
}

// ---------- Filmstreifen ----------

export function Filmstreifen({
  bilder,
  aktiv,
  auswahl = [],
  quelle,
  onKlick,
  onDoppel,
  onKontext,
}: {
  bilder: Bild[];
  aktiv?: string;
  auswahl?: string[];
  quelle: string;
  onKlick: (b: Bild, e: React.MouseEvent) => void;
  onDoppel?: (b: Bild) => void;
  onKontext?: (b: Bild, e: React.MouseEvent) => void;
}) {
  const offen = useLeisten((s) => s.film);
  const umschalten = useLeisten((s) => s.umschalten);
  const nummer = bilder.findIndex((b) => b.id === aktiv);
  const name = bilder[nummer]?.name;
  return (
    <div className="shrink-0 border-t border-linie bg-grund">
      <div className="flex h-6 items-center gap-3 border-b border-linie bg-leiste px-2 text-s text-text-3">
        <button className="flex items-center gap-1.5 hover:text-text-2" onClick={() => umschalten("film")} title="Filmstreifen ein-/ausblenden (F6)">
          <Dreieck richtung={offen ? "unten" : "rechts"} />
        </button>
        <span className="truncate">
          <span className="text-text-2">{quelle}</span>
          <span className="mx-1.5">·</span>
          <span className="zahl">{bilder.length} Fotos</span>
          {auswahl.length > 0 && (
            <>
              <span className="mx-1.5">·</span>
              <span className="zahl">{auswahl.length} ausgewählt</span>
            </>
          )}
          {name && (
            <>
              <span className="mx-1.5">/</span>
              <span className="text-text-2">{name}</span>
            </>
          )}
        </span>
      </div>
      {offen && (
        <div className="flex h-[86px] items-center gap-1 overflow-x-auto px-1.5">
          {bilder.map((b) => {
            const an = b.id === aktiv;
            const gew = auswahl.includes(b.id);
            const farbe = farbeCss(b.farbe);
            return (
              <button
                key={b.id}
                ref={(el) => {
                  if (el && an) el.scrollIntoView({ block: "nearest", inline: "nearest" });
                }}
                onClick={(e) => onKlick(b, e)}
                onDoubleClick={() => onDoppel?.(b)}
                onContextMenu={(e) => onKontext?.(b, e)}
                className={cx(
                  "relative flex h-[74px] w-[98px] shrink-0 items-center justify-center rounded transition-colors",
                  an ? "bg-gewaehlt" : gew ? "bg-auswahl" : "bg-feld hover:bg-hover",
                )}
                title={b.name}
              >
                <img
                  src={miniUrl(b)}
                  alt=""
                  loading="lazy"
                  draggable={false}
                  className={cx("max-h-[60px] max-w-[86px] object-contain shadow-[0_1px_4px_rgba(0,0,0,0.6)]", b.markierung === -1 && "opacity-35")}
                />
                {b.bewertung > 0 && (
                  <span className="absolute bottom-0.5 left-1 flex text-licht" aria-label={`${b.bewertung} Sterne`}>
                    {Array.from({ length: b.bewertung }, (_, i) => (
                      <Star key={i} size={8} fill="currentColor" strokeWidth={0} />
                    ))}
                  </span>
                )}
                {farbe && <span className="absolute bottom-1 right-1 h-2 w-2 rounded-[2px]" style={{ background: farbe }} />}
              </button>
            );
          })}
          {bilder.length === 0 && <span className="px-2 text-s text-text-3">Keine Fotos in dieser Auswahl</span>}
        </div>
      )}
    </div>
  );
}

// ---------- Kontextmenü ----------

export interface MenuePunkt {
  text?: string;
  tasten?: string;
  aus?: boolean;
  an?: boolean;
  gefahr?: boolean;
  trenner?: boolean;
  kopf?: boolean;
  onKlick?: () => void;
  unter?: MenuePunkt[];
}

export const useMenue = create<{ offen: { x: number; y: number; punkte: MenuePunkt[] } | null; zeige: (e: React.MouseEvent, punkte: MenuePunkt[]) => void; zu: () => void }>(
  (set) => ({
    offen: null,
    zeige: (e, punkte) => {
      e.preventDefault();
      e.stopPropagation();
      set({ offen: { x: e.clientX, y: e.clientY, punkte } });
    },
    zu: () => set({ offen: null }),
  }),
);

function MenueListe({ punkte, x, y, onZu }: { punkte: MenuePunkt[]; x: number; y: number; onZu: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x, y });
  const [unter, setUnter] = useState<{ i: number; x: number; y: number } | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    setPos({ x: Math.max(4, Math.min(x, innerWidth - r.width - 4)), y: Math.max(4, Math.min(y, innerHeight - r.height - 4)) });
  }, [x, y]);
  return (
    <div
      ref={ref}
      role="menu"
      className="fixed z-[100003] min-w-[210px] rounded-lg border border-linie bg-feld py-1 text-m shadow-[0_10px_30px_rgba(0,0,0,0.6)]"
      style={{ left: pos.x, top: pos.y }}
      onContextMenu={(e) => e.preventDefault()}
    >
      {punkte.map((p, i) =>
        p.trenner ? (
          <div key={i} className="my-1 h-px bg-linie" />
        ) : p.kopf ? (
          <div key={i} className="px-3 pb-1 pt-0.5 text-xs text-text-3">
            {p.text}
          </div>
        ) : (
          <button
            key={i}
            role="menuitem"
            disabled={p.aus}
            className={cx(
              "flex w-full items-center gap-2 px-3 py-[5px] text-left disabled:opacity-35",
              "text-text hover:bg-hover",
              unter?.i === i && "bg-hover",
            )}
            onMouseEnter={(e) => {
              if (p.unter) {
                const r = e.currentTarget.getBoundingClientRect();
                setUnter({ i, x: r.right - 2, y: r.top - 4 });
              } else setUnter(null);
            }}
            onClick={() => {
              if (p.unter) return;
              onZu();
              p.onKlick?.();
            }}
          >
            <span className="w-3">{p.an && <Check size={12} aria-label="gewählt" />}</span>
            <span className="flex-1">{p.text}</span>
            {p.tasten && <span className="text-xs text-text-3">{p.tasten}</span>}
            {p.unter && <Dreieck richtung="rechts" className="text-text-3" />}
          </button>
        ),
      )}
      {unter && punkte[unter.i]?.unter && <MenueListe punkte={punkte[unter.i].unter!} x={unter.x} y={unter.y} onZu={onZu} />}
    </div>
  );
}

export function Kontextmenue() {
  const { offen, zu } = useMenue();
  useEffect(() => {
    if (!offen) return;
    const weg = (e: Event) => {
      if (e instanceof KeyboardEvent && e.key !== "Escape") return;
      if (e instanceof MouseEvent && (e.target as HTMLElement).closest("[role=menu]")) return;
      zu();
    };
    window.addEventListener("mousedown", weg, true);
    window.addEventListener("keydown", weg, true);
    window.addEventListener("blur", zu);
    window.addEventListener("resize", zu);
    return () => {
      window.removeEventListener("mousedown", weg, true);
      window.removeEventListener("keydown", weg, true);
      window.removeEventListener("blur", zu);
      window.removeEventListener("resize", zu);
    };
  }, [offen, zu]);
  if (!offen) return null;
  return <MenueListe key={`${offen.x},${offen.y}`} punkte={offen.punkte} x={offen.x} y={offen.y} onZu={zu} />;
}
