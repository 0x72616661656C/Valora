"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import { MapContainer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import { GoogleHybridLayer } from "@/components/google-hybrid-layer";
import type { ReportWithUser } from "@/lib/ws-events";

type MapDisplayProps = {
  selectedCase: ReportWithUser | null;
};

const markerIcon = new L.Icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png",
  iconRetinaUrl:
    "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

function FocusOnCase({ latitude, longitude }: { latitude: number; longitude: number }) {
  const map = useMap();

  useEffect(() => {
    map.flyTo([latitude, longitude], 15, { duration: 0.75 });
  }, [latitude, longitude, map]);

  return null;
}

export function MapDisplay({ selectedCase }: MapDisplayProps) {
  if (!selectedCase) {
    return (
      <div className="flex h-full items-center justify-center bg-muted text-muted-foreground">
        Nenhum caso disponível para exibir no mapa.
      </div>
    );
  }

  return (
    <>
      <MapContainer
        center={[selectedCase.latitude, selectedCase.longitude]}
        zoom={14}
        scrollWheelZoom
        className="h-full w-full"
      >
        <GoogleHybridLayer />
        <Marker
          position={[selectedCase.latitude, selectedCase.longitude]}
          icon={markerIcon}
        >
          <Popup>
            <div className="min-w-[180px]">
              <p className="text-xs text-zinc-500">Plus Code</p>
              <p className="font-mono text-sm font-semibold">{selectedCase.plusCode}</p>
            </div>
          </Popup>
        </Marker>
        <FocusOnCase
          latitude={selectedCase.latitude}
          longitude={selectedCase.longitude}
        />
      </MapContainer>

      <div className="pointer-events-none absolute left-12 top-4 z-[1000] rounded-xl bg-zinc-950/85 px-3 py-2 text-white shadow-lg">
        <p className="text-xs text-zinc-300">Plus Code selecionado</p>
        <p className="font-mono text-sm font-semibold">{selectedCase.plusCode}</p>
      </div>
    </>
  );
}
