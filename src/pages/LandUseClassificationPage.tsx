import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, Cpu, Loader2, Sparkles } from 'lucide-react';
import { GeoScene, LulcClassResult, WatershedBasin } from '../types/watershed';
import { runClientSpectralPixelAnalysis } from '../utils/geospatial';
import { requestAiImageClassification } from '../services/aiService';

interface LandUseClassificationPageProps {
  basin: WatershedBasin;
  scenes: GeoScene[];
  activeScene: GeoScene;
  onSelectScene: (id: string) => void;
  onUpdateScene: (scene: GeoScene) => void;
}

type ClassificationMode = 'ai' | 'spectral' | 'baseline';

export const LandUseClassificationPage: React.FC<LandUseClassificationPageProps> = ({
  basin,
  scenes,
  activeScene,
  onSelectScene,
  onUpdateScene,
}) => {
  const [mode, setMode] = useState<ClassificationMode>(
    activeScene.aiClassification ? 'ai' : activeScene.spectralAnalysis ? 'spectral' : 'baseline'
  );
  const [compareSceneId, setCompareSceneId] = useState<string>(
    scenes.find((s) => s.id !== activeScene.id)?.id ?? activeScene.id
  );
  const [loadingAi, setLoadingAi] = useState(false);
  const [loadingSpectral, setLoadingSpectral] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleRunAi = async () => {
    setErrorMsg(null);
    setLoadingAi(true);
    try {
      const result = await requestAiImageClassification(activeScene);
      onUpdateScene({ ...activeScene, aiClassification: result });
      setMode('ai');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'AI LULC classification failed.');
    } finally {
      setLoadingAi(false);
    }
  };

  const handleRunSpectral = async () => {
    setErrorMsg(null);
    setLoadingSpectral(true);
    try {
      const spectral = await runClientSpectralPixelAnalysis(
        activeScene.previewUrl,
        activeScene.areaKm2
      );
      onUpdateScene({ ...activeScene, spectralAnalysis: spectral });
      setMode('spectral');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Pixel spectral classification failed.');
    } finally {
      setLoadingSpectral(false);
    }
  };

  let displayedClasses: LulcClassResult[] = basin.baselineLulc;
  let provenanceLabel = 'Illustrative Demo Baseline Dataset (Not Model Output)';

  if (mode === 'ai' && activeScene.aiClassification) {
    displayedClasses = activeScene.aiClassification.classes;
    provenanceLabel = `${activeScene.aiClassification.provenance} · Model: ${activeScene.aiClassification.model}`;
  } else if (mode === 'spectral' && activeScene.spectralAnalysis) {
    displayedClasses = activeScene.spectralAnalysis.classes;
    provenanceLabel = `${activeScene.spectralAnalysis.provenance} · Computed on ${activeScene.filename}`;
  }

  const compareScene = scenes.find((s) => s.id === compareSceneId);
  const compareClasses =
    compareScene?.aiClassification?.classes ??
    compareScene?.spectralAnalysis?.classes ??
    null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            AI Land Use & Land Cover (LULC) Classification
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Seven-class watershed segmentation clearly separating actual AI predictions, pixel RGB indices, and reference demo data.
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
                {s.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={loadingSpectral}
            onClick={handleRunSpectral}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50"
          >
            {loadingSpectral ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Cpu className="h-3.5 w-3.5 text-sky-700" />
            )}
            <span>Pixel RGB Classifier</span>
          </button>
          <button
            type="button"
            disabled={loadingAi}
            onClick={handleRunAi}
            className="inline-flex items-center gap-1.5 rounded-md bg-teal-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-teal-800 disabled:opacity-50"
          >
            {loadingAi ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>Run AI LULC Model</span>
          </button>
        </div>
      </div>

      {/* Explicit Provenance & Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3">
        <div className="flex items-center gap-1 rounded-md bg-slate-100 p-1">
          {(
            [
              { id: 'ai', label: 'AI Model Prediction', available: Boolean(activeScene.aiClassification) },
              { id: 'spectral', label: 'Pixel RGB Index', available: Boolean(activeScene.spectralAnalysis) },
              { id: 'baseline', label: 'Illustrative Demo Baseline', available: true },
            ] as Array<{ id: ClassificationMode; label: string; available: boolean }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              disabled={!tab.available}
              onClick={() => setMode(tab.id)}
              className={`rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                mode === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="text-xs text-slate-600">
          Active Source: <strong className="font-medium text-slate-900">{provenanceLabel}</strong>
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2.5 rounded-md border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Charts + Thematic Visual Comparison */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Visual Raster + Thematic Mask Preview */}
        <div className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-5">
          <h3 className="font-display text-sm font-semibold text-slate-900">
            Scene & Thematic Land Cover Map
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            {activeScene.name} · {activeScene.acquisitionDate}
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <div>
              <div className="mb-1 text-[11px] font-medium text-slate-500">Source Imagery</div>
              <img
                src={activeScene.previewUrl}
                alt={activeScene.name}
                referrerPolicy="no-referrer"
                className="h-44 w-full rounded border border-slate-200 object-cover"
              />
            </div>
            <div>
              <div className="mb-1 text-[11px] font-medium text-slate-500">Classified Mask</div>
              {activeScene.spectralAnalysis ? (
                <img
                  src={activeScene.spectralAnalysis.classifiedOverlayUrl}
                  alt="Thematic LULC pixel classification map"
                  className="h-44 w-full rounded border border-slate-200 bg-slate-900 object-cover"
                />
              ) : (
                <div className="flex h-44 flex-col items-center justify-center rounded border border-dashed border-slate-300 bg-slate-50 p-3 text-center text-[11px] text-slate-500">
                  <span>Run Pixel RGB Classifier to render thematic color mask</span>
                </div>
              )}
            </div>
          </div>

          {activeScene.aiClassification && (
            <div className="mt-4 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-700">
              <div className="font-semibold text-slate-900">AI Classification Summary</div>
              <p className="mt-1">{activeScene.aiClassification.summary}</p>
            </div>
          )}
        </div>

        {/* Recharts Distribution Charts */}
        <div className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-7">
          <h3 className="font-display text-sm font-semibold text-slate-900">
            Land Cover Percentage & Area Distribution
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Footprint: {activeScene.areaKm2.toFixed(1)} km² ({(activeScene.areaKm2 * 100).toFixed(0)} hectares)
          </p>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={displayedClasses}
                    dataKey="percentage"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={82}
                    paddingAngle={2}
                  >
                    {displayedClasses.map((c) => (
                      <Cell key={c.name} fill={c.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val) => `${val ?? 0}%`} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={displayedClasses}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 24, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                  <XAxis type="number" unit="%" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={96}
                    tick={{ fontSize: 11, fill: '#334155' }}
                  />
                  <Tooltip formatter={(val) => `${val ?? 0}%`} />
                  <Bar dataKey="percentage" radius={[0, 3, 3, 0]}>
                    {displayedClasses.map((c) => (
                      <Cell key={c.name} fill={c.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* 7-Class Tabular Breakdown + Multi-Date Comparison */}
      <div className="rounded-lg border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
          <h3 className="font-display text-sm font-semibold text-slate-900">
            Detailed 7-Class Area Table & Multi-Date Comparison
          </h3>
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500">Compare against:</span>
            <select
              value={compareSceneId}
              onChange={(e) => setCompareSceneId(e.target.value)}
              className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-800"
            >
              {scenes.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.acquisitionDate})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
              <tr>
                <th className="px-5 py-2.5 font-medium">LULC Category</th>
                <th className="px-4 py-2.5 text-right font-medium">Share (%)</th>
                <th className="px-4 py-2.5 text-right font-medium">Area (km²)</th>
                <th className="px-4 py-2.5 text-right font-medium">Area (ha)</th>
                <th className="px-4 py-2.5 text-right font-medium">Delta vs. Comparison</th>
                <th className="px-5 py-2.5 font-medium">Classification Notes</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayedClasses.map((item) => {
                const cmpMatch = compareClasses?.find((c) => c.name === item.name);
                const delta =
                  cmpMatch !== undefined
                    ? Number((item.percentage - cmpMatch.percentage).toFixed(1))
                    : null;
                return (
                  <tr key={item.name} className="hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <span className="inline-flex items-center gap-2 font-medium text-slate-900">
                        <span
                          className="h-3 w-3 rounded-sm"
                          style={{ backgroundColor: item.color }}
                        />
                        <span>{item.name}</span>
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-medium text-slate-900">
                      {item.percentage.toFixed(1)}%
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">
                      {item.areaKm2.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">
                      {(item.areaKm2 * 100).toFixed(0)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      {delta !== null ? (
                        <span
                          className={
                            delta > 0 ? 'text-teal-700' : delta < 0 ? 'text-amber-700' : 'text-slate-500'
                          }
                        >
                          {delta > 0 ? `+${delta}%` : `${delta}%`}
                        </span>
                      ) : (
                        <span className="text-slate-400">Classify compare scene</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {item.notes ||
                        (item.confidence
                          ? `Confidence ~${item.confidence}%`
                          : 'Computed from active raster/baseline')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
