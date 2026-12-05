import React, { useRef, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertCircle, GitCompare, Loader2, Sparkles, Upload } from 'lucide-react';
import { ChangeDetectionReport, GeoScene } from '../types/watershed';
import { parseUploadedGeoFile, runClientSpectralPixelAnalysis } from '../utils/geospatial';
import { requestAiChangeDetection } from '../services/aiService';

interface ChangeDetectionPageProps {
  scenes: GeoScene[];
  onAddScene: (scene: GeoScene) => void;
  changeReport: ChangeDetectionReport | null;
  onSetChangeReport: (report: ChangeDetectionReport) => void;
}

export const ChangeDetectionPage: React.FC<ChangeDetectionPageProps> = ({
  scenes,
  onAddScene,
  changeReport,
  onSetChangeReport,
}) => {
  const [beforeId, setBeforeId] = useState<string>(scenes[0]?.id ?? '');
  const [afterId, setAfterId] = useState<string>(scenes[1]?.id ?? scenes[0]?.id ?? '');
  const [sliderPos, setSliderPos] = useState<number>(50);
  const [runningAi, setRunningAi] = useState(false);
  const [runningPixel, setRunningPixel] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const beforeFileRef = useRef<HTMLInputElement | null>(null);
  const afterFileRef = useRef<HTMLInputElement | null>(null);

  const beforeScene = scenes.find((s) => s.id === beforeId) ?? scenes[0];
  const afterScene = scenes.find((s) => s.id === afterId) ?? scenes[1] ?? scenes[0];

  const handleQuickUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    slot: 'before' | 'after'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    try {
      const parsed = await parseUploadedGeoFile(file);
      onAddScene(parsed);
      if (slot === 'before') setBeforeId(parsed.id);
      else setAfterId(parsed.id);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load comparison image.');
    }
    e.target.value = '';
  };

  const handleRunPixelDelta = async () => {
    if (!beforeScene || !afterScene) return;
    setErrorMsg(null);
    setRunningPixel(true);
    try {
      const [specA, specB] = await Promise.all([
        runClientSpectralPixelAnalysis(beforeScene.previewUrl, beforeScene.areaKm2),
        runClientSpectralPixelAnalysis(afterScene.previewUrl, afterScene.areaKm2),
      ]);
      const getPct = (arr: typeof specA.classes, name: string) =>
        arr.find((c) => c.name === name)?.percentage ?? 0;

      const forestDelta = Number((getPct(specB.classes, 'Forest') - getPct(specA.classes, 'Forest')).toFixed(1));
      const waterDelta = Number((getPct(specB.classes, 'Water Bodies') - getPct(specA.classes, 'Water Bodies')).toFixed(1));
      const agriDelta = Number(
        (getPct(specB.classes, 'Agricultural Land') - getPct(specA.classes, 'Agricultural Land')).toFixed(1)
      );
      const barrenDelta = Number((getPct(specB.classes, 'Barren Land') - getPct(specA.classes, 'Barren Land')).toFixed(1));
      const urbanDelta = Number((getPct(specB.classes, 'Built-up Areas') - getPct(specA.classes, 'Built-up Areas')).toFixed(1));
      const vegDelta = Number((specB.vegetationPixelRatio - specA.vegetationPixelRatio).toFixed(1));

      const report: ChangeDetectionReport = {
        id: `cd-pixel-${Date.now()}`,
        beforeSceneId: beforeScene.id,
        afterSceneId: afterScene.id,
        beforeDate: beforeScene.acquisitionDate,
        afterDate: afterScene.acquisitionDate,
        provenance: 'Client RGB Index Estimate',
        analyzedAt: new Date().toISOString(),
        executiveSummary: `Deterministic RGB pixel comparison between ${beforeScene.acquisitionDate} and ${afterScene.acquisitionDate} detected a ${vegDelta >= 0 ? '+' : ''}${vegDelta}% shift in vegetative pixels, ${waterDelta >= 0 ? '+' : ''}${waterDelta}% in water surfaces, and ${urbanDelta >= 0 ? '+' : ''}${urbanDelta}% in neutral impervious/built-up surfaces.`,
        overallSeverity: Math.abs(waterDelta) > 4 || barrenDelta > 4 || forestDelta < -4 ? 'High' : 'Moderate',
        metrics: {
          vegetationChangePct: vegDelta,
          waterBodyChangePct: waterDelta,
          agriculturalChangePct: agriDelta,
          deforestationPct: Math.max(0, Number((-forestDelta).toFixed(1))),
          landDegradationPct: Math.max(0, barrenDelta),
          urbanExpansionPct: Math.max(0, urbanDelta),
        },
        keyFindings: [
          `Forest pixel share shifted by ${forestDelta >= 0 ? '+' : ''}${forestDelta} percentage points.`,
          `Surface water pixels changed by ${waterDelta >= 0 ? '+' : ''}${waterDelta} percentage points.`,
          `Exposed barren/ochre soil share changed by ${barrenDelta >= 0 ? '+' : ''}${barrenDelta} percentage points.`,
          `Built-up / bright neutral surface share shifted by ${urbanDelta >= 0 ? '+' : ''}${urbanDelta} percentage points.`,
        ],
        mitigationActions: [
          'Verify shoreline contraction and sedimentation using field bathymetry and historical gauge data.',
          'Prioritize upland canopy restoration and gully stabilization where barren soil pixels increased.',
          'Implement stormwater recharge structures along expanding peri-urban drainage fringes.',
        ],
      };
      onSetChangeReport(report);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Pixel change computation failed.');
    } finally {
      setRunningPixel(false);
    }
  };

  const handleRunAiChangeDetection = async () => {
    if (!beforeScene || !afterScene) return;
    setErrorMsg(null);
    setRunningAi(true);
    try {
      const report = await requestAiChangeDetection(beforeScene, afterScene);
      onSetChangeReport(report);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'AI change detection failed.');
    } finally {
      setRunningAi(false);
    }
  };

  const chartData = changeReport
    ? [
        { label: 'Vegetation', delta: changeReport.metrics.vegetationChangePct },
        { label: 'Water Bodies', delta: changeReport.metrics.waterBodyChangePct },
        { label: 'Agriculture', delta: changeReport.metrics.agriculturalChangePct },
        { label: 'Deforestation', delta: -Math.abs(changeReport.metrics.deforestationPct) },
        { label: 'Degradation', delta: changeReport.metrics.landDegradationPct },
        { label: 'Urban Growth', delta: changeReport.metrics.urbanExpansionPct },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Multi-Temporal Change Detection
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Compare two satellite or aerial scenes from different dates to quantify canopy loss, water shrinkage, agricultural shifts, and urban expansion.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={runningPixel}
            onClick={handleRunPixelDelta}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50 disabled:opacity-50"
          >
            {runningPixel ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <GitCompare className="h-3.5 w-3.5 text-sky-700" />
            )}
            <span>Compute Pixel Delta</span>
          </button>
          <button
            type="button"
            disabled={runningAi}
            onClick={handleRunAiChangeDetection}
            className="inline-flex items-center gap-1.5 rounded-md bg-teal-700 px-3.5 py-2 text-xs font-medium text-white hover:bg-teal-800 disabled:opacity-50"
          >
            {runningAi ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>Run AI Change Analysis</span>
          </button>
        </div>
      </div>

      {/* Scene Pair Selection & Direct Upload */}
      <div className="grid grid-cols-1 gap-4 rounded-lg border border-slate-200 bg-white p-4 md:grid-cols-2">
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-700">
            <span>Before Image (Baseline Date)</span>
            <input
              ref={beforeFileRef}
              type="file"
              accept=".tif,.tiff,.jpg,.jpeg,.png,.webp"
              onChange={(e) => void handleQuickUpload(e, 'before')}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => beforeFileRef.current?.click()}
              className="inline-flex items-center gap-1 text-teal-700 hover:text-teal-800"
            >
              <Upload className="h-3 w-3" />
              <span>Upload Before</span>
            </button>
          </div>
          <select
            value={beforeId}
            onChange={(e) => setBeforeId(e.target.value)}
            className="mt-1.5 w-full rounded-md border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-900"
          >
            {scenes.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.acquisitionDate})
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-700">
            <span>After Image (Comparison Date)</span>
            <input
              ref={afterFileRef}
              type="file"
              accept=".tif,.tiff,.jpg,.jpeg,.png,.webp"
              onChange={(e) => void handleQuickUpload(e, 'after')}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => afterFileRef.current?.click()}
              className="inline-flex items-center gap-1 text-sky-700 hover:text-sky-800"
            >
              <Upload className="h-3 w-3" />
              <span>Upload After</span>
            </button>
          </div>
          <select
            value={afterId}
            onChange={(e) => setAfterId(e.target.value)}
            className="mt-1.5 w-full rounded-md border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-900"
          >
            {scenes.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.acquisitionDate})
              </option>
            ))}
          </select>
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2.5 rounded-md border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Interactive Before / After Comparison Slider */}
      {beforeScene && afterScene && (
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Before & After Swipe Comparator
              </h3>
              <p className="text-xs text-slate-500">
                Drag slider left or right to visually inspect forest thinning, reservoir contraction, and urban expansion.
              </p>
            </div>
            <div className="font-mono text-xs tabular-nums text-slate-600">
              {beforeScene.acquisitionDate} vs. {afterScene.acquisitionDate} · Split {sliderPos}%
            </div>
          </div>

          <div className="relative mx-auto aspect-[4/3] max-h-[500px] w-full overflow-hidden rounded-md border border-slate-200 bg-slate-900 select-none">
            {/* After image (base full layer) */}
            <img
              src={afterScene.previewUrl}
              alt={`After: ${afterScene.name}`}
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover"
            />

            {/* Before image (clipped by slider percentage) */}
            <div
              className="absolute inset-0 overflow-hidden"
              style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
            >
              <img
                src={beforeScene.previewUrl}
                alt={`Before: ${beforeScene.name}`}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>

            {/* Vertical Divider Handle */}
            <div
              className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow"
              style={{ left: `${sliderPos}%` }}
            >
              <div className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-white bg-teal-700 font-mono text-xs font-bold text-white shadow-md">
                ↔
              </div>
            </div>

            {/* Clean Label Overlays with Scrim */}
            <div className="pointer-events-none absolute left-3 top-3 rounded bg-slate-900/75 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-xs">
              Before · {beforeScene.acquisitionDate}
            </div>
            <div className="pointer-events-none absolute right-3 top-3 rounded bg-slate-900/75 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-xs">
              After · {afterScene.acquisitionDate}
            </div>

            {/* Full-area accessible range input overlay */}
            <input
              type="range"
              min={2}
              max={98}
              value={sliderPos}
              aria-label="Before and after image comparison slider"
              onChange={(e) => setSliderPos(Number(e.target.value))}
              className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
            />
          </div>
        </div>
      )}

      {/* Change Detection Report Charts & Findings */}
      {changeReport ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-6">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Detected Land Cover Deltas (%)
              </h3>
              <span className="font-mono text-[11px] text-slate-500">{changeReport.provenance}</span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Severity: <strong className="text-slate-900">{changeReport.overallSeverity}</strong> ·{' '}
              {changeReport.beforeDate} → {changeReport.afterDate}
            </p>
            <div className="mt-4 h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 12, left: -14, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
                  <YAxis unit="%" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <ReferenceLine y={0} stroke="#64748b" />
                  <Tooltip
                    formatter={(val) => {
                      const n = Number(val ?? 0);
                      return `${n > 0 ? '+' : ''}${n}%`;
                    }}
                  />
                  <Bar dataKey="delta" name="Change (pp)" radius={[3, 3, 0, 0]}>
                    {chartData.map((d) => (
                      <Cell
                        key={d.label}
                        fill={
                          d.label === 'Vegetation' || d.label === 'Water Bodies'
                            ? d.delta >= 0
                              ? '#15803d'
                              : '#d97706'
                            : d.label === 'Deforestation'
                              ? '#dc2626'
                              : '#0284c7'
                        }
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-6">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Change Detection Report Summary
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-700">
              {changeReport.executiveSummary}
            </p>

            <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
              <div>
                <div className="text-xs font-semibold text-slate-900">Key Findings</div>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-slate-600">
                  {changeReport.keyFindings.map((f, i) => (
                    <li key={i}>{f}</li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-900">Recommended Follow-up</div>
                <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-slate-600">
                  {changeReport.mitigationActions.map((m, i) => (
                    <li key={i}>{m}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center text-xs text-slate-500">
          Select your Before and After scenes above, then click <strong className="text-slate-800">Compute Pixel Delta</strong> or{' '}
          <strong className="text-slate-800">Run AI Change Analysis</strong> to generate a multi-temporal change report.
        </div>
      )}
    </div>
  );
};
