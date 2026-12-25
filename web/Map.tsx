import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useState, useRef, useEffect } from "react";
import { LocateFixed, Search, Check } from "lucide-react";
import { useLang, type Key } from "./locale";
import type { Place, Quest } from "./model";
import { Dialog } from "./ui";
type Props = {
  quests?: Quest[];
  select?: (q: Quest) => void;
  place?: Place;
  save?: (p: Place) => void;
  close?: () => void;
};
const marker = (num?: number) =>
  L.divIcon({
    className: "pqMarker",
    html: "<span><b>" + (num || "♥") + "</b></span>",
    iconSize: [40, 45],
    iconAnchor: [20, 42],
  });
export default function QuestMap({
  quests,
  select,
  place,
  save,
  close,
}: Props) {
  const { t, l } = useLang(),
    ref = useRef<HTMLDivElement>(null),
    map = useRef<L.Map | null>(null);
  const [pos, P] = useState<Place | undefined>(place),
    [label, Lb] = useState(place?.label || ""),
    [msg, M] = useState<Key>(),
    [query, Q] = useState(""),
    [busy, B] = useState(false);
  const pins = quests?.filter((q) => q.place) ?? [];
  const current = useRef(pins);
  current.current = pins;
  const center = (lat: number, lng: number, name?: string) => {
    if (Math.abs(lat) > 85 || Math.abs(lng) > 180) return;
    P({ lat, lng, label: name || "" });
    if (name) Lb(name);
    M(undefined);
    map.current?.setView([lat, lng], 16);
  };
  useEffect(() => {
    if (!ref.current) return;
    const view = L.map(ref.current, {
      scrollWheelZoom: false,
      zoomControl: false,
      attributionControl: true,
      worldCopyJump: true,
      minZoom: 2,
    });
    map.current = view;
    L.control
      .zoom({
        zoomInTitle: l === "fr" ? "Zoom avant" : "Zoom in",
        zoomOutTitle: l === "fr" ? "Zoom arrière" : "Zoom out",
      })
      .addTo(view);
    view.attributionControl.setPrefix(false);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>',
    }).addTo(view);
    if (save) {
      view.setView(
        place ? [place.lat, place.lng] : [48.8566, 2.3522],
        place ? 16 : 11,
      );
      view.on("click", (e) => {
        const { lat, lng } = e.latlng.wrap();
        P({ lat, lng, label: "" });
        M(undefined);
      });
    } else if (pins.length) {
      const points = pins.map((q) => L.latLng(q.place!.lat, q.place!.lng));
      points.forEach((point, i) =>
        L.marker(point, { icon: marker(i + 1), title: pins[i].title })
          .on("click", () => select?.(current.current[i]))
          .addTo(view),
      );
      view.fitBounds(L.latLngBounds(points), {
        maxZoom: 15,
        padding: [45, 45],
      });
    } else view.setView([25.778, -80.132], 13);
    const ro = new ResizeObserver(() => view.invalidateSize());
    ro.observe(ref.current);
    return () => {
      ro.disconnect();
      view.remove();
      map.current = null;
    };
  }, [pins.map((q) => q.id).join(","), l]);
  useEffect(() => {
    if (!pos || !map.current) return;
    const m = L.marker([pos.lat, pos.lng], { icon: marker() }).addTo(
      map.current,
    );
    return () => {
      m.remove();
    };
  }, [pos]);
  async function search() {
    if (!query.trim() || busy) return;
    B(true);
    try {
      const api = await fetch(
        "https://photon.komoot.io/api/?limit=1&lang=" +
          l +
          "&q=" +
          encodeURIComponent(query.trim()),
        { signal: AbortSignal.timeout(6000), credentials: "omit" },
      );
      const result = (await api.json()).features[0];
      const [lng, lat] = result.geometry.coordinates;
      center(lat, lng, query.trim().slice(0, 90));
    } catch {
      M("noAddress");
    } finally {
      B(false);
    }
  }
  const content = (
    <div className="stack">
      {save && (
        <div className="row search">
          <input
            aria-label={t("find")}
            value={query}
            placeholder={t("find")}
            onChange={(e) => Q(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                search();
              }
            }}
          />
          <button
            type="button"
            className="icon"
            aria-label={t("search")}
            disabled={busy}
            onClick={search}
          >
            <Search />
          </button>
          <button
            type="button"
            className="icon"
            aria-label={t("locate")}
            title={t("locate")}
            onClick={() =>
              navigator.geolocation
                ? navigator.geolocation.getCurrentPosition(
                    (p) => center(p.coords.latitude, p.coords.longitude),
                    () => M("noLocation"),
                    { timeout: 8000 },
                  )
                : M("noLocation")
            }
          >
            <LocateFixed />
          </button>
        </div>
      )}
      <div className={"mapbox " + (save ? "picker" : "")} ref={ref} />
      {msg && <span role="alert">{t(msg)}</span>}
      {save ? (
        <>
          <div className="muted">
            {t("mapHint")}{" "}
            {pos && pos.lat.toFixed(5) + ", " + pos.lng.toFixed(5)}
          </div>
          <input
            maxLength={90}
            aria-label={t("place")}
            placeholder={t("place")}
            value={label}
            onChange={(e) => Lb(e.target.value)}
          />
          <button
            type="button"
            className="cta"
            disabled={!pos}
            onClick={() => {
              if (pos) save({ ...pos, label: label.trim() });
            }}
          >
            <Check />
            {t("pinSave")}
          </button>
        </>
      ) : pins.length ? (
        pins.map((q, i) => (
          <button key={q.id} className="pinrow" onClick={() => select?.(q)}>
            <b>{i + 1}</b>
            <span>{q.title}</span>
            <small>{q.place?.label}</small>
          </button>
        ))
      ) : (
        <p>{t("noPins")}</p>
      )}
    </div>
  );
  return save ? (
    <Dialog title={t("pin")} close={close!}>
      {content}
    </Dialog>
  ) : (
    content
  );
}
