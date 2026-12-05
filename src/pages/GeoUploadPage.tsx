import React, { useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, FileCode, Map as MapIcon, ScanSearch, Upload } from 'lucide-react';
import { GeoBounds, GeoScene, NavPageId, WatershedBasin } from '../types/watershed';
import { calculateBoundsAreaKm2, parseUploadedGeoFile } from '../utils/geospatial';

interface GeoUploadPageProps {
  scenes: GeoScene[];
  activeScene: GeoScene;
  activeBasin: WatershedBasin;
  onAddScene: (scene: GeoScene) => void;
  onUpdateScene: (scene: GeoScene) => void;
  onSelectScene: (id: string) => void;
  onNavigate: (page: NavPageId) => void;
}

export const GeoUploadPage: React.FC<GeoUploadPageProps> = ({
  scenes,
  activeScene,
  activeBasin,
  onAddScene,
  onUpdateScene,
  onSelectScene,
  onNavigate,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const worldFileRef = useRef<HTMLInputElement | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [worldFileText, setWorldFileText] = useState<string | null>(null);
  const [worldFileName, setWorldFileName] = useState<string | null>(null);

  // Manual georeferencing form for ungeoreferenced scenes
  const [manualSouth, setManualSouth] = useState(String(activeBasin.bounds.south));
  const [manualNorth, setManualNorth] = useState(String(activeBasin.bounds.north));
  const [manualWest, setManualWest] = useState(String(activeBasin.bounds.west));
  const [manualEast, setManualEast] = useState(String(activeBasin.bounds.east));

  const handleWorldFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const wf = e.target.files?.[0];
    if (!wf) return;
    const text = await wf.text();
    setWorldFileText(text);
    setWorldFileName(wf.name);
  };

  const processFile = async (file: File) => {
    setErrorMsg(null);
    setStatusMsg(null);

    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    const supported = ['tif', 'tiff', 'jpg', 'jpeg', 'png', 'webp'];
    if (!supported.includes(ext)) {
      setErrorMsg(
        `Unsupported file format (.${ext}). Please upload GeoTIFF (.tif/.tiff), geotagged JPEG, PNG, or WebP satellite/drone imagery.`
      );
      return;
    }
    if (file.size > 45 * 1024 * 1024) {
      setErrorMsg('File exceeds the 45 MB browser processing limit. Export a tiled or downsampled GeoTIFF/raster.');
      return;
    }

    setParsing(true);
    try {
      const parsed = await parseUploadedGeoFile(file, worldFileText);
      onAddScene(parsed);
      onSelectScene(parsed.id);
      setStatusMsg(
        parsed.hasGeoreference
          ? `Loaded "${parsed.filename}" with verified geospatial metadata (${parsed.crs}). Ready for map overlay and AI analysis.`
          : `Loaded "${parsed.filename}" in pixel space. No embedded GPS/GeoTIFF coordinates were found; you can analyze land cover directly or supply ground-control bounds below.`
      );
      setWorldFileText(null);
      setWorldFileName(null);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Unable to parse geospatial raster metadata. Verify the file is a valid GeoTIFF or image.'
      );
    } finally {
      setParsing(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) void processFile(f);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f) void processFile(f);
  };

  const handleApplyManualBounds = (e: React.FormEvent) => {
    e.preventDefault();
    const s = Number(manualSouth);
    const n = Number(manualNorth);
    const w = Number(manualWest);
    const east = Number(manualEast);

    if (
      [s, n, w, east].some((v) => Number.isNaN(v)) ||
      s < -90 ||
      n > 90 ||
      w < -180 ||
      east > 180 ||
      n <= s ||
      east <= w
    ) {
      setErrorMsg('Invalid WGS84 bounding box. Ensure North > South (-90 to 90) and East > West (-180 to 180).');
      return;
    }

    const bounds: GeoBounds = { south: s, north: n, west: w, east };
    const updated: GeoScene = {
      ...activeScene,
      hasGeoreference: true,
      bounds,
      centerLat: Number(((s + n) / 2).toFixed(5)),
      centerLng: Number(((w + east) / 2).toFixed(5)),
      crs: 'EPSG:4326 (User-Defined GCP Bounds)',
      provenance: 'User-Defined Bounds',
      areaKm2: calculateBoundsAreaKm2(bounds),
      georeferenceNotes:
        'Manually georeferenced by user using WGS84 bounding coordinates for Leaflet map overlay.',
    };
    onUpdateScene(updated);
    setErrorMsg(null);
    setStatusMsg(`Applied user-defined WGS84 bounds to "${activeScene.name}". You can now view it on the GIS Map.`);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Geo-Coded Satellite & Drone Imagery Upload
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Ingest GeoTIFF (.tif/.tiff), GPS-tagged drone orthophotos, or rasters with companion world files (.tfw/.jgw/.pgw).
        </p>
      </div>

      {/* Upload Dropzone & Companion World File */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-8 text-center transition-colors ${
              isDragging
                ? 'border-teal-600 bg-teal-50/50'
                : 'border-slate-300 bg-white hover:border-slate-400'
            }`}
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
              <Upload className="h-6 w-6" />
            </div>
            <h3 className="mt-3 font-display text-base font-semibold text-slate-900">
              Drop GeoTIFF or Aerial Imagery Here
            </h3>
            <p className="mt-1 max-w-md text-xs text-slate-500">
              Extracts real GeoKeys, EPSG projections (WGS84, Web Mercator, UTM), ModelTiepoint bounds, and EXIF GPS coordinates directly in the browser.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
              <input
                ref={fileInputRef}
                type="file"
                accept=".tif,.tiff,.jpg,.jpeg,.png,.webp,image/tiff,image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                disabled={parsing}
                onClick={() => fileInputRef.current?.click()}
                className="rounded-md bg-teal-700 px-4 py-2 text-xs font-medium text-white hover:bg-teal-800 disabled:opacity-50"
              >
                {parsing ? 'Parsing Geospatial Headers...' : 'Select Raster File'}
              </button>

              <input
                ref={worldFileRef}
                type="file"
                accept=".tfw,.jgw,.pgw,.wld,.txt"
                onChange={handleWorldFileSelect}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => worldFileRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <FileCode className="h-3.5 w-3.5" />
                <span>{worldFileName ? `World File: ${worldFileName}` : 'Attach World File (.tfw/.jgw)'}</span>
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="mt-4 flex items-start gap-2.5 rounded-md border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {statusMsg && (
            <div className="mt-4 flex items-start gap-2.5 rounded-md border border-teal-200 bg-teal-50 p-3.5 text-xs text-teal-900">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
              <span>{statusMsg}</span>
            </div>
          )}

          {/* Geospatial Integrity Policy */}
          <div className="mt-4 rounded-lg border border-slate-200 bg-white p-4 text-xs text-slate-600">
            <div className="font-semibold text-slate-900">Coordinate Integrity & Metadata Policy</div>
            <p className="mt-1 leading-relaxed">
              Ordinary JPEG or PNG images do not embed geographic coordinates unless captured with GPS EXIF headers (e.g., drone orthophotos) or paired with a geospatial world file. GeoWatershed AI inspects actual TIFF GeoKeys and EXIF GPS tags and never fabricates map coordinates for ungeoreferenced files.
            </p>
          </div>
        </div>

        {/* Active Scene Geospatial Metadata Inspector */}
        <div className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Active Scene Metadata
            </h3>
            <span className="font-mono text-[11px] text-slate-500">{activeScene.provenance}</span>
          </div>

          <div className="mt-3 overflow-hidden rounded-md border border-slate-200 bg-slate-100">
            <img
              src={activeScene.previewUrl}
              alt={activeScene.name}
              referrerPolicy="no-referrer"
              className="h-44 w-full object-cover"
            />
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
            <div>
              <dt className="text-slate-500">Filename</dt>
              <dd className="truncate font-mono font-medium text-slate-900" title={activeScene.filename}>
                {activeScene.filename}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Coordinate System</dt>
              <dd className="font-mono font-medium text-slate-900">{activeScene.crs}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Dimensions & Bands</dt>
              <dd className="font-mono tabular-nums text-slate-900">
                {activeScene.widthPx} × {activeScene.heightPx} px · {activeScene.bands}B
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">Estimated Footprint</dt>
              <dd className="font-mono tabular-nums text-slate-900">
                {activeScene.areaKm2.toFixed(2)} km²
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-slate-500">Bounding Box (WGS84)</dt>
              <dd className="font-mono tabular-nums text-slate-900">
                {activeScene.bounds
                  ? `S ${activeScene.bounds.south.toFixed(4)}°, W ${activeScene.bounds.west.toFixed(4)}° → N ${activeScene.bounds.north.toFixed(4)}°, E ${activeScene.bounds.east.toFixed(4)}°`
                  : 'Not georeferenced (pixel space only)'}
              </dd>
            </div>
          </dl>

          <p className="mt-3 text-xs leading-relaxed text-slate-600">{activeScene.georeferenceNotes}</p>

          {/* Optional Manual Georeferencing Form when image lacks bounds */}
          {!activeScene.hasGeoreference && (
            <form onSubmit={handleApplyManualBounds} className="mt-4 border-t border-slate-200 pt-3">
              <div className="text-xs font-semibold text-slate-900">
                Optional: Define Ground-Control Bounds (WGS84)
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <label className="text-[11px] text-slate-600">
                  South Lat
                  <input
                    type="number"
                    step="0.0001"
                    value={manualSouth}
                    onChange={(e) => setManualSouth(e.target.value)}
                    className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 font-mono text-xs"
                  />
                </label>
                <label className="text-[11px] text-slate-600">
                  North Lat
                  <input
                    type="number"
                    step="0.0001"
                    value={manualNorth}
                    onChange={(e) => setManualNorth(e.target.value)}
                    className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 font-mono text-xs"
                  />
                </label>
                <label className="text-[11px] text-slate-600">
                  West Lng
                  <input
                    type="number"
                    step="0.0001"
                    value={manualWest}
                    onChange={(e) => setManualWest(e.target.value)}
                    className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 font-mono text-xs"
                  />
                </label>
                <label className="text-[11px] text-slate-600">
                  East Lng
                  <input
                    type="number"
                    step="0.0001"
                    value={manualEast}
                    onChange={(e) => setManualEast(e.target.value)}
                    className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 font-mono text-xs"
                  />
                </label>
              </div>
              <button
                type="submit"
                className="mt-2.5 w-full rounded-md bg-sky-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-800"
              >
                Apply User-Defined Bounds
              </button>
            </form>
          )}

          <div className="mt-4 flex gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => onNavigate('analysis')}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md bg-teal-700 px-3 py-2 text-xs font-medium text-white hover:bg-teal-800"
            >
              <ScanSearch className="h-3.5 w-3.5" />
              <span>Analyze Scene</span>
            </button>
            <button
              type="button"
              disabled={!activeScene.hasGeoreference}
              onClick={() => onNavigate('map')}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-40"
            >
              <MapIcon className="h-3.5 w-3.5" />
              <span>View on Map</span>
            </button>
          </div>
        </div>
      </div>

      {/* Loaded & Demo Scene Catalog */}
      <section className="rounded-lg border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <h3 className="font-display text-sm font-semibold text-slate-900">
            Imagery Catalog ({scenes.length} Scenes)
          </h3>
          <span className="text-xs text-slate-500">Select any scene to inspect, overlay, or classify</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th className="px-5 py-2.5 font-medium">Scene</th>
                <th className="px-4 py-2.5 font-medium">Date</th>
                <th className="px-4 py-2.5 font-medium">Georeference / Provenance</th>
                <th className="px-4 py-2.5 text-right font-medium">Area (km²)</th>
                <th className="px-5 py-2.5 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {scenes.map((scene) => {
                const isSelected = scene.id === activeScene.id;
                return (
                  <tr
                    key={scene.id}
                    className={isSelected ? 'bg-teal-50/40' : 'hover:bg-slate-50'}
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={scene.previewUrl}
                          alt={scene.name}
                          referrerPolicy="no-referrer"
                          className="h-10 w-14 rounded border border-slate-200 object-cover"
                        />
                        <div>
                          <div className="font-medium text-slate-900">{scene.name}</div>
                          <div className="font-mono text-[11px] text-slate-500">{scene.filename}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-slate-700">
                      {scene.acquisitionDate}
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-slate-900">{scene.provenance}</div>
                      <div className="font-mono text-[11px] text-slate-500">{scene.crs}</div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">
                      {scene.areaKm2.toFixed(1)}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onSelectScene(scene.id)}
                        className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                          isSelected
                            ? 'bg-teal-700 text-white'
                            : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {isSelected ? 'Active Scene' : 'Select'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
