import React, { useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowUpRight,
  Layers,
  Map as MapIcon,
  ScanSearch,
  Sparkles,
  Upload,
} from 'lucide-react';
import {
  DrawnPolygonItem,
  GeoScene,
  LulcClassResult,
  MapMarkerItem,
  NavPageId,
  WatershedBasin,
  WatershedRecommendation,
} from '../types/watershed';
import { InteractiveGisMap } from '../components/InteractiveGisMap';

type HydroChartTab = 'rainfall' | 'moisture' | 'groundwater';
type PriorityFilter = 'All' | 'HighPriority';

interface DashboardPageProps {
  basin: WatershedBasin;
  activeScene: GeoScene;
  activeLulc: LulcClassResult[];
  lulcProvenance: string;
  markers: MapMarkerItem[];
  drawnPolygons: DrawnPolygonItem[];
  recommendations: WatershedRecommendation[];
  onAddMarker: (m: MapMarkerItem) => void;
  onAddDrawnPolygon: (p: DrawnPolygonItem) => void;
  onNavigate: (page: NavPageId) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  basin,
  activeScene,
  activeLulc,
  lulcProvenance,
  markers,
  drawnPolygons,
  recommendations,
  onAddMarker,
  onAddDrawnPolygon,
  onNavigate,
}) => {
  const [hydroTab, setHydroTab] = useState<HydroChartTab>('rainfall');
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('All');

  const highPriorityRecs = recommendations.filter((r) => r.priority === 'High').length;
  const waterAreaKm2 = (basin.waterBodyCoveragePct / 100) * basin.totalAreaKm2;
  const conservationPct = (basin.conservationAreaKm2 / basin.totalAreaKm2) * 100;

  // Radial gauge math for Watershed Health Score (0-100)
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const healthOffset = circumference - (basin.watershedHealthScore / 100) * circumference;

  const filteredSubBasins =
    priorityFilter === 'All'
      ? basin.subBasins
      : basin.subBasins.filter(
          (sb) => sb.conservationPriority === 'Critical' || sb.conservationPriority === 'High'
        );

  return (
    <div className="space-y-6">
      {/* Compact Editorial Basin Heading + Quick Workflow Bar */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-teal-800">
            {basin.region} · {basin.provenance}
          </div>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {basin.name}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onNavigate('upload')}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 whitespace-nowrap transition-colors hover:bg-slate-50"
          >
            <Upload className="h-3.5 w-3.5 text-teal-700" />
            <span>Upload Imagery</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('analysis')}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 whitespace-nowrap transition-colors hover:bg-slate-50"
          >
            <ScanSearch className="h-3.5 w-3.5 text-sky-700" />
            <span>Analyze Scene</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('recommendations')}
            className="inline-flex items-center gap-1.5 rounded-md bg-sky-700 px-3.5 py-2 text-xs font-medium text-white whitespace-nowrap transition-colors hover:bg-sky-800"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>AI Conservation Plan</span>
          </button>
        </div>
      </div>

      {/* HERO COMMAND STAGE: Dominant Interactive GIS Map (8 cols) + Executive Hydrological Dossier (4 cols) */}
      <section className="grid grid-cols-1 items-stretch gap-5 xl:grid-cols-12">
        <div className="flex flex-col xl:col-span-8">
          <InteractiveGisMap
            basin={basin}
            activeScene={activeScene}
            markers={markers}
            drawnPolygons={drawnPolygons}
            recommendations={recommendations}
            onAddMarker={onAddMarker}
            onAddDrawnPolygon={onAddDrawnPolygon}
            compact
            heightClass="h-[480px]"
          />
        </div>

        {/* Executive Hydrological Health Dossier Panel */}
        <aside className="relative flex flex-col justify-between overflow-hidden rounded-lg bg-[#0D2E32] p-6 text-slate-100 xl:col-span-4">
          {/* Subtle Topographic Contour Background Artwork */}
          <svg
            aria-hidden="true"
            viewBox="0 0 360 440"
            className="pointer-events-none absolute -right-12 -top-12 h-80 w-80 opacity-[0.07]"
            fill="none"
          >
            <circle cx="220" cy="140" r="65" stroke="#5EEAD4" strokeWidth="1.5" />
            <circle cx="220" cy="140" r="105" stroke="#5EEAD4" strokeWidth="1.5" />
            <circle cx="220" cy="140" r="145" stroke="#38BDF8" strokeWidth="1.5" />
            <circle cx="220" cy="140" r="185" stroke="#38BDF8" strokeWidth="1.2" />
          </svg>

          <div className="relative z-10 space-y-5">
            {/* Watershed Health Radial Score */}
            <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-5">
              <div>
                <div className="text-xs font-medium text-teal-200/80">
                  Watershed Health Score
                </div>
                <div className="mt-1 font-display text-xl font-semibold text-white">
                  {basin.watershedHealthScore >= 75
                    ? 'Stable Catchment'
                    : basin.watershedHealthScore >= 60
                      ? 'Moderate Stress'
                      : 'Critical Priority'}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">
                  Composite of canopy cover, surface water, soil moisture, and erosion risk.
                </p>
              </div>

              <div className="relative h-24 w-24 shrink-0">
                <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                  <circle
                    cx="50"
                    cy="50"
                    r={radius}
                    fill="none"
                    stroke="rgba(255,255,255,0.12)"
                    strokeWidth="7"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r={radius}
                    fill="none"
                    stroke="#2DD4BF"
                    strokeWidth="7"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={healthOffset}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-mono text-2xl font-bold tabular-nums text-white">
                    {basin.watershedHealthScore}
                  </span>
                  <span className="font-mono text-[10px] text-teal-200/75">/ 100</span>
                </div>
              </div>
            </div>

            {/* Key Spatial Coordinates & Relief */}
            <div className="grid grid-cols-2 gap-4 border-b border-white/10 pb-5 text-xs">
              <div>
                <div className="text-slate-400">Basin Footprint</div>
                <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-white">
                  {basin.totalAreaKm2.toFixed(1)}{' '}
                  <span className="text-xs font-normal text-slate-400">km²</span>
                </div>
              </div>
              <div>
                <div className="text-slate-400">Elevation Relief</div>
                <div className="mt-1 font-mono text-lg font-semibold tabular-nums text-white">
                  {basin.elevationMinM}–{basin.elevationMaxM}{' '}
                  <span className="text-xs font-normal text-slate-400">m</span>
                </div>
              </div>
              <div>
                <div className="text-slate-400">Drainage Density</div>
                <div className="mt-1 font-mono text-sm font-medium tabular-nums text-teal-200">
                  {basin.drainageDensityKmPerKm2} km/km² · Order {basin.maxStreamOrder}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Priority Interventions</div>
                <div className="mt-1 font-mono text-sm font-medium tabular-nums text-sky-300">
                  {highPriorityRecs} High · {recommendations.length} Total
                </div>
              </div>
            </div>

            {/* Active Satellite Scene Preview Card */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-teal-200/80">Active Geo-Coded Imagery</span>
                <span className="font-mono text-[11px] tabular-nums text-slate-400">
                  {activeScene.acquisitionDate}
                </span>
              </div>
              <div className="flex items-center gap-3 rounded-md border border-white/10 bg-white/5 p-2.5">
                <img
                  src={activeScene.previewUrl}
                  alt={activeScene.name}
                  referrerPolicy="no-referrer"
                  className="h-14 w-20 shrink-0 rounded object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-semibold text-white">
                    {activeScene.name}
                  </div>
                  <div className="mt-0.5 truncate font-mono text-[11px] text-slate-300">
                    {activeScene.crs}
                  </div>
                  <div className="mt-0.5 truncate text-[11px] text-teal-200/80">
                    {activeScene.provenance}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="relative z-10 mt-5 grid grid-cols-2 gap-2 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('map')}
              className="inline-flex items-center justify-center gap-1.5 rounded-md bg-white/10 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-white/15"
            >
              <MapIcon className="h-3.5 w-3.5 text-teal-300" />
              <span>Full Map</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('classification')}
              className="inline-flex items-center justify-center gap-1.5 rounded-md bg-teal-600 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-teal-500"
            >
              <Layers className="h-3.5 w-3.5" />
              <span>LULC Model</span>
            </button>
          </div>
        </aside>
      </section>

      {/* UNIFIED ARCHITECTURAL TELEMETRY STRIP (Zero Nested Cards — Crisp Hairline Grid) */}
      <section
        aria-label="Core watershed indicators"
        className="overflow-hidden rounded-lg border border-slate-200 bg-white"
      >
        <div className="grid grid-cols-1 divide-y divide-slate-200 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
          {/* Metric 1: Water Body Coverage */}
          <div className="p-5 sm:border-b sm:border-slate-200 lg:border-b-0">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Water Body Coverage</span>
              <span className="font-mono tabular-nums text-sky-700">{waterAreaKm2.toFixed(1)} km²</span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-bold tabular-nums text-slate-900">
                {basin.waterBodyCoveragePct.toFixed(1)}
              </span>
              <span className="font-mono text-xs text-slate-500">%</span>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full bg-sky-600"
                style={{ width: `${Math.min(100, basin.waterBodyCoveragePct * 4)}%` }}
              />
            </div>
          </div>

          {/* Metric 2: Vegetation Coverage */}
          <div className="p-5 sm:border-b sm:border-l sm:border-slate-200 lg:border-b-0 lg:border-l-0">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Vegetation Coverage</span>
              <span className="text-emerald-700">Canopy + Crops</span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-bold tabular-nums text-slate-900">
                {basin.vegetationCoveragePct.toFixed(1)}
              </span>
              <span className="font-mono text-xs text-slate-500">%</span>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full bg-emerald-600"
                style={{ width: `${Math.min(100, basin.vegetationCoveragePct)}%` }}
              />
            </div>
          </div>

          {/* Metric 3: Soil Moisture Estimation */}
          <div className="p-5 sm:border-b sm:border-slate-200 lg:border-b-0">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Soil Moisture Index</span>
              <span className="text-teal-700">Root-Zone Est.</span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-bold tabular-nums text-slate-900">
                {basin.soilMoistureIndexPct.toFixed(1)}
              </span>
              <span className="font-mono text-xs text-slate-500">%</span>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full bg-teal-600"
                style={{ width: `${Math.min(100, basin.soilMoistureIndexPct)}%` }}
              />
            </div>
          </div>

          {/* Metric 4: Conservation Area Required */}
          <div className="p-5 sm:border-l sm:border-slate-200 lg:border-l-0">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Conservation Needed</span>
              <span className="font-mono tabular-nums text-amber-700">
                {conservationPct.toFixed(1)}% of basin
              </span>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5">
              <span className="font-mono text-2xl font-bold tabular-nums text-slate-900">
                {basin.conservationAreaKm2.toFixed(1)}
              </span>
              <span className="font-mono text-xs text-slate-500">km²</span>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full bg-amber-600"
                style={{ width: `${Math.min(100, conservationPct * 2.5)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Secondary Hydrological Ribbon */}
        <div className="grid grid-cols-1 divide-y divide-slate-200 border-t border-slate-200 bg-slate-50/70 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="flex items-center justify-between px-5 py-3 text-xs">
            <span className="text-slate-500">Annual Rainfall</span>
            <span className="font-mono font-semibold tabular-nums text-slate-900">
              {basin.annualRainfallMm.toLocaleString()} mm/yr
            </span>
          </div>
          <div className="flex items-center justify-between px-5 py-3 text-xs">
            <span className="text-slate-500">Groundwater Recharge Potential</span>
            <span className="font-mono font-semibold tabular-nums text-sky-800">
              {basin.groundwaterRechargeMcm.toFixed(1)} MCM/yr · {basin.groundwaterPotentialLabel}
            </span>
          </div>
          <div className="flex items-center justify-between px-5 py-3 text-xs">
            <span className="text-slate-500">Mean Terrain Slope</span>
            <span className="font-mono font-semibold tabular-nums text-slate-900">
              {basin.meanSlopeDeg.toFixed(1)}° · {basin.subBasins.length} Sub-Basins
            </span>
          </div>
        </div>
      </section>

      {/* ANALYTICAL DECK ROW 1: Interactive Hydrological Explorer (7 cols) + 7-Class LULC Breakdown (5 cols) */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="rounded-lg border border-slate-200 bg-white p-6 xl:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                Seasonal Hydrological Dynamics
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Switch between simulated precipitation/runoff, soil moisture, and aquifer water table depth
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-md bg-slate-100 p-1">
              {(
                [
                  { id: 'rainfall', label: 'Rainfall & Runoff' },
                  { id: 'moisture', label: 'Soil Moisture' },
                  { id: 'groundwater', label: 'Aquifer Depth' },
                ] as Array<{ id: HydroChartTab; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setHydroTab(tab.id)}
                  className={`rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                    hydroTab === tab.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {hydroTab === 'rainfall' ? (
                <AreaChart
                  data={basin.rainfallSeries}
                  margin={{ top: 8, right: 12, left: -14, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis unit="mm" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '6px', borderColor: '#cbd5e1' }} />
                  <Area
                    type="monotone"
                    dataKey="rainfallMm"
                    name="Rainfall (mm)"
                    stroke="#0284c7"
                    fill="#0284c7"
                    fillOpacity={0.16}
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="runoffMm"
                    name="Surface Runoff (mm)"
                    stroke="#0f766e"
                    fill="#0f766e"
                    fillOpacity={0.22}
                    strokeWidth={2}
                  />
                </AreaChart>
              ) : hydroTab === 'moisture' ? (
                <AreaChart
                  data={basin.rainfallSeries}
                  margin={{ top: 8, right: 12, left: -14, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis unit="%" domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '6px', borderColor: '#cbd5e1' }} />
                  <Area
                    type="monotone"
                    dataKey="soilMoisturePct"
                    name="Soil Moisture (%)"
                    stroke="#15803d"
                    fill="#16a34a"
                    fillOpacity={0.2}
                    strokeWidth={2}
                  />
                </AreaChart>
              ) : (
                <AreaChart
                  data={basin.rainfallSeries}
                  margin={{ top: 8, right: 12, left: -14, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <YAxis reversed unit="m" tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '6px', borderColor: '#cbd5e1' }} />
                  <Area
                    type="monotone"
                    dataKey="groundwaterLevelM"
                    name="Depth to Water (m BGL)"
                    stroke="#0369a1"
                    fill="#38bdf8"
                    fillOpacity={0.2}
                    strokeWidth={2}
                  />
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* 7-Class Land Use Distribution Panel */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 xl:col-span-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                Land Use & Land Cover Mix
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">{lulcProvenance}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('classification')}
              className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap"
            >
              <span>Run AI Model</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
            <div className="h-56 sm:col-span-5">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={activeLulc}
                    dataKey="percentage"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={44}
                    outerRadius={76}
                    paddingAngle={2}
                  >
                    {activeLulc.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value, name) => [`${value ?? 0}%`, String(name ?? '')]}
                    contentStyle={{ fontSize: '12px', borderRadius: '6px', borderColor: '#cbd5e1' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="divide-y divide-slate-100 text-xs sm:col-span-7">
              {activeLulc.map((item) => (
                <div key={item.name} className="flex items-center justify-between gap-2 py-2 first:pt-0 last:pb-0">
                  <span className="flex items-center gap-2 truncate text-slate-700">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-sm"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="truncate font-medium">{item.name}</span>
                  </span>
                  <span className="font-mono tabular-nums text-slate-900 whitespace-nowrap">
                    {item.percentage.toFixed(1)}%{' '}
                    <span className="text-slate-400">· {item.areaKm2.toFixed(1)} km²</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ANALYTICAL DECK ROW 2: Sub-Basin Conservation Table (6 cols) + Multi-Year Trajectory (6 cols) */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Sub-Basin Conservation Watchlist Table */}
        <div className="rounded-lg border border-slate-200 bg-white xl:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                Sub-Basin Conservation Priority
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Simulated erosion rate, slope gradient, and recharge capacity
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-md bg-slate-100 p-0.5">
              <button
                type="button"
                onClick={() => setPriorityFilter('All')}
                className={`rounded px-2.5 py-1 text-xs font-medium ${
                  priorityFilter === 'All' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                All ({basin.subBasins.length})
              </button>
              <button
                type="button"
                onClick={() => setPriorityFilter('HighPriority')}
                className={`rounded px-2.5 py-1 text-xs font-medium ${
                  priorityFilter === 'HighPriority'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600'
                }`}
              >
                Critical & High
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Sub-Basin</th>
                  <th className="px-3 py-2.5 text-right font-medium">Slope</th>
                  <th className="px-3 py-2.5 text-right font-medium">Soil Loss</th>
                  <th className="px-5 py-2.5 text-right font-medium">Priority</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredSubBasins.map((sb) => (
                  <tr key={sb.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <div className="font-medium text-slate-900">{sb.name}</div>
                      <div className="font-mono text-[11px] tabular-nums text-slate-500">
                        {sb.id} · {sb.areaKm2} km² · Recharge: {sb.rechargePotential}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-700">
                      {sb.meanSlopeDeg.toFixed(1)}°
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-900">
                      {sb.soilLossTonsHaYr.toFixed(1)} t/ha
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-xs font-semibold">
                      <span
                        className={
                          sb.conservationPriority === 'Critical'
                            ? 'text-rose-700'
                            : sb.conservationPriority === 'High'
                              ? 'text-amber-700'
                              : 'text-teal-700'
                        }
                      >
                        {sb.conservationPriority}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs">
            <button
              type="button"
              onClick={() => onNavigate('watershed')}
              className="inline-flex items-center gap-1 font-medium text-teal-700 hover:text-teal-800"
            >
              <span>Inspect DEM & Drainage</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('water')}
              className="inline-flex items-center gap-1 font-medium text-sky-700 hover:text-sky-800"
            >
              <span>Runoff Simulator</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Multi-Year Land Cover Trajectory Chart */}
        <div className="rounded-lg border border-slate-200 bg-white p-6 xl:col-span-6">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900">
                Multi-Year Land Cover Trajectory (2019–2025)
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Illustrative historical shift across Forest, Agriculture, Water Bodies, and Built-up areas (%)
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('change-detection')}
              className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:text-teal-800 whitespace-nowrap"
            >
              <span>Swipe Compare</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-4 h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={basin.multiYearLulcTrend}
                margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis unit="%" tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '6px', borderColor: '#cbd5e1' }} />
                <Line
                  type="monotone"
                  dataKey="forest"
                  name="Forest %"
                  stroke="#15803d"
                  strokeWidth={2.2}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="agriculture"
                  name="Agriculture %"
                  stroke="#65a30d"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="water"
                  name="Water Bodies %"
                  stroke="#0284c7"
                  strokeWidth={2.2}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="builtUp"
                  name="Built-up %"
                  stroke="#64748b"
                  strokeWidth={2}
                  strokeDasharray="4 3"
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-slate-100 pt-3 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-4 rounded-sm bg-[#15803d]" /> Forest
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-4 rounded-sm bg-[#65a30d]" /> Agriculture
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-4 rounded-sm bg-[#0284c7]" /> Water Bodies
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-4 rounded-sm bg-[#64748b]" /> Built-up
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};
