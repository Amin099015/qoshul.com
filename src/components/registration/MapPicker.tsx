"use client";

// İnteraktiv xəritə — Xəritədə məkanın yeri + '📍 Mərkəzə pin qoy' düyməsi (Bölmə 5)
// OpenStreetMap / Leaflet. Pin dəqiq lat/lng qaytarır.
import { useRef, useEffect, useState } from "react";
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const BAKU: [number, number] = [40.4093, 49.8671];

const pinIcon = L.divIcon({
  className: "qosul-pin",
  html: `<svg width="34" height="44" viewBox="0 0 24 24" fill="none"><path d="M12 2C8.1 2 5 5.1 5 9c0 5.2 6.2 12.3 6.7 12.9a.9.9 0 0 0 1.3 0C13.5 21.3 19 14.2 19 9c0-3.9-3.1-7-7-7z" fill="#15803D" stroke="#DCFCE7" stroke-width="1.5"/><circle cx="12" cy="9" r="2.6" fill="#DCFCE7"/></svg>`,
  iconSize: [34, 44],
  iconAnchor: [17, 42],
});

function ClickHandler({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

// Xəritə hərəkətində mərkəzi izləyən köməkçi (MapPicker xaricində təyin olunur —
// render zamanı komponent yaratmaq olmaz)
function WatchCenter({ onCenter }: { onCenter: (pos: [number, number]) => void }) {
  const map = useMap();
  useEffect(() => {
    const cb = () => onCenter([map.getCenter().lat, map.getCenter().lng]);
    map.on("move", cb);
    return () => {
      map.off("move", cb);
    };
  }, [map, onCenter]);
  return null;
}

export function MapPicker({
  lat, lng, onChange, height = 340,
}: {
  lat: number | null;
  lng: number | null;
  onChange: (lat: number, lng: number) => void;
  height?: number;
}) {
  const [center, setCenter] = useState<[number, number]>(lat && lng ? [lat, lng] : BAKU);
  const mapRef = useRef<L.Map | null>(null);
  const [placed, setPlaced] = useState(lat !== null && lng !== null);

  const placeAtCenter = () => {
    if (mapRef.current) {
      const c = mapRef.current.getCenter();
      onChange(+c.lat.toFixed(5), +c.lng.toFixed(5));
      setPlaced(true);
    } else {
      onChange(center[0], center[1]);
      setPlaced(true);
    }
  };

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-xl border border-slate-200 shadow-sm" style={{ height }}>
        <MapContainer
          center={center}
          zoom={13}
          style={{ height: "100%", width: "100%" }}
          ref={(m) => { mapRef.current = m; }}
          scrollWheelZoom
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ClickHandler onPick={(la, ln) => { onChange(la, ln); setPlaced(true); }} />
          <WatchCenter onCenter={setCenter} />
          {lat !== null && lng !== null && <Marker position={[lat, lng]} icon={pinIcon} />}
        </MapContainer>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={placeAtCenter}
          className="rounded-xl bg-green-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-green-800"
        >
          📍 Mərkəzə pin qoy
        </button>
        <span className="text-xs text-slate-500">
          {placed && lat !== null && lng !== null ? (
            <>Konum: <span className="font-mono font-semibold text-slate-700">{lat.toFixed(5)}, {lng.toFixed(5)}</span></>
          ) : (
            <>Xəritəni sürüşdür, sonra «Mərkəzə pin qoy» düyməsini bas (və ya birbaşa xəritəyə toxun).</>
          )}
        </span>
      </div>
    </div>
  );
}
