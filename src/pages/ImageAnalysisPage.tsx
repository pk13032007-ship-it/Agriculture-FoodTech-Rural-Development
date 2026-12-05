import React, { useState } from 'react';
import { AlertCircle, Cpu, Eye, Layers, Loader2, Sparkles } from 'lucide-react';
import { GeoScene, NavPageId } from '../types/watershed';
import { runClientSpectralPixelAnalysis } from '../utils/geospatial';
import { requestAiImageClassification } from '../services/aiService';

interface ImageAnalysisPageProps {
  scenes: GeoScene[];
  activeScene: GeoScene;
  onSelectScene: (id: string) => void;
  onUpdateScene: (scene: GeoScene) => void;
  onNavigate: (page: NavPageId) => void;
}

export const ImageAnalysisPage: React.FC<ImageAnalysisPageProps> = ({
  scenes,
  activeScene,
  onSelectScene,
  onUpdateScene,
  onNavigate,
}) => {
  const [runningSpectral, setRunningSpectral] = useState(false);
  const [runningAi, setRunningAi] = useState(false);
  const [showOverlay, setShowOverlay] = useState(true);
  const [overlayAlpha, setOverlayAlpha] = useState(0.58);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleRunSpectral = async () => {
    setErrorMsg(null);
    setRunningSpectral(true);
    try {
      const spectral = await runClientSpectralPixelAnalysis(
        activeScene.previewUrl,
        activeScene.areaKm2
      );
      onUpdateScene({ ...activeScene, spectralAnalysis: spectral });
      setShowOverlay(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Spectral pixel computation failed.');
    } finally {
      setRunningSpectral(false);
    }
  };

  const handleRunAiAnalysis = async () => {
    setErrorMsg(null);
    setRunningAi(true);
    try {
      const aiResult = await requestAiImageClassification(activeScene);
      onUpdateScene({ ...activeScene, aiClassification: aiResult });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'AI remote sensing analysis failed.');
    } finally {
      setRunningAi(false);
    }
  };

  const spectral = activeScene.spectralAnalysis;
  const ai = activeScene.aiClassification;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Satellite & Aerial Image Analysis
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Inspect pixel-level vegetation, water, and barren soil indices alongside server-side Gemini AI remote sensing analysis.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={activeScene.id}
            onChange={(e) => onSelectScene(e.target.value)}
            className="rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800"
          >
            {scenes.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.acquisitionDate})
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={runningSpectral}
            onClick={handleRunSpectral}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 whitespace-nowrap hover:bg-slate-50 disabled:opacity-50"
          >
            {runningSpectral ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Cpu className="h-3.5 w-3.5 text-teal-700" />
            )}
            <span>Run Pixel Spectral Scan</span>
          </button>
          <button
            type="button"
            disabled={runningAi}
            onClick={handleRunAiAnalysis}
            className="inline-flex items-center gap-1.5 rounded-md bg-teal-700 px-3.5 py-2 text-xs font-medium text-white whitespace-nowrap hover:bg-teal-800 disabled:opacity-50"
          >
            {runningAi ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>Run AI Vision Analysis</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2.5 rounded-md border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Visual Inspection Stage + Geospatial Coordinates */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-lg border border-slate-200 bg-white p-4 lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Raster Viewport & Thematic Classification Overlay
              </h3>
              <p className="text-xs text-slate-500">
                {activeScene.sensor} · {activeScene.widthPx}×{activeScene.heightPx} px · {activeScene.provenance}
              </p>
            </div>
            {spectral && (
              <div className="flex items-center gap-3 text-xs">
                <label className="flex cursor-pointer items-center gap-1.5 text-slate-700">
                  <input
                    type="checkbox"
                    checked={showOverlay}
                    onChange={(e) => setShowOverlay(e.target.checked)}
                    className="accent-teal-700"
                  />
                  <span>Overlay Mask</span>
                </label>
                <input
                  type="range"
                  min={0.15}
                  max={0.95}
                  step={0.05}
                  value={overlayAlpha}
                  onChange={(e) => setOverlayAlpha(Number(e.target.value))}
                  className="w-20 accent-teal-700"
                />
              </div>
            )}
          </div>

          <div className="relative overflow-hidden rounded-md border border-slate-200 bg-slate-900">
            <img
              src={activeScene.previewUrl}
              alt={activeScene.name}
              referrerPolicy="no-referrer"
              className="block max-h-[430px] w-full object-contain"
            />
            {spectral && showOverlay && (
              <img
                src={spectral.classifiedOverlayUrl}
                alt="Client RGB spectral classification overlay"
                style={{ opacity: overlayAlpha }}
                className="pointer-events-none absolute inset-0 h-full w-full object-contain"
              />
            )}
          </div>

          {/* Coordinate & Extent Bar */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 font-mono text-[11px] tabular-nums text-slate-600">
            <span>
              {activeScene.centerLat !== null && activeScene.centerLng !== null
                ? `Center: ${activeScene.centerLat.toFixed(5)}°N, ${activeScene.centerLng.toFixed(5)}°E`
                : 'Coordinates: None embedded (Ungeoreferenced)'}
            </span>
            <span>CRS: {activeScene.crs}</span>
            <span>Area: {activeScene.areaKm2.toFixed(2)} km²</span>
          </div>
        </div>

        {/* Quantitative Feature Extraction Results */}
        <div className="space-y-4 lg:col-span-5">
          {/* Client Spectral Index Card */}
          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Pixel-Level Spectral Index Scan
              </h3>
              <span className="text-[11px] text-slate-500">Client RGB Index Estimate</span>
            </div>

            {spectral ? (
              <div className="mt-4 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-md bg-slate-50 p-3">
                    <div className="text-[11px] text-slate-500">Vegetation Pixels</div>
                    <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-emerald-700">
                      {spectral.vegetationPixelRatio}%
                    </div>
                  </div>
                  <div className="rounded-md bg-slate-50 p-3">
                    <div className="text-[11px] text-slate-500">Water Body Pixels</div>
                    <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-sky-700">
                      {spectral.waterPixelRatio}%
                    </div>
                  </div>
                  <div className="rounded-md bg-slate-50 p-3">
                    <div className="text-[11px] text-slate-500">Barren / Eroded Soil</div>
                    <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-amber-700">
                      {spectral.barrenPixelRatio}%
                    </div>
                  </div>
                  <div className="rounded-md bg-slate-50 p-3">
                    <div className="text-[11px] text-slate-500">Mean Excess Green (ExG)</div>
                    <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900">
                      {spectral.meanExG > 0 ? `+${spectral.meanExG}` : spectral.meanExG}
                    </div>
                  </div>
                </div>
                <div className="space-y-1.5">
                  {spectral.classes.map((c) => (
                    <div key={c.name} className="flex items-center gap-2 text-xs">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-sm"
                        style={{ backgroundColor: c.color }}
                      />
                      <span className="w-32 truncate text-slate-700">{c.name}</span>
                      <div className="h-2 flex-1 overflow-hidden rounded bg-slate-100">
                        <div
                          className="h-full"
                          style={{ width: `${Math.min(100, c.percentage)}%`, backgroundColor: c.color }}
                        />
                      </div>
                      <span className="w-12 text-right font-mono tabular-nums text-slate-900">
                        {c.percentage}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="py-6 text-center text-xs text-slate-500">
                Click <strong className="text-slate-700">Run Pixel Spectral Scan</strong> to compute Excess Green (ExG), water chromaticity, and generate a pixel-classified mask directly on this image.
              </div>
            )}
          </div>

          {/* Gemini AI Scientific Interpretation Card */}
          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                AI Remote Sensing Interpretation
              </h3>
              <span className="text-[11px] text-slate-500">
                {ai ? ai.provenance : 'Server-Side Gemini Vision'}
              </span>
            </div>

            {ai ? (
              <div className="mt-3 space-y-3 text-xs leading-relaxed text-slate-700">
                <p className="font-medium text-slate-900">{ai.summary}</p>
                <div className="space-y-2 border-t border-slate-100 pt-2.5">
                  <div>
                    <span className="font-semibold text-sky-800">Water Bodies: </span>
                    {ai.waterBodyAssessment}
                  </div>
                  <div>
                    <span className="font-semibold text-emerald-800">Vegetation & Canopy: </span>
                    {ai.vegetationAssessment}
                  </div>
                  <div>
                    <span className="font-semibold text-amber-800">Barren & Erosion Zones: </span>
                    {ai.erosionAndBarrenAssessment}
                  </div>
                </div>
                {ai.conservationPriorityAreas.length > 0 && (
                  <div className="border-t border-slate-100 pt-2.5">
                    <div className="font-semibold text-slate-900">Observed Priority Zones</div>
                    <ul className="mt-1 list-disc space-y-1 pl-4 text-slate-600">
                      {ai.conservationPriorityAreas.map((area, idx) => (
                        <li key={idx}>{area}</li>
                      ))}
                    </ul>
                  </div>
                )}
                <p className="rounded bg-slate-50 p-2.5 text-[11px] text-slate-500">
                  Methodological note: {ai.spectralLimitationsNote}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('classification')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 hover:text-teal-800"
                >
                  <Layers className="h-3.5 w-3.5" />
                  <span>Open Full 7-Class LULC Breakdown</span>
                </button>
              </div>
            ) : (
              <div className="py-6 text-center text-xs text-slate-500">
                <Eye className="mx-auto mb-2 h-5 w-5 text-slate-400" />
                Click <strong className="text-slate-700">Run AI Vision Analysis</strong> to perform semantic satellite feature extraction (water bodies, agriculture, forest, barren land, and conservation hotspots).
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
