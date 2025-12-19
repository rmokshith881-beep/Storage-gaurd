"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import L, { Map as LeafletMap } from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix default Leaflet icon paths so markers render correctly in bundlers like Next.js.
// We configure this once on the client after mount to avoid duplicate init issues.
import markerIcon2x from "leaflet/dist/images/marker-icon-2x.png";
import markerIcon from "leaflet/dist/images/marker-icon.png";
import markerShadow from "leaflet/dist/images/marker-shadow.png";

interface DeliveryMapOrder {
  id: string;
  status: string;
  address?: string;
}

interface DeliveryMapProps {
  orders: DeliveryMapOrder[];
  mapProps?: {
    zoom?: number;
  };
}

const HYDERABAD_CENTER: [number, number] = [17.385, 78.4867];

function generateOffsetCoordinate(index: number): [number, number] {
  const radius = 0.03; // ~3km spread
  const angle = (index * Math.PI) / 6; // spread markers around a circle/spiral
  const latOffset = radius * Math.sin(angle) * 0.5;
  const lngOffset = radius * Math.cos(angle);
  return [HYDERABAD_CENTER[0] + latOffset, HYDERABAD_CENTER[1] + lngOffset];
}

const DeliveryMap: React.FC<DeliveryMapProps> = ({ orders, mapProps }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<LeafletMap | null>(null);
  const markers = useMemo(
    () =>
      (orders || []).map((order, index) => {
        const [lat, lng] = generateOffsetCoordinate(index);
        return { order, lat, lng };
      }),
    [orders],
  );
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    // Ensure this runs only on the client
    setIsClient(true);

    // Configure default marker icons once on mount
    const DefaultIcon: any = (L as any).Icon.Default;
    if (DefaultIcon) {
      DefaultIcon.mergeOptions({
        iconRetinaUrl: (markerIcon2x as any).src ?? markerIcon2x,
        iconUrl: (markerIcon as any).src ?? markerIcon,
        shadowUrl: (markerShadow as any).src ?? markerShadow,
      });
    }
  }, []);

  // Initialize the Leaflet map once when the component mounts
  useEffect(() => {
    if (!isClient) return;
    if (!containerRef.current) return;

    // If a map already exists on this container, remove it first to avoid the
    // "Map container is already initialized" error.
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const initialZoom = mapProps?.zoom ?? 11;

    const map = L.map(containerRef.current).setView(HYDERABAD_CENTER, initialZoom);
    mapInstanceRef.current = map;

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [isClient, mapProps?.zoom]);

  // Update markers whenever orders change
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    const map = mapInstanceRef.current;

    // Clear existing non-tile layers (markers) before adding new ones
    map.eachLayer((layer) => {
      // Keep the tile layer; remove everything else
      // Tile layers have the getAttribution method typically
      if (!(layer as any).getAttribution) {
        map.removeLayer(layer);
      }
    });

    markers.forEach(({ order, lat, lng }) => {
      const marker = L.marker([lat, lng]);
      const popupHtml = `
        <div style="font-size: 12px; line-height: 1.4;">
          <div><strong>Order:</strong> ${order.id}</div>
          <div><strong>Status:</strong> ${order.status}</div>
          ${order.address ? `<div><strong>Address:</strong> ${order.address}</div>` : ""}
        </div>
      `;
      marker.bindPopup(popupHtml);
      marker.addTo(map);
    });
  }, [markers]);

  if (!isClient) {
    return (
      <div className="w-full h-80 rounded-lg overflow-hidden border flex items-center justify-center text-xs text-muted-foreground">
        Loading map...
      </div>
    );
  }

  return (
    <div className="w-full h-80 rounded-lg overflow-hidden border">
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
};

export default DeliveryMap;
