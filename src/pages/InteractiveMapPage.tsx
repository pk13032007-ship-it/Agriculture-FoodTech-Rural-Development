import React from 'react';
import { Download, Trash2 } from 'lucide-react';
import {
  DrawnPolygonItem,
  GeoScene,
  MapMarkerItem,
  WatershedBasin,
  WatershedRecommendation,
} from '../types/watershed';
import { InteractiveGisMap } from '../components/InteractiveGisMap';

interface InteractiveMapPageProps {
  basin: WatershedBasin;
  activeScene: GeoScene;
  markers: MapMarkerItem[];
  drawnPolygons: DrawnPolygonItem[];
  recommendations: WatershedRecommendation[];
  onAddMarker: (m: MapMarkerItem) => void;
  onRemoveMarker: (id: string) => void;
  onAddDrawnPolygon: (p: DrawnPolygonItem) => void;
  onRemoveDrawnPolygon: (id: string) => void;
}

export const InteractiveMapPage: React.FC<InteractiveMapPageProps> = ({
  basin,
  activeScene,
  markers,
  drawnPolygons,
  recommendations,
  onAddMarker,
  onRemoveMarker,
  onAddDrawnPolygon,
  onRemoveDrawnPolygon,
}) => {
  const handleExportGeoJson = () => {
    const features: GeoJSON.Feature[] = [
      ...basin.geoJson.boundary.features,
      ...drawnPolygons.map((poly) => ({
        type: 'Feature' as const,
        properties: {
          name: poly.name,
          areaKm2: Number(poly.areaKm2.toFixed(3)),
          perimeterKm: Number(poly.perimeterKm.toFixed(3)),
          source: 'User Delineated Boundary',
        },
        geometry: {
          type: 'Polygon' as const,
          coordinates: [[...poly.points.map(([lat, lng]) => [lng, lat]), [poly.points[0][1], poly.points[0][0]]]],
        },
      })),
      ...markers.map((m) => ({
        type: 'Feature' as const,
        properties: { name: m.label, category: m.category, notes: m.notes },
        geometry: { type: 'Point' as const, coordinates: [m.lng, m.lat] },
      })),
    ];

    const fc: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features };
    const blob = new Blob([JSON.stringify(fc, null, 2)], { type: 'application/geo+json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${basin.id}_watershed_features.geojson`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Interactive GIS Mapping Workbench
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            OpenStreetMap, Satellite, and Terrain layers with watershed delineation, field markers, and distance/area measurement.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportGeoJson}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50"
        >
          <Download className="h-3.5 w-3.5 text-teal-700" />
          <span>Export GeoJSON</span>
        </button>
      </div>

      <InteractiveGisMap
        basin={basin}
        activeScene={activeScene}
        markers={markers}
        drawnPolygons={drawnPolygons}
        recommendations={recommendations}
        onAddMarker={onAddMarker}
        onRemoveMarker={onRemoveMarker}
        onAddDrawnPolygon={onAddDrawnPolygon}
        onRemoveDrawnPolygon={onRemoveDrawnPolygon}
        heightClass="h-[600px]"
      />

      {/* User Digitized Features & External Imagery Provider Guidance */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Saved Markers & Delineated Boundaries */}
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <h3 className="font-display text-sm font-semibold text-slate-900">
            Digitized Boundaries & Field Markers
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Use the Draw Boundary and Marker tools on the map toolbar above to add features.
          </p>

          <div className="mt-4 space-y-4">
            <div>
              <div className="text-xs font-medium text-slate-700">
                Delineated Polygons ({drawnPolygons.length})
              </div>
              {drawnPolygons.length === 0 ? (
                <p className="mt-1 text-xs text-slate-400">
                  No custom polygons drawn yet. Select &ldquo;Draw Boundary&rdquo; and click 3+ vertices on the map.
                </p>
              ) : (
                <ul className="mt-2 divide-y divide-slate-100 rounded border border-slate-200">
                  {drawnPolygons.map((poly) => (
                    <li
                      key={poly.id}
                      className="flex items-center justify-between px-3 py-2 text-xs"
                    >
                      <div>
                        <div className="font-medium text-slate-900">{poly.name}</div>
                        <div className="font-mono text-[11px] tabular-nums text-slate-500">
                          {poly.areaKm2.toFixed(2)} km² ({(poly.areaKm2 * 100).toFixed(1)} ha) · Perimeter{' '}
                          {poly.perimeterKm.toFixed(2)} km
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveDrawnPolygon(poly.id)}
                        className="p-1 text-slate-400 hover:text-rose-600"
                        aria-label={`Remove ${poly.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <div className="text-xs font-medium text-slate-700">
                Field Markers ({markers.length})
              </div>
              {markers.length === 0 ? (
                <p className="mt-1 text-xs text-slate-400">
                  No markers added yet. Select &ldquo;Marker&rdquo; on the toolbar and click a location.
                </p>
              ) : (
                <ul className="mt-2 divide-y divide-slate-100 rounded border border-slate-200">
                  {markers.map((m) => (
                    <li
                      key={m.id}
                      className="flex items-center justify-between px-3 py-2 text-xs"
                    >
                      <div>
                        <div className="font-medium text-slate-900">
                          {m.label} · <span className="font-normal text-slate-500">{m.category}</span>
                        </div>
                        <div className="font-mono text-[11px] tabular-nums text-slate-500">
                          {m.lat.toFixed(5)}°N, {m.lng.toFixed(5)}°E
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveMarker(m.id)}
                        className="p-1 text-slate-400 hover:text-rose-600"
                        aria-label={`Remove ${m.label}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>

        {/* External Geospatial Data Source Configuration Guide */}
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <h3 className="font-display text-sm font-semibold text-slate-900">
            Configuring External Geospatial Providers
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            This map uses public OpenStreetMap, Esri World Imagery, and OpenTopoMap tiles alongside bundled watershed GeoJSON vectors. For operational regional deployments, connect accredited Earth Observation and DEM services:
          </p>
          <ul className="mt-3 space-y-2 text-xs text-slate-700">
            <li>
              <strong className="text-slate-900">Sentinel-2 / Copernicus Data Space:</strong> Configure OGC WMS/WMTS or STAC Cloud-Optimized GeoTIFF (COG) endpoints for 10m multispectral B04/B08 NDVI & B03/B08 NDWI.
            </li>
            <li>
              <strong className="text-slate-900">SRTM / Copernicus GLO-30 DEM:</strong> Connect 30m elevation tiles to a GDAL/WhiteboxTools or RichDEM service for operational sink-filled D8 flow routing.
            </li>
            <li>
              <strong className="text-slate-900">Meteorological & Hydrological Feeds:</strong> Pair CHIRPS / NASA GPM IMERG rainfall rasters and local state groundwater piezometer telemetry via server-side API routes.
            </li>
            <li>
              <strong className="text-slate-900">Spatial Persistence:</strong> Export digitized boundaries as GeoJSON above for direct ingestion into QGIS, ArcGIS Pro, or PostgreSQL/PostGIS (`ST_GeomFromGeoJSON`).
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
};
