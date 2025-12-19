// MapView.tsx

"use client";

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default markers in Next.js
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

interface Coordinate {
  point: string;
  latitude: number;
  longitude: number;
}

interface AnalysisResult {
  success?: boolean;
  total_points?: number;
  coordinates?: Coordinate[]; 
  connection_pattern?: {
    connections?: Array<{
      from_point: string;
      to_point: string;
      bearing: number;
      distance_meters: number;
      cardinal_direction: string;
    }>;
    boundary_sequence?: string;
    polygon_orientation?: string;
  };
  boundary_shape?: {
    shape_type: string;
    description: string;
  };
  geometric_properties?: {
    centroid: { latitude: number; longitude: number };
    area_acres: number;
    perimeter_meters: number;
  };
}

interface MapViewProps {
  coordinates: Coordinate[];
  plotName: string;
  area?: string;
  height?: string;
  analysisResult?: AnalysisResult;
}

export default function MapView({ coordinates, plotName, area, height = "400px", analysisResult }: MapViewProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  useEffect(() => {
    // Use the pre-ordered coordinates from analysis result (boundary_sequence order)
    const orderedCoordinates = analysisResult?.coordinates || coordinates;

    if (!mapRef.current || !orderedCoordinates || orderedCoordinates.length < 3) {
      console.log('❌ MapView: Missing required coordinate data to draw map.');
      return;
    }

    console.log('🗺️ MapView: Using pre-ordered coordinates from backend analysis');
    console.log('🔍 Boundary sequence from backend:', analysisResult?.connection_pattern?.boundary_sequence);

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    const initializeMap = () => {
      if (!mapRef.current) return;

      // Clear any existing content
      mapRef.current.innerHTML = '';

      const map = L.map(mapRef.current, {
        zoomControl: true,
        scrollWheelZoom: true,
        preferCanvas: false,
        attributionControl: false,
        doubleClickZoom: true,
        dragging: true
      });

      mapInstanceRef.current = map;

      // Use Google Satellite for better quality
      const googleSat = L.tileLayer('https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
        attribution: 'Satellite imagery',
        maxZoom: 20,
        tileSize: 256
      });

      // Backup satellite layer
      const esriSat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
        attribution: 'Esri',
        maxZoom: 20,
        tileSize: 256
      });

      googleSat.addTo(map);
      
      L.control.layers({
        'Google Satellite': googleSat,
        'Esri Satellite': esriSat
      }, {}, { position: 'topright' }).addTo(map);

      // Calculate bounds
      const bounds = L.latLngBounds(
        orderedCoordinates.map(coord => [coord.latitude, coord.longitude])
      );

      // Set view to bounds with appropriate zoom
      map.fitBounds(bounds, { 
        padding: [30, 30],
        maxZoom: 17
      });

      // Force map to refresh and wait for tiles to load
      setTimeout(() => {
        map.invalidateSize(true);
        map.fitBounds(bounds, { 
          padding: [30, 30],
          maxZoom: 17
        });

        // Draw plot boundary AFTER map is ready using pre-ordered coordinates
        console.log('🔍 Drawing polygon with backend-ordered coordinates:', orderedCoordinates.map(p => p.point));
        
        // Use coordinates in the exact order provided by backend analysis
        const polygonPoints = orderedCoordinates.map(coord => [coord.latitude, coord.longitude] as L.LatLngTuple);
        
        // Draw clean light green polygon boundary with backend-determined sequence
        const polygon = L.polygon(polygonPoints, {
          color: '#22C55E',
          weight: 3,
          opacity: 1,
          fillColor: '#22C55E',
          fillOpacity: 0.1,
          dashArray: '8,6'
        }).addTo(map);

        console.log('✅ Polygon added to map using backend boundary sequence');

        // Removed corner markers - only showing boundary lines

        // Draw individual boundary lines to show the exact backend sequence
        for (let i = 0; i < orderedCoordinates.length; i++) {
          const currentPoint = orderedCoordinates[i];
          const nextPoint = orderedCoordinates[(i + 1) % orderedCoordinates.length]; // Loop back to first point
          
          // Draw line with arrow to show direction
          const line = L.polyline([
            [currentPoint.latitude, currentPoint.longitude],
            [nextPoint.latitude, nextPoint.longitude]
          ], {
            color: '#22C55E',
            weight: 3,
            opacity: 0.8,
            dashArray: '8,6'
          }).addTo(map);

          // Add direction arrow at midpoint (optional)
          const midLat = (currentPoint.latitude + nextPoint.latitude) / 2;
          const midLng = (currentPoint.longitude + nextPoint.longitude) / 2;
          
          // Calculate bearing for arrow direction
          const bearing = analysisResult?.connection_pattern?.connections?.[i]?.bearing;
          const cardinalDirection = analysisResult?.connection_pattern?.connections?.[i]?.cardinal_direction;
          
          if (bearing !== undefined) {
            const arrowIcon = L.divIcon({
              className: 'direction-arrow',
              html: `<div style="transform: rotate(${bearing}deg); color: #22C55E; font-size: 12px; font-weight: bold;">→</div>`,
              iconSize: [20, 20],
              iconAnchor: [10, 10]
            });
            
            L.marker([midLat, midLng], { icon: arrowIcon }).addTo(map);
          }
          
          console.log(`🔗 Drew boundary line ${i + 1}: ${currentPoint.point} → ${nextPoint.point} (${cardinalDirection || 'N/A'})`);
        }

        console.log('✅ All boundary markers and directional lines added using backend sequence');

      }, 500); // Increased delay to ensure tiles load first
    };

    const timeoutId = setTimeout(initializeMap, 100);

    return () => {
      clearTimeout(timeoutId);
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [coordinates, plotName, area, analysisResult]);

  // Handle resize
  useEffect(() => {
    const handleResize = () => {
      if (mapInstanceRef.current) {
        setTimeout(() => {
          mapInstanceRef.current?.invalidateSize(true);
        }, 150);
      }
    };

    window.addEventListener('resize', handleResize);
    
    // Force resize after component mount
    const resizeTimeout = setTimeout(() => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.invalidateSize(true);
      }
    }, 300);

    return () => {
      window.removeEventListener('resize', handleResize);
      clearTimeout(resizeTimeout);
    };
  }, []);

  // Check if data is available for rendering
  if (!analysisResult?.coordinates || analysisResult.coordinates.length < 3) {
    return (
      <div className="flex items-center justify-center h-64 bg-gray-100 rounded-lg border-2 border-red-400">
        <p className="text-red-700 font-semibold">❌ Map Drawing Failed: Missing required spatially ordered coordinate data from analysis result.</p>
      </div>
    );
  }

  return (
    <div className="w-full relative">
      <style jsx>{`
        .leaflet-container {
          width: 100% !important;
          height: ${height} !important;
          background: #f5f5f5;
          border-radius: 8px;
        }
        .leaflet-control-container {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }
        .leaflet-control-layers {
          background: rgba(255,255,255,0.95);
          border-radius: 6px;
          box-shadow: 0 2px 6px rgba(0,0,0,0.2);
        }
        .leaflet-control-scale {
          background: rgba(255,255,255,0.9);
          border-radius: 4px;
          font-size: 10px;
        }
        .point-label-clean {
          background: transparent !important;
          border: none !important;
        }
      `}</style>
      <div 
        ref={mapRef} 
        style={{ 
          height,
          width: '100%',
          position: 'relative',
          backgroundColor: '#f5f5f5',
          borderRadius: '8px',
          overflow: 'hidden'
        }} 
        className="shadow-lg"
      />
    </div>
  );
}