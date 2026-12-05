import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { WatershedBasin } from '../types/watershed';
import { analyzeDemGrid } from '../utils/geospatial';

type DemLayerView = 'elevation' | 'slope' | 'flow-dir' | 'flow-acc' | 'contours';

interface WatershedAnalysisPageProps {
  basin: WatershedBasin;
}

function getElevationColor(z: number, min: number, max: number): string {
  const t = Math.max(0, Math.min(1, (z - min) / Math.max(1, max - min)));
  if (t < 0.2) return '#0ea5e9';
  if (t < 0.4) return '#10b981';
  if (t < 0.6) return '#84cc16';
  if (t < 0.8) return '#eab308';
  return '#b45309';
}

function getSlopeColor(slopeDeg: number): string {
  if (slopeDeg < 4) return '#dcfce7';
  if (slopeDeg < 9) return '#86efac';
  if (slopeDeg < 15) return '#fde047';
  if (slopeDeg < 22) return '#fb923c';
  return '#dc2626';
}

export const WatershedAnalysisPage: React.FC<WatershedAnalysisPageProps> = ({ basin }) => {
  const [layerView, setLayerView] = useState<DemLayerView>('elevation');
  const [flowThreshold, setFlowThreshold] = useState(8);
  const [contourIntervalM, setContourIntervalM] = useState(40);
  const [selectedCell, setSelectedCell] = useState<[number, number]>([7, 8]);

  const demAnalysis = useMemo(() => analyzeDemGrid(basin.demGrid), [basin.demGrid]);
  const [selR, selC] = selectedCell;
  const selElev = basin.demGrid[selR]?.[selC] ?? basin.elevationMinM;
  const selSlope = demAnalysis.slopeGrid[selR]?.[selC] ?? 0;
  const selAspect = demAnalysis.aspectGrid[selR]?.[selC] ?? 'E';
  const selFlowDir = demAnalysis.flowDirGrid[selR]?.[selC] ?? '→';
  const selFlowAcc = demAnalysis.flowAccGrid[selR]?.[selC] ?? 1;

  const channelCellCount = useMemo(() => {
    let count = 0;
    for (const row of demAnalysis.flowAccGrid) {
      for (const val of row) {
        if (val >= flowThreshold) count++;
      }
    }
    return count;
  }, [demAnalysis.flowAccGrid, flowThreshold]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            DEM & Hydrological Watershed Analysis
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Digital Elevation Model derivatives, D8 flow routing, drainage density, stream order, and contour profiling · DEM Hydrological Simulation
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1 rounded-md bg-slate-200/70 p-1">
          {(
            [
              { id: 'elevation', label: 'DEM Elevation' },
              { id: 'slope', label: 'Slope' },
              { id: 'flow-dir', label: 'Flow Direction' },
              { id: 'flow-acc', label: 'Flow Accumulation' },
              { id: 'contours', label: 'Contours' },
            ] as Array<{ id: DemLayerView; label: string }>
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setLayerView(tab.id)}
              className={`rounded px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                layerView === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Top Hydrological Metrics */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Elevation Variation</div>
          <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900">
            {basin.elevationMinM}–{basin.elevationMaxM} <span className="text-xs font-normal text-slate-500">m</span>
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            Relief: {basin.elevationMaxM - basin.elevationMinM} m
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Mean Basin Slope</div>
          <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900">
            {demAnalysis.meanSlopeDeg.toFixed(1)}°
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">Computed via DEM gradient</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Drainage Density</div>
          <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-slate-900">
            {basin.drainageDensityKmPerKm2} <span className="text-xs font-normal text-slate-500">km/km²</span>
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">Moderate-high dissection</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Max Stream Order</div>
          <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-sky-700">
            Order {basin.maxStreamOrder}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">Strahler hierarchy</div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Active Drainage Cells</div>
          <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-teal-700">
            {channelCellCount} <span className="text-xs font-normal text-slate-500">cells</span>
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">Flow acc ≥ {flowThreshold}</div>
        </div>
      </div>

      {/* Interactive DEM Matrix Stage + Cell Inspector */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Interactive 16×16 Terrain & Flow Routing Grid
              </h3>
              <p className="text-xs text-slate-500">
                Click any grid cell to inspect local elevation, slope, aspect, D8 flow vector, and upstream accumulation.
              </p>
            </div>
            {layerView === 'flow-acc' && (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-600">Channel Threshold:</span>
                <input
                  type="range"
                  min={3}
                  max={25}
                  value={flowThreshold}
                  onChange={(e) => setFlowThreshold(Number(e.target.value))}
                  className="w-24 accent-sky-700"
                />
                <span className="font-mono tabular-nums text-slate-900">{flowThreshold}</span>
              </div>
            )}
            {layerView === 'contours' && (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-600">Interval:</span>
                {[20, 40, 60].map((iv) => (
                  <button
                    key={iv}
                    type="button"
                    onClick={() => setContourIntervalM(iv)}
                    className={`rounded border px-2 py-0.5 font-mono text-xs ${
                      contourIntervalM === iv
                        ? 'border-teal-700 bg-teal-50 text-teal-800'
                        : 'border-slate-200 text-slate-600'
                    }`}
                  >
                    {iv}m
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 16x16 Interactive Raster Matrix */}
          <div
            className="grid gap-[1px] rounded border border-slate-300 bg-slate-300 p-[1px]"
            style={{ gridTemplateColumns: 'repeat(16, minmax(0, 1fr))' }}
          >
            {basin.demGrid.map((row, rIdx) =>
              row.map((elev, cIdx) => {
                const isSelected = rIdx === selR && cIdx === selC;
                const slope = demAnalysis.slopeGrid[rIdx][cIdx];
                const flowDir = demAnalysis.flowDirGrid[rIdx][cIdx];
                const flowAcc = demAnalysis.flowAccGrid[rIdx][cIdx];
                const isChannel = flowAcc >= flowThreshold;

                let bgColor = getElevationColor(elev, basin.elevationMinM, basin.elevationMaxM);
                let cellContent: string | number = '';
                let textClass = 'text-white/90';

                if (layerView === 'slope') {
                  bgColor = getSlopeColor(slope);
                  textClass = slope >= 15 ? 'text-slate-900' : 'text-slate-700';
                } else if (layerView === 'flow-dir') {
                  bgColor = isChannel ? '#0284c7' : '#e2e8f0';
                  cellContent = flowDir;
                  textClass = isChannel ? 'text-white font-bold' : 'text-slate-600';
                } else if (layerView === 'flow-acc') {
                  const ratio = Math.min(1, Math.log(flowAcc + 1) / Math.log(demAnalysis.maxFlowAcc + 1));
                  bgColor = isChannel
                    ? `rgba(2, 132, 199, ${0.45 + ratio * 0.55})`
                    : `rgba(15, 118, 110, ${0.08 + ratio * 0.25})`;
                  cellContent = isChannel ? flowAcc : '';
                  textClass = isChannel ? 'text-white font-semibold' : 'text-slate-500';
                } else if (layerView === 'contours') {
                  const band = Math.floor(elev / contourIntervalM);
                  const rightBand = Math.floor((row[cIdx + 1] ?? elev) / contourIntervalM);
                  const downBand = Math.floor((basin.demGrid[rIdx + 1]?.[cIdx] ?? elev) / contourIntervalM);
                  const isIsoline = band !== rightBand || band !== downBand;
                  bgColor = isIsoline ? '#78350f' : '#f8fafc';
                  textClass = isIsoline ? 'text-white' : 'text-slate-400';
                }

                return (
                  <button
                    key={`${rIdx}-${cIdx}`}
                    type="button"
                    onClick={() => setSelectedCell([rIdx, cIdx])}
                    title={`Row ${rIdx + 1}, Col ${cIdx + 1}: ${elev}m | Slope ${slope}° | Flow ${flowDir} (Acc: ${flowAcc})`}
                    style={{ backgroundColor: bgColor }}
                    className={`flex aspect-square items-center justify-center font-mono text-[9px] leading-none transition-transform ${textClass} ${
                      isSelected ? 'z-10 ring-2 ring-slate-950 ring-offset-1' : 'hover:opacity-85'
                    }`}
                  >
                    {cellContent}
                  </button>
                );
              })
            )}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>West Ridge (Upland Headwaters) → East Outlet (Valley Reservoir)</span>
            <span className="font-mono">
              Selected Cell [{selR + 1}, {selC + 1}]: {selElev} m · {selSlope}° · {selAspect} ({selFlowDir}) · Acc {selFlowAcc}
            </span>
          </div>
        </div>

        {/* Cell Telemetry + Longitudinal Elevation Profile */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Longitudinal Elevation Cross-Section
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              West-to-East transect across watershed centerline (meters ASL)
            </p>
            <div className="mt-3 h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={demAnalysis.elevationProfile}
                  margin={{ top: 6, right: 8, left: -12, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="distanceKm" unit=" km" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis
                    domain={['dataMin - 20', 'dataMax + 20']}
                    tick={{ fontSize: 11, fill: '#64748b' }}
                  />
                  <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '6px' }} />
                  <Area
                    type="monotone"
                    dataKey="elevationM"
                    name="Elevation (m)"
                    stroke="#0f766e"
                    fill="#0f766e"
                    fillOpacity={0.2}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Inspected Terrain Cell Parameters
            </h3>
            <dl className="mt-3 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded bg-slate-50 p-2.5">
                <dt className="text-slate-500">Elevation (DEM)</dt>
                <dd className="mt-0.5 font-mono text-base font-semibold tabular-nums text-slate-900">
                  {selElev} m
                </dd>
              </div>
              <div className="rounded bg-slate-50 p-2.5">
                <dt className="text-slate-500">Local Slope</dt>
                <dd className="mt-0.5 font-mono text-base font-semibold tabular-nums text-slate-900">
                  {selSlope.toFixed(1)}°
                </dd>
              </div>
              <div className="rounded bg-slate-50 p-2.5">
                <dt className="text-slate-500">Aspect / D8 Flow</dt>
                <dd className="mt-0.5 font-mono text-base font-semibold text-teal-800">
                  {selAspect} ({selFlowDir})
                </dd>
              </div>
              <div className="rounded bg-slate-50 p-2.5">
                <dt className="text-slate-500">Flow Accumulation</dt>
                <dd className="mt-0.5 font-mono text-base font-semibold tabular-nums text-sky-700">
                  {selFlowAcc} upstream cells
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      {/* Slope Distribution & Aspect Rose Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <h3 className="font-display text-sm font-semibold text-slate-900">
            Slope Gradient Distribution
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Share of catchment cells by slope steepness (derived from DEM grid)
          </p>
          <div className="mt-4 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={demAnalysis.slopeDistribution}
                margin={{ top: 6, right: 12, left: -18, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="range" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis unit="%" tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip formatter={(val) => `${val ?? 0}%`} />
                <Bar dataKey="percentage" name="Area %" fill="#0f766e" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <h3 className="font-display text-sm font-semibold text-slate-900">
            Slope Aspect Compass Distribution
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Dominant hillslope drainage orientation across 8 azimuth directions (%)
          </p>
          <div className="mt-4 h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={demAnalysis.aspectDistribution}>
                <PolarGrid stroke="#cbd5e1" />
                <PolarAngleAxis dataKey="direction" tick={{ fontSize: 11, fill: '#334155' }} />
                <Radar
                  name="Aspect %"
                  dataKey="percentage"
                  stroke="#0284c7"
                  fill="#0284c7"
                  fillOpacity={0.28}
                />
                <Tooltip formatter={(val) => `${val ?? 0}%`} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
