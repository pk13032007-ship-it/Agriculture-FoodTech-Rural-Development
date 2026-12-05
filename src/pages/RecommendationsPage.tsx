import React, { useState } from 'react';
import { AlertCircle, AlertTriangle, Loader2, MapPin, ShieldAlert, Sparkles } from 'lucide-react';
import {
  GeoScene,
  LulcClassResult,
  NavPageId,
  WatershedBasin,
  WatershedRecommendation,
} from '../types/watershed';
import { requestAiRecommendations } from '../services/aiService';

interface RecommendationsPageProps {
  basin: WatershedBasin;
  activeScene: GeoScene;
  activeLulc: LulcClassResult[];
  recommendations: WatershedRecommendation[];
  onSetRecommendations: (recs: WatershedRecommendation[]) => void;
  onNavigate: (page: NavPageId) => void;
}

export const RecommendationsPage: React.FC<RecommendationsPageProps> = ({
  basin,
  activeScene,
  activeLulc,
  recommendations,
  onSetRecommendations,
  onNavigate,
}) => {
  const [priorityFilter, setPriorityFilter] = useState<'All' | 'High' | 'Medium' | 'Low'>('All');
  const [plannerFocus, setPlannerFocus] = useState(
    'Prioritize soil erosion control on steep slopes, groundwater recharge near farmlands, and monsoon runoff harvesting.'
  );
  const [planningSummary, setPlanningSummary] = useState<string>(
    'Recommendations combine DEM slope gradients, Strahler stream orders, sub-basin RUSLE soil loss estimates, and land use cover to prioritize targeted watershed conservation interventions.'
  );
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGenerateAiRecommendations = async () => {
    setErrorMsg(null);
    setLoading(true);
    try {
      const response = await requestAiRecommendations(basin, activeScene, activeLulc, plannerFocus);
      if (response.recommendations.length > 0) {
        onSetRecommendations(response.recommendations);
        if (response.planningSummary) setPlanningSummary(response.planningSummary);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to generate AI recommendations.');
    } finally {
      setLoading(false);
    }
  };

  const filtered =
    priorityFilter === 'All'
      ? recommendations
      : recommendations.filter((r) => r.priority === priorityFilter);

  const totalAreaHa = filtered.reduce((acc, r) => acc + r.estimatedAreaHa, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            AI Watershed Development Recommendations
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Decision-support planning for check dams, farm ponds, percolation ponds, contour bunding, terracing, gully plugs, and afforestation.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('map')}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-800 hover:bg-slate-50"
        >
          <MapPin className="h-3.5 w-3.5 text-teal-700" />
          <span>Inspect Sites on GIS Map</span>
        </button>
      </div>

      {/* Mandatory Engineering & Field Verification Notice */}
      <div className="flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
        <div>
          <div className="font-semibold">
            Engineering Suitability Disclaimer — Field Verification Mandatory
          </div>
          <p className="mt-1 leading-relaxed text-amber-900">
            Satellite imagery, DEM simulations, and AI models provide preliminary watershed planning guidance only and <strong>do not certify engineering suitability</strong>. Prior to constructing any check dam, percolation structure, terrace, or recharge pit, qualified engineers must conduct on-site field verification, geotechnical soil investigation, hydrological peak-discharge assessment, and formal regulatory approval.
          </p>
        </div>
      </div>

      {/* AI Synthesis Control Bar */}
      <div className="rounded-lg border border-slate-200 bg-white p-5">
        <label htmlFor="planner-focus" className="block text-xs font-semibold text-slate-900">
          Hydrological Planning Objective (Feeds into Gemini AI Recommendation Engine)
        </label>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row">
          <input
            id="planner-focus"
            type="text"
            value={plannerFocus}
            onChange={(e) => setPlannerFocus(e.target.value)}
            placeholder="Describe conservation priority (e.g., drought resilience, gully stabilization, groundwater recharge)"
            className="flex-1 rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-teal-700 focus:outline-none"
          />
          <button
            type="button"
            disabled={loading}
            onClick={handleGenerateAiRecommendations}
            className="inline-flex items-center justify-center gap-1.5 rounded-md bg-teal-700 px-4 py-2 text-xs font-medium text-white whitespace-nowrap hover:bg-teal-800 disabled:opacity-50"
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            <span>Generate AI Recommendations</span>
          </button>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-slate-600">{planningSummary}</p>
      </div>

      {errorMsg && (
        <div className="flex items-start gap-2.5 rounded-md border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Priority Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-md bg-slate-200/70 p-1">
          {(['All', 'High', 'Medium', 'Low'] as const).map((level) => (
            <button
              key={level}
              type="button"
              onClick={() => setPriorityFilter(level)}
              className={`rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                priorityFilter === level
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {level} Priority
            </button>
          ))}
        </div>
        <div className="font-mono text-xs tabular-nums text-slate-600">
          Showing {filtered.length} measures · Est. Treatment Coverage {totalAreaHa.toLocaleString()} ha
        </div>
      </div>

      {/* Recommendations Structured Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {filtered.map((rec, idx) => (
          <article
            key={rec.id}
            className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-5"
          >
            <div>
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <h3 className="font-display text-base font-semibold text-slate-900">
                    {idx + 1}. {rec.measure}
                  </h3>
                  <div className="mt-0.5 text-xs text-slate-600">{rec.locationLabel}</div>
                </div>
                <div className="text-right font-mono text-xs tabular-nums shrink-0">
                  <div
                    className={`font-semibold ${
                      rec.priority === 'High'
                        ? 'text-rose-700'
                        : rec.priority === 'Medium'
                          ? 'text-sky-700'
                          : 'text-slate-600'
                    }`}
                  >
                    {rec.priority} Priority
                  </div>
                  <div className="text-[11px] text-slate-500">~{rec.estimatedAreaHa} ha</div>
                </div>
              </div>

              <div className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-700">
                <div>
                  <span className="font-semibold text-slate-900">Rationale: </span>
                  {rec.reason}
                </div>
                <div>
                  <span className="font-semibold text-emerald-800">Expected Environmental Benefits: </span>
                  {rec.expectedBenefits}
                </div>
                <div className="rounded bg-slate-50 p-2.5 text-[11px] text-slate-700">
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-800">
                    <AlertTriangle className="h-3 w-3" />
                    Mandatory Field Verification:
                  </span>{' '}
                  {rec.fieldVerificationRequired}
                </div>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 font-mono text-[11px] tabular-nums text-slate-500">
              <span>
                {rec.latitude.toFixed(4)}°N, {rec.longitude.toFixed(4)}°E
              </span>
              <span>{rec.provenance}</span>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
