import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download, FileCheck2 } from 'lucide-react';
import {
  ChangeDetectionReport,
  GeoScene,
  LulcClassResult,
  WatershedBasin,
  WatershedRecommendation,
} from '../types/watershed';
import { generateWatershedPdfReport } from '../utils/pdfReport';

interface ReportsAnalyticsPageProps {
  basin: WatershedBasin;
  activeScene: GeoScene;
  activeLulc: LulcClassResult[];
  lulcProvenance: string;
  recommendations: WatershedRecommendation[];
  changeReport: ChangeDetectionReport | null;
}

export const ReportsAnalyticsPage: React.FC<ReportsAnalyticsPageProps> = ({
  basin,
  activeScene,
  activeLulc,
  lulcProvenance,
  recommendations,
  changeReport,
}) => {
  const [projectNotes, setProjectNotes] = useState(
    'Preliminary watershed assessment prepared for seasonal conservation budgeting and field survey scheduling.'
  );
  const [downloadedNotice, setDownloadedNotice] = useState(false);

  const healthIndicators = [
    { indicator: 'Canopy Cover', score: Math.min(100, Math.round(basin.vegetationCoveragePct * 1.35)) },
    { indicator: 'Surface Water', score: Math.min(100, Math.round(basin.waterBodyCoveragePct * 6.5)) },
    { indicator: 'Soil Moisture', score: Math.round(basin.soilMoistureIndexPct * 1.25) },
    { indicator: 'Aquifer Recharge', score: basin.groundwaterPotentialLabel === 'High' ? 86 : 72 },
    { indicator: 'Erosion Control', score: Math.max(35, 100 - Math.round(basin.meanSlopeDeg * 3.1)) },
    { indicator: 'Drainage Balance', score: 74 },
  ];

  const handleGeneratePdf = () => {
    generateWatershedPdfReport({
      basin,
      activeScene,
      activeLulc,
      lulcProvenance,
      recommendations,
      changeReport,
      projectNotes,
    });
    setDownloadedNotice(true);
    setTimeout(() => setDownloadedNotice(false), 4000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Reports & Watershed Analytics
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Interactive multi-indicator visualization suite and downloadable PDF engineering assessment reports.
          </p>
        </div>
        <button
          type="button"
          onClick={handleGeneratePdf}
          className="inline-flex items-center gap-1.5 rounded-md bg-teal-700 px-4 py-2 text-xs font-medium text-white hover:bg-teal-800"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Download Complete PDF Report</span>
        </button>
      </div>

      {/* PDF Report Builder Card */}
      <div className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-900">
              Downloadable PDF Report Generator
            </h3>
            <p className="text-xs text-slate-500">
              Compiles project area info, coordinates, LULC table, drainage & soil erosion metrics, change detection, and field-verified recommendations.
            </p>
          </div>
          {downloadedNotice && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-teal-700">
              <FileCheck2 className="h-4 w-4" />
              PDF Report Downloaded
            </span>
          )}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <label htmlFor="report-notes" className="block text-xs font-medium text-slate-700">
              Analyst / Department Notes (Included in PDF Section 1)
            </label>
            <textarea
              id="report-notes"
              rows={3}
              value={projectNotes}
              onChange={(e) => setProjectNotes(e.target.value)}
              className="mt-1.5 w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-teal-700 focus:outline-none"
            />
          </div>
          <div className="rounded-md bg-slate-50 p-4 text-xs lg:col-span-5">
            <div className="font-semibold text-slate-900">Included Report Sections</div>
            <ul className="mt-2 grid grid-cols-2 gap-1.5 text-slate-600">
              <li>1. Project Area & Coordinates</li>
              <li>2. Uploaded Imagery Details</li>
              <li>3. 7-Class LULC Distribution</li>
              <li>4. Drainage & Soil Erosion</li>
              <li>5. Water Resource Balance</li>
              <li>6. Recommendations & Cautions</li>
            </ul>
            <button
              type="button"
              onClick={handleGeneratePdf}
              className="mt-3 w-full rounded-md bg-sky-700 px-3 py-2 text-xs font-medium text-white hover:bg-sky-800"
            >
              Generate & Download PDF ({basin.name.split(' ')[0]})
            </button>
          </div>
        </div>
      </div>

      {/* Complete Recharts Analytics Suite */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* 1. Land Use Distribution Pie Chart */}
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <h3 className="font-display text-sm font-semibold text-slate-900">
            Land Use Distribution (%)
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">{lulcProvenance}</p>
          <div className="mt-3 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={activeLulc}
                  dataKey="percentage"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={86}
                  paddingAngle={2}
                >
                  {activeLulc.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(val) => `${val ?? 0}%`} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. Watershed Health Indicators Radar */}
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <h3 className="font-display text-sm font-semibold text-slate-900">
            Watershed Health Composite Indicators
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Overall index: {basin.watershedHealthScore}/100 · Derived from simulated basin parameters
          </p>
          <div className="mt-3 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={healthIndicators}>
                <PolarGrid stroke="#cbd5e1" />
                <PolarAngleAxis dataKey="indicator" tick={{ fontSize: 11, fill: '#334155' }} />
                <Radar
                  name="Score"
                  dataKey="score"
                  stroke="#0f766e"
                  fill="#0f766e"
                  fillOpacity={0.28}
                />
                <Tooltip />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3. Rainfall & Soil Moisture Trend */}
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <h3 className="font-display text-sm font-semibold text-slate-900">
            Rainfall Trend & Soil Moisture Distribution
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">Annual seasonal hydrology cycle (simulated)</p>
          <div className="mt-3 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={basin.rainfallSeries} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="rainfallMm"
                  name="Rainfall (mm)"
                  stroke="#0284c7"
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="soilMoisturePct"
                  name="Soil Moisture (%)"
                  stroke="#15803d"
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 4. Multi-Year Land Cover Change Over Time */}
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <h3 className="font-display text-sm font-semibold text-slate-900">
            Land Cover & Water Body Area Over Time
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Vegetation, cropland, water, and urban trajectory (2019–2025 · illustrative)
          </p>
          <div className="mt-3 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={basin.multiYearLulcTrend}
                margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="year" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis unit="%" tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Bar dataKey="forest" name="Forest %" fill="#15803d" />
                <Bar dataKey="agriculture" name="Agriculture %" fill="#65a30d" />
                <Bar dataKey="water" name="Water %" fill="#0284c7" />
                <Bar dataKey="builtUp" name="Built-up %" fill="#64748b" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
