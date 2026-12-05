import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Crosshair,
  Layers,
  MapPin,
  Maximize2,
  Minus,
  PenTool,
  Plus,
  Ruler,
  Square,
  Trash2,
  Check,
  X,
} from 'lucide-react';
import {
  DrawnPolygonItem,
  GeoScene,
  MapMarkerItem,
  WatershedBasin,
  WatershedRecommendation,
} from '../types/watershed';
import { calculatePolygonAreaKm2, calculatePolylineLengthKm } from '../utils/geospatial';

type BasemapId = 'osm' | 'satellite' | 'terrain';
type MapToolMode = 'inspect' | 'marker' | 'draw-boundary' | 'measure-distance' | 'measure-area';

interface LayerState {
  boundary: boolean;
  rivers: boolean;
  waterBodies: boolean;
  agriculture: boolean;
  forests: boolean;
  drainage: boolean;
  contours: boolean;
  sceneOverlay: boolean;
  recommendations: boolean;
}

interface InteractiveGisMapProps {
  basin: WatershedBasin;
  activeScene: GeoScene;
  markers: MapMarkerItem[];
  drawnPolygons: DrawnPolygonItem[];
  recommendations: WatershedRecommendation[];
  onAddMarker: (marker: MapMarkerItem) => void;
  onRemoveMarker?: (id: string) => void;
  onAddDrawnPolygon: (poly: DrawnPolygonItem) => void;
  onRemoveDrawnPolygon?: (id: string) => void;
  compact?: boolean;
  heightClass?: string;
}

const BASEMAPS: Record<
  BasemapId,
  { label: string; url: string; attribution: string; maxZoom: number }
