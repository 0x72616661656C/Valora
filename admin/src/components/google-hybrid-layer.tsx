"use client";

import L from "leaflet";
import { useEffect } from "react";
import { useMap } from "react-leaflet";

type GoogleWindow = Window & {
  google?: {
    maps?: unknown;
  };
  __googleMapsApiLoadingPromise?: Promise<void>;
  __googleMutantScriptLoadingPromise?: Promise<void>;
  gapi?: {
    config?: {
      update?: (config: unknown) => void;
    };
  };
};

const FALLBACK_SATELLITE_URL =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";
const FALLBACK_SATELLITE_ATTRIBUTION =
  "Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community";

function loadGoogleMapsApi(apiKey?: string): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.resolve();
  }

  const win = window as GoogleWindow;

  if (win.google?.maps) {
    return Promise.resolve();
  }

  if (win.__googleMapsApiLoadingPromise) {
    return win.__googleMapsApiLoadingPromise;
  }

  const originalError = console.error;
  const originalWarn = console.warn;
  
  const suppressGoogleMapsErrors = (args: unknown[]) => {
    const message = String(args[0] || "");
    if (
      message.includes("Google Maps") ||
      message.includes("ApiProjectMapError") ||
      message.includes("NoApiKeys") ||
      message.includes("InvalidKey")
    ) {
      return;
    }
    originalError.apply(console, args as Parameters<typeof originalError>);
  };

  const suppressGoogleMapsWarnings = (args: unknown[]) => {
    const message = String(args[0] || "");
    if (
      message.includes("Google Maps") ||
      message.includes("ApiProjectMapError") ||
      message.includes("NoApiKeys") ||
      message.includes("InvalidKey")
    ) {
      return;
    }
    originalWarn.apply(console, args as Parameters<typeof originalWarn>);
  };

  console.error = suppressGoogleMapsErrors;
  console.warn = suppressGoogleMapsWarnings;

  win.__googleMapsApiLoadingPromise = new Promise<void>((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(
      "script[data-google-maps-api='true']"
    );

    if (existingScript) {
      existingScript.addEventListener("load", () => resolve(), { once: true });
      existingScript.addEventListener(
        "error",
        () => reject(new Error("Falha ao carregar Google Maps API.")),
        { once: true }
      );
      return;
    }

    const script = document.createElement("script");
    const query = `?key=${encodeURIComponent(apiKey ?? "")}&v=weekly&loading=async`;
    script.src = `https://maps.googleapis.com/maps/api/js${query}`;
    script.dataset.googleMapsApi = "true";
    script.onload = () => {
      console.error = originalError;
      console.warn = originalWarn;
      resolve();
    };
    script.onerror = () => {
      console.error = originalError;
      console.warn = originalWarn;
      reject(new Error("Falha ao carregar Google Maps API."));
    };
    document.head.appendChild(script);
  });

  return win.__googleMapsApiLoadingPromise;
}

function loadGoogleMutantScript(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.resolve();
  }

  const win = window as GoogleWindow;

  if (win.__googleMutantScriptLoadingPromise) {
    return win.__googleMutantScriptLoadingPromise;
  }

  const lWithMutant = L as typeof L & {
    gridLayer?: {
      googleMutant?: (options: { type: "hybrid"; maxZoom?: number }) => L.Layer;
    };
  };

  if (lWithMutant.gridLayer?.googleMutant) {
    return Promise.resolve();
  }

  win.__googleMutantScriptLoadingPromise = new Promise<void>((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(
      "script[data-google-mutant='true']"
    );

    if (existingScript) {
      existingScript.addEventListener("load", () => resolve(), { once: true });
      existingScript.addEventListener(
        "error",
        () => reject(new Error("Falha ao carregar GoogleMutant.")),
        { once: true }
      );
      return;
    }

    const script = document.createElement("script");
    script.src =
      "https://unpkg.com/leaflet.gridlayer.googlemutant@latest/dist/Leaflet.GoogleMutant.js";
    script.async = true;
    script.defer = true;
    script.dataset.googleMutant = "true";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Falha ao carregar GoogleMutant."));
    document.head.appendChild(script);
  });

  return win.__googleMutantScriptLoadingPromise;
}

export function GoogleHybridLayer() {
  const map = useMap();

  useEffect(() => {
    let isDisposed = false;
    let layer: L.Layer | null = null;

    const addFallback = () => {
      if (isDisposed) return;
      layer = L.tileLayer(FALLBACK_SATELLITE_URL, {
        attribution: FALLBACK_SATELLITE_ATTRIBUTION,
      }).addTo(map);
    };

    const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

    Promise.all([loadGoogleMapsApi(apiKey), loadGoogleMutantScript()])
      .then(() => {
        if (isDisposed) return;

        const lWithMutant = L as typeof L & {
          gridLayer?: {
            googleMutant?: (options: { type: "hybrid"; maxZoom?: number }) => L.Layer;
          };
        };

        if (!lWithMutant.gridLayer?.googleMutant) {
          addFallback();
          return;
        }

        layer = lWithMutant.gridLayer
          .googleMutant({
            type: "hybrid",
            maxZoom: 24,
          })
          .addTo(map);
      })
      .catch(() => {
        addFallback();
      });

    return () => {
      isDisposed = true;
      if (layer) {
        map.removeLayer(layer);
      }
    };
  }, [map]);

  return null;
}