> = {
  osm: {
    label: 'OpenStreetMap',
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19,
  },
  satellite: {
    label: 'Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri World Imagery',
    maxZoom: 18,
  },
  terrain: {
    label: 'Terrain',
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenTopoMap (CC-BY-SA)',
    maxZoom: 17,
  },
};

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function createPinIcon(color: string, labelGlyph: string): L.DivIcon {
  return L.divIcon({
    className: 'custom-gis-marker',
    html: `<div style="width:24px;height:24px;border-radius:9999px;background:${escapeHtml(color)};border:2px solid #ffffff;box-shadow:0 2px 6px rgba(15,23,42,0.35);display:flex;align-items:center;justify-content:center;color:#ffffff;font-size:11px;font-weight:700;font-family:'IBM Plex Mono',monospace;">${escapeHtml(labelGlyph)}</div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
}

export const InteractiveGisMap: React.FC<InteractiveGisMapProps> = ({
  basin,
  activeScene,
  markers,
  drawnPolygons,
  recommendations,
  onAddMarker,
  onAddDrawnPolygon,
  compact = false,
  heightClass = 'h-[520px]',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const vectorGroupRef = useRef<L.LayerGroup | null>(null);
  const overlayLayerRef = useRef<L.ImageOverlay | null>(null);
  const userGroupRef = useRef<L.LayerGroup | null>(null);
  const draftGroupRef = useRef<L.LayerGroup | null>(null);

  const [basemap, setBasemap] = useState<BasemapId>('satellite');
  const [tool, setTool] = useState<MapToolMode>('inspect');
  const [showLayerPanel, setShowLayerPanel] = useState(!compact);
  const [overlayOpacity, setOverlayOpacity] = useState(0.75);
  const [cursorCoords, setCursorCoords] = useState<[number, number]>(basin.center);
  const [zoomLevel, setZoomLevel] = useState(basin.zoom);
  const [selectedPointInfo, setSelectedPointInfo] = useState<{
    lat: number;
    lng: number;
    estElevationM: number;
  } | null>(null);

  // Interactive drawing / measuring state
  const [draftPoints, setDraftPoints] = useState<[number, number][]>([]);
  const [markerCategory, setMarkerCategory] =
    useState<MapMarkerItem['category']>('Observation Point');
  const [markerTitleInput, setMarkerTitleInput] = useState('');
  const [pendingMarkerCoords, setPendingMarkerCoords] = useState<[number, number] | null>(null);

  const [layers, setLayers] = useState<LayerState>({
    boundary: true,
    rivers: true,
    waterBodies: true,
    agriculture: true,
    forests: true,
    drainage: true,
    contours: !compact,
    sceneOverlay: true,
    recommendations: true,
  });

  const toolRef = useRef<MapToolMode>(tool);
  toolRef.current = tool;

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: basin.center,
      zoom: basin.zoom,
      zoomControl: false,
      attributionControl: true,
    });

    const baseCfg = BASEMAPS[basemap];
    tileLayerRef.current = L.tileLayer(baseCfg.url, {
      attribution: baseCfg.attribution,
      maxZoom: baseCfg.maxZoom,
    }).addTo(map);

    vectorGroupRef.current = L.layerGroup().addTo(map);
    userGroupRef.current = L.layerGroup().addTo(map);
    draftGroupRef.current = L.layerGroup().addTo(map);

    map.on('mousemove', (e: L.LeafletMouseEvent) => {
      setCursorCoords([Number(e.latlng.lat.toFixed(5)), Number(e.latlng.lng.toFixed(5))]);
    });

    map.on('zoomend', () => {
      setZoomLevel(map.getZoom());
    });

    map.on('click', (e: L.LeafletMouseEvent) => {
      const lat = Number(e.latlng.lat.toFixed(5));
      const lng = Number(e.latlng.lng.toFixed(5));
      const currentTool = toolRef.current;

      if (currentTool === 'inspect') {
        // Interpolate elevation from DEM bounds if inside watershed
        const b = basin.bounds;
        const normX = Math.max(0, Math.min(1, (lng - b.west) / (b.east - b.west)));
        const normY = Math.max(0, Math.min(1, (b.north - lat) / (b.north - b.south)));
        const row = Math.min(basin.demGrid.length - 1, Math.floor(normY * basin.demGrid.length));
        const col = Math.min(basin.demGrid[0].length - 1, Math.floor(normX * basin.demGrid[0].length));
        setSelectedPointInfo({
          lat,
          lng,
          estElevationM: basin.demGrid[row][col],
        });
      } else if (currentTool === 'marker') {
        setPendingMarkerCoords([lat, lng]);
      } else if (
        currentTool === 'draw-boundary' ||
        currentTool === 'measure-distance' ||
        currentTool === 'measure-area'
      ) {
        setDraftPoints((prev) => [...prev, [lat, lng]]);
      }
    });

    mapRef.current = map;

    // Ensure proper Leaflet sizing after layout paint
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      clearTimeout(timer);
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Re-center map when switching watershed basin
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setView(basin.center, basin.zoom, { animate: true });
    setCursorCoords(basin.center);
  }, [basin.id]);

  // Switch basemap tiles
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const cfg = BASEMAPS[basemap];
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
    }).addTo(map);
    tileLayerRef.current.bringToBack();
  }, [basemap]);

  // Render georeferenced scene image overlay if bounds exist
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (overlayLayerRef.current) {
      map.removeLayer(overlayLayerRef.current);
      overlayLayerRef.current = null;
    }

    if (layers.sceneOverlay && activeScene.hasGeoreference && activeScene.bounds) {
      const b = activeScene.bounds;
      const leafletBounds: L.LatLngBoundsExpression = [
        [b.south, b.west],
        [b.north, b.east],
      ];
      overlayLayerRef.current = L.imageOverlay(activeScene.previewUrl, leafletBounds, {
        opacity: overlayOpacity,
        interactive: false,
      }).addTo(map);
    }
  }, [activeScene, layers.sceneOverlay, overlayOpacity]);

  // Render GeoJSON GIS layers & Recommendation pins
  useEffect(() => {
    const group = vectorGroupRef.current;
    if (!group) return;
    group.clearLayers();

    if (layers.forests) {
      L.geoJSON(basin.geoJson.forests, {
        style: {
          color: '#15803d',
          weight: 1.5,
          fillColor: '#16a34a',
          fillOpacity: 0.22,
        },
        onEachFeature: (feature, layer) => {
          const p = feature.properties || {};
          layer.bindPopup(
            `<strong>${p.name}</strong><br/>Forest Canopy: ${p.canopyDensity || 'Dense'}<br/>Area: ${p.areaKm2} km²`
          );
        },
      }).addTo(group);
    }

    if (layers.agriculture) {
      L.geoJSON(basin.geoJson.agriculture, {
        style: {
          color: '#4d7c0f',
          weight: 1.5,
          fillColor: '#84cc16',
          fillOpacity: 0.2,
        },
        onEachFeature: (feature, layer) => {
          const p = feature.properties || {};
          layer.bindPopup(
            `<strong>${p.name}</strong><br/>Land Use: Agricultural (${p.cropType || 'Mixed'})<br/>Area: ${p.areaKm2} km²`
          );
        },
      }).addTo(group);
    }

    if (layers.waterBodies) {
      L.geoJSON(basin.geoJson.waterBodies, {
        style: {
          color: '#0369a1',
          weight: 2,
          fillColor: '#0ea5e9',
          fillOpacity: 0.48,
        },
        onEachFeature: (feature, layer) => {
          const p = feature.properties || {};
          layer.bindPopup(
            `<strong>${p.name}</strong><br/>Type: ${p.type}<br/>Surface Area: ${p.areaKm2} km²`
          );
        },
      }).addTo(group);
    }

    if (layers.contours) {
      L.geoJSON(basin.geoJson.contours, {
        style: {
          color: '#92400e',
          weight: 1.4,
          dashArray: '4 4',
          opacity: 0.85,
        },
        onEachFeature: (feature, layer) => {
          const p = feature.properties || {};
          layer.bindPopup(`<strong>Elevation Contour</strong><br/>${p.label || `${p.elevationM} m ASL`}`);
        },
      }).addTo(group);
    }

    if (layers.drainage) {
      L.geoJSON(basin.geoJson.drainage, {
        style: {
          color: '#d97706',
          weight: 2,
          dashArray: '6 3',
        },
        onEachFeature: (feature, layer) => {
          const p = feature.properties || {};
          layer.bindPopup(
            `<strong>${p.name}</strong><br/>Stream Order: ${p.streamOrder}<br/>Erosion Risk: ${p.erosionRisk}`
          );
        },
      }).addTo(group);
    }

    if (layers.rivers) {
      L.geoJSON(basin.geoJson.rivers, {
        style: (feature) => ({
          color: '#0284c7',
          weight: feature?.properties?.streamOrder ? Math.max(2, feature.properties.streamOrder) : 3,
          opacity: 0.95,
        }),
        onEachFeature: (feature, layer) => {
          const p = feature.properties || {};
          layer.bindPopup(
            `<strong>${p.name}</strong><br/>Strahler Stream Order: ${p.streamOrder}<br/>Length: ${p.lengthKm} km`
          );
        },
      }).addTo(group);
    }

    if (layers.boundary) {
      L.geoJSON(basin.geoJson.boundary, {
        style: {
          color: '#0f766e',
          weight: 2.5,
          dashArray: '8 5',
          fillColor: '#14b8a6',
          fillOpacity: 0.05,
        },
        onEachFeature: (feature, layer) => {
          const p = feature.properties || {};
          layer.bindPopup(
            `<strong>${p.name}</strong><br/>Basin Area: ${p.areaKm2} km²<br/>Max Order: ${p.order}`
          );
        },
      }).addTo(group);
    }

    if (layers.recommendations) {
      recommendations.forEach((rec, idx) => {
        const color =
          rec.priority === 'High' ? '#0f766e' : rec.priority === 'Medium' ? '#0284c7' : '#64748b';
        const marker = L.marker([rec.latitude, rec.longitude], {
          icon: createPinIcon(color, String(idx + 1)),
        });
        marker.bindPopup(
          `<div style="max-width:230px"><strong>${escapeHtml(rec.measure)}</strong><br/><span style="color:#475569;font-size:11px">${escapeHtml(rec.locationLabel)} · ${escapeHtml(rec.priority)} Priority</span><br/><p style="margin:6px 0 4px;font-size:12px">${escapeHtml(rec.reason)}</p><span style="font-size:11px;color:#92400e">Field verification required before construction.</span></div>`
        );
        marker.addTo(group);
      });
    }
  }, [basin, layers, recommendations]);

  // Render user markers & saved drawn watershed boundaries
  useEffect(() => {
    const group = userGroupRef.current;
    if (!group) return;
    group.clearLayers();

    markers.forEach((m) => {
      const marker = L.marker([m.lat, m.lng], {
        icon: createPinIcon('#0369a1', 'M'),
      });
      marker.bindPopup(
        `<strong>${escapeHtml(m.label)}</strong><br/><span style="color:#475569;font-size:11px">${escapeHtml(m.category)}</span><br/><span style="font-family:monospace;font-size:11px">${m.lat.toFixed(5)}°N, ${m.lng.toFixed(5)}°E</span>`
      );
      marker.addTo(group);
    });

    drawnPolygons.forEach((poly) => {
      const p = L.polygon(poly.points, {
        color: '#0f766e',
        weight: 2.5,
        fillColor: '#10b981',
        fillOpacity: 0.22,
      });
      p.bindPopup(
        `<strong>${escapeHtml(poly.name)}</strong><br/>Area: ${poly.areaKm2.toFixed(2)} km² (${(poly.areaKm2 * 100).toFixed(1)} ha)<br/>Perimeter: ${poly.perimeterKm.toFixed(2)} km`
      );
      p.addTo(group);
    });
  }, [markers, drawnPolygons]);

  // Render active draft measurement/boundary geometry
  useEffect(() => {
    const group = draftGroupRef.current;
    if (!group) return;
    group.clearLayers();

    if (draftPoints.length === 0) return;

    draftPoints.forEach((pt) => {
      L.circleMarker(pt, {
        radius: 5,
        color: '#ffffff',
        weight: 2,
        fillColor: '#0284c7',
        fillOpacity: 1,
      }).addTo(group);
    });

    if (tool === 'measure-distance' && draftPoints.length >= 2) {
      L.polyline(draftPoints, {
        color: '#0284c7',
        weight: 3,
        dashArray: '6 4',
      }).addTo(group);
    } else if ((tool === 'draw-boundary' || tool === 'measure-area') && draftPoints.length >= 2) {
      L.polygon(draftPoints, {
        color: '#0f766e',
        weight: 2.5,
        fillColor: '#14b8a6',
        fillOpacity: 0.25,
      }).addTo(group);
    }
  }, [draftPoints, tool]);

  const handleSaveMarker = () => {
    if (!pendingMarkerCoords) return;
    const label = markerTitleInput.trim() || `${markerCategory} #${markers.length + 1}`;
    onAddMarker({
      id: `m-${Date.now()}`,
      label,
      category: markerCategory,
      lat: pendingMarkerCoords[0],
      lng: pendingMarkerCoords[1],
      notes: `Added on ${basin.name}`,
      createdAt: new Date().toISOString(),
    });
    setPendingMarkerCoords(null);
    setMarkerTitleInput('');
  };

  const handleFinishPolygon = () => {
    if (draftPoints.length < 3) return;
    const areaKm2 = calculatePolygonAreaKm2(draftPoints);
    const closed = [...draftPoints, draftPoints[0]];
    const perimeterKm = calculatePolylineLengthKm(closed);
    onAddDrawnPolygon({
      id: `poly-${Date.now()}`,
      name: `Delineated Catchment #${drawnPolygons.length + 1}`,
      points: draftPoints,
      areaKm2,
      perimeterKm,
    });
    setDraftPoints([]);
    setTool('inspect');
  };

  const handleFitBasin = () => {
    const map = mapRef.current;
    if (!map) return;
    const targetBounds =
      layers.sceneOverlay && activeScene.hasGeoreference && activeScene.bounds
        ? activeScene.bounds
        : basin.bounds;
    map.fitBounds([
      [targetBounds.south, targetBounds.west],
      [targetBounds.north, targetBounds.east],
    ]);
  };

  const toggleLayer = (key: keyof LayerState) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const draftDistanceKm = calculatePolylineLengthKm(draftPoints);
  const draftAreaKm2 = calculatePolygonAreaKm2(draftPoints);

  return (
    <div className="relative w-full overflow-hidden rounded-lg border border-slate-200 bg-white">
      {/* Top GIS Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-3 py-2">
        {/* Basemap Switcher */}
        <div className="flex items-center gap-1 rounded-md border border-slate-200 bg-white p-0.5">
          {(Object.keys(BASEMAPS) as BasemapId[]).map((bm) => (
            <button
              key={bm}
              type="button"
              onClick={() => setBasemap(bm)}
              className={`rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                basemap === bm
                  ? 'bg-teal-700 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {BASEMAPS[bm].label}
            </button>
          ))}
        </div>

        {/* GIS Interactive Tools */}
        <div className="flex flex-wrap items-center gap-1">
          {[
            { id: 'inspect' as MapToolMode, label: 'Inspect', icon: Crosshair },
            { id: 'marker' as MapToolMode, label: 'Marker', icon: MapPin },
            { id: 'draw-boundary' as MapToolMode, label: 'Draw Boundary', icon: PenTool },
            { id: 'measure-distance' as MapToolMode, label: 'Distance', icon: Ruler },
            { id: 'measure-area' as MapToolMode, label: 'Area', icon: Square },
          ].map((item) => {
            const Icon = item.icon;
            const active = tool === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTool(item.id);
                  setDraftPoints([]);
                  setPendingMarkerCoords(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-sky-700 text-white'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setShowLayerPanel((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              showLayerPanel
                ? 'border-teal-700 bg-teal-50 text-teal-800'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Layers</span>
          </button>
        </div>
      </div>

      {/* Main Map Stage */}
      <div className={`relative w-full ${heightClass}`}>
        <div ref={containerRef} className="h-full w-full" />

        {/* Map Zoom & Fit Controls (Top-Left) */}
        <div className="pointer-events-auto absolute left-3 top-3 z-[400] flex flex-col overflow-hidden rounded-md border border-slate-200 bg-white shadow-sm">
          <button
            type="button"
            onClick={() => mapRef.current?.zoomIn()}
            aria-label="Zoom in"
            className="flex h-8 w-8 items-center justify-center border-b border-slate-200 text-slate-700 hover:bg-slate-50"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => mapRef.current?.zoomOut()}
            aria-label="Zoom out"
            className="flex h-8 w-8 items-center justify-center border-b border-slate-200 text-slate-700 hover:bg-slate-50"
          >
            <Minus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleFitBasin}
            title="Fit watershed bounds"
            aria-label="Fit watershed bounds"
            className="flex h-8 w-8 items-center justify-center text-slate-700 hover:bg-slate-50"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Active Tool Readout / Action Strip (Top-Center) */}
        {(tool !== 'inspect' || selectedPointInfo) && (
          <div className="pointer-events-auto absolute left-14 top-3 z-[400] max-w-md rounded-md border border-slate-200 bg-white/95 px-3 py-2 text-xs shadow-sm backdrop-blur-sm">
            {tool === 'inspect' && selectedPointInfo && (
              <div className="flex items-center justify-between gap-4">
                <div className="font-mono tabular-nums text-slate-800">
                  Selected: {selectedPointInfo.lat.toFixed(5)}°N, {selectedPointInfo.lng.toFixed(5)}°E · Est. Elev{' '}
                  {selectedPointInfo.estElevationM} m
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedPointInfo(null)}
                  className="text-slate-400 hover:text-slate-700"
                  aria-label="Clear point"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {tool === 'marker' && !pendingMarkerCoords && (
              <div className="text-slate-700">Click anywhere on the map to place a geo-tagged field marker.</div>
            )}

            {tool === 'marker' && pendingMarkerCoords && (
              <div className="space-y-2">
                <div className="font-mono text-[11px] text-slate-500">
                  Marker at {pendingMarkerCoords[0]}°N, {pendingMarkerCoords[1]}°E
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={markerCategory}
                    onChange={(e) => setMarkerCategory(e.target.value as MapMarkerItem['category'])}
                    className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800"
                  >
                    <option value="Observation Point">Observation Point</option>
                    <option value="Check Dam Site">Check Dam Site</option>
                    <option value="Soil Sample">Soil Sample</option>
                    <option value="Water Gauge">Water Gauge</option>
                    <option value="Erosion Hotspot">Erosion Hotspot</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Label (optional)"
                    value={markerTitleInput}
                    onChange={(e) => setMarkerTitleInput(e.target.value)}
                    className="w-36 rounded border border-slate-300 px-2 py-1 text-xs text-slate-800"
                  />
                  <button
                    type="button"
                    onClick={handleSaveMarker}
                    className="inline-flex items-center gap-1 rounded bg-teal-700 px-2.5 py-1 text-xs font-medium text-white hover:bg-teal-800"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingMarkerCoords(null)}
                    className="rounded border border-slate-200 px-2 py-1 text-xs text-slate-600 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {tool === 'measure-distance' && (
              <div className="flex items-center gap-3">
                <span className="font-mono tabular-nums text-slate-800">
                  {draftPoints.length < 2
                    ? 'Click 2+ points to measure distance'
                    : `Distance: ${draftDistanceKm.toFixed(2)} km (${Math.round(draftDistanceKm * 1000).toLocaleString()} m)`}
                </span>
                {draftPoints.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setDraftPoints([])}
                    className="inline-flex items-center gap-1 text-slate-500 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Clear
                  </button>
                )}
              </div>
            )}

            {(tool === 'measure-area' || tool === 'draw-boundary') && (
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-mono tabular-nums text-slate-800">
                  {draftPoints.length < 3
                    ? `Click vertices (${draftPoints.length}/3 min)`
                    : `Area: ${draftAreaKm2.toFixed(2)} km² (${(draftAreaKm2 * 100).toFixed(1)} ha)`}
                </span>
                {tool === 'draw-boundary' && draftPoints.length >= 3 && (
                  <button
                    type="button"
                    onClick={handleFinishPolygon}
                    className="rounded bg-teal-700 px-2 py-0.5 text-xs font-medium text-white hover:bg-teal-800"
                  >
                    Save Boundary
                  </button>
                )}
                {draftPoints.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setDraftPoints([])}
                    className="text-slate-500 hover:text-rose-600"
                  >
                    Clear
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Layer Control Drawer (Top-Right) */}
        {showLayerPanel && (
          <div className="pointer-events-auto absolute right-3 top-3 z-[400] w-60 rounded-md border border-slate-200 bg-white/95 p-3 shadow-sm backdrop-blur-sm">
            <div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-1.5">
              <span className="text-xs font-semibold text-slate-900">Map Layers</span>
              <button
                type="button"
                onClick={() => setShowLayerPanel(false)}
                className="text-slate-400 hover:text-slate-700"
                aria-label="Close layer panel"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="space-y-1.5 text-xs">
              {(
                [
                  { key: 'boundary', label: 'Watershed Boundary', swatch: '#0f766e' },
                  { key: 'rivers', label: 'River & Stream Network', swatch: '#0284c7' },
                  { key: 'waterBodies', label: 'Lakes & Reservoirs', swatch: '#0ea5e9' },
                  { key: 'agriculture', label: 'Agricultural Land', swatch: '#65a30d' },
                  { key: 'forests', label: 'Forest Coverage', swatch: '#15803d' },
                  { key: 'drainage', label: 'Drainage & Gullies', swatch: '#d97706' },
                  { key: 'contours', label: 'Elevation Contours', swatch: '#92400e' },
                  { key: 'recommendations', label: 'Conservation Sites', swatch: '#0f766e' },
                ] as Array<{ key: keyof LayerState; label: string; swatch: string }>
              ).map((item) => (
                <label
                  key={item.key}
                  className="flex cursor-pointer items-center justify-between gap-2 py-0.5 text-slate-700 hover:text-slate-900"
                >
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={layers[item.key]}
                      onChange={() => toggleLayer(item.key)}
                      className="h-3.5 w-3.5 rounded border-slate-300 accent-teal-700"
                    />
                    <span>{item.label}</span>
                  </span>
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-sm"
                    style={{ backgroundColor: item.swatch }}
                  />
                </label>
              ))}

              {/* Active Geo-Coded Raster Overlay */}
              <div className="mt-2 border-t border-slate-100 pt-2">
                <label className="flex cursor-pointer items-center justify-between gap-2 text-slate-700">
                  <span className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={layers.sceneOverlay}
                      disabled={!activeScene.hasGeoreference}
                      onChange={() => toggleLayer('sceneOverlay')}
                      className="h-3.5 w-3.5 rounded border-slate-300 accent-sky-700"
                    />
                    <span className="font-medium">Geo-Coded Raster</span>
                  </span>
                </label>
                {activeScene.hasGeoreference ? (
                  <div className="mt-1.5 space-y-1 pl-5">
                    <div className="truncate text-[11px] text-slate-500" title={activeScene.name}>
                      {activeScene.name}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-slate-500">Opacity</span>
                      <input
                        type="range"
                        min={0.15}
                        max={1}
                        step={0.05}
                        value={overlayOpacity}
                        onChange={(e) => setOverlayOpacity(Number(e.target.value))}
                        className="h-1.5 flex-1 accent-teal-700"
                      />
                      <span className="font-mono text-[11px] tabular-nums text-slate-600">
                        {Math.round(overlayOpacity * 100)}%
                      </span>
                    </div>
                  </div>
                ) : (
                  <p className="mt-1 pl-5 text-[11px] text-amber-700">
                    Active scene is ungeoreferenced; add bounds in Upload to display on map.
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Bottom-Left Live Coordinate HUD */}
        <div className="pointer-events-none absolute bottom-3 left-3 z-[400] rounded border border-slate-200 bg-white/92 px-2.5 py-1 font-mono text-[11px] tabular-nums text-slate-700 shadow-sm">
          Lat {cursorCoords[0].toFixed(5)}° · Lng {cursorCoords[1].toFixed(5)}° · Z{zoomLevel} · WGS84
        </div>
      </div>
    </div>
  );
};
