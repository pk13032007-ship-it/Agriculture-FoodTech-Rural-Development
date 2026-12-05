import React, { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { WatershedBasin } from '../types/watershed';

interface WaterResourcePageProps {
  basin: WatershedBasin;
}

export const WaterResourcePage: React.FC<WaterResourcePageProps> = ({ basin }) => {
  // Interactive SCS-CN Runoff & Rainwater Harvesting Estimator
  const [stormRainfallMm, setStormRainfallMm] = useState(85);
  const [curveNumber, setCurveNumber] = useState(76);
  const [harvestAreaHa, setHarvestAreaHa] = useState(250);

  // Standard SCS Curve Number formula: S = (25400 / CN) - 254; Q = (P - 0.2S)^2 / (P + 0.8S)
  const potentialRetentionS = 25400 / curveNumber - 254;
  const initialAbstractionIa = 0.2 * potentialRetentionS;
  const runoffDepthMm =
    stormRainfallMm > initialAbstractionIa
      ? Math.pow(stormRainfallMm - initialAbstractionIa, 2) /
        (stormRainfallMm + 0.8 * potentialRetentionS)
      : 0;
  const harvestableVolumeM3 = Math.round(runoffDepthMm * 10 * harvestAreaHa * 0.65); // 65% capture efficiency

  const annualRunoffMm = basin.rainfallSeries.reduce((acc, m) => acc + m.runoffMm, 0);
  const totalSurfaceWaterMcm = Number(
    ((basin.totalAreaKm2 * (basin.waterBodyCoveragePct / 100) * 2.8)).toFixed(1)
  );
  const rainwaterPotentialMcm = Number(
    ((basin.totalAreaKm2 * (basin.annualRainfallMm / 1000) * 0.22)).toFixed(1)
  );

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Water Resource & Soil Monitoring
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Hydrological balance, soil moisture profile, rainwater harvesting estimation, groundwater recharge, and RUSLE erosion susceptibility · Simulated Reference Estimates
        </p>
      </div>

      {/* 6 Hydrological Summary Metrics */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Surface Water Availability (Est.)</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-sky-700">
            {totalSurfaceWaterMcm} <span className="text-xs font-normal text-slate-500">MCM</span>
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {basin.waterBodyCoveragePct}% basin surface water · Simulated volumetric estimate
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Soil Moisture Index</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-teal-700">
            {basin.soilMoistureIndexPct}%
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Annual mean root-zone moisture · Simulated model value
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Rainwater Harvesting Potential</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-emerald-700">
            {rainwaterPotentialMcm} <span className="text-xs font-normal text-slate-500">MCM/yr</span>
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Estimated harvestable yield across {basin.totalAreaKm2} km² catchment
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Groundwater Recharge Suitability</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {basin.groundwaterRechargeMcm} <span className="text-xs font-normal text-slate-500">MCM/yr</span>
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Class: {basin.groundwaterPotentialLabel} · Simulated aquifer balance
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Annual Surface Runoff</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {annualRunoffMm.toFixed(0)} <span className="text-xs font-normal text-slate-500">mm/yr</span>
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {((annualRunoffMm / basin.annualRainfallMm) * 100).toFixed(1)}% of annual rainfall ({basin.annualRainfallMm} mm)
          </div>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Water Conservation Potential</div>
          <div className="mt-1 font-mono text-2xl font-semibold tabular-nums text-teal-800">
            +{(rainwaterPotentialMcm * 0.34).toFixed(1)}{' '}
            <span className="text-xs font-normal text-slate-500">MCM/yr</span>
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Projected gain via check dams, contour bunding & farm ponds
          </div>
        </div>
      </div>

      {/* Interactive Charts: Rainfall/Runoff/Soil Moisture & Groundwater Depth */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <h3 className="font-display text-sm font-semibold text-slate-900">
            Rainfall Distribution, Runoff & Soil Moisture
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Monthly simulated hydrological series (mm precipitation/runoff · % soil moisture)
          </p>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={basin.rainfallSeries}
                margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis yAxisId="right" orientation="right" unit="%" tick={{ fontSize: 11, fill: '#0f766e' }} />
                <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '6px' }} />
                <Bar yAxisId="left" dataKey="rainfallMm" name="Rainfall (mm)" fill="#bae6fd" radius={[2, 2, 0, 0]} />
                <Bar yAxisId="left" dataKey="runoffMm" name="Runoff (mm)" fill="#0284c7" radius={[2, 2, 0, 0]} />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="soilMoisturePct"
                  name="Soil Moisture (%)"
                  stroke="#0f766e"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <h3 className="font-display text-sm font-semibold text-slate-900">
            Seasonal Groundwater Table Depth
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Simulated piezometer depth below ground level (meters BGL — lower values indicate higher aquifer recharge)
          </p>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={basin.rainfallSeries}
                margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis reversed unit="m" tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip contentStyle={{ fontSize: '12px', borderRadius: '6px' }} />
                <Area
                  type="monotone"
                  dataKey="groundwaterLevelM"
                  name="Depth to Water (m BGL)"
                  stroke="#0369a1"
                  fill="#0ea5e9"
                  fillOpacity={0.22}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Interactive SCS-CN Runoff & Rainwater Harvesting Calculator + Soil Erosion Table */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-lg border border-slate-200 bg-white p-5 lg:col-span-5">
          <h3 className="font-display text-sm font-semibold text-slate-900">
            SCS-CN Storm Runoff & Harvesting Simulator
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Estimate storm-event surface runoff depth and harvestable storage volume using the USDA SCS Curve Number method.
          </p>

          <div className="mt-4 space-y-4 text-xs">
            <div>
              <div className="flex justify-between">
                <label htmlFor="storm-rain" className="font-medium text-slate-700">
                  Design Storm Rainfall (P)
                </label>
                <span className="font-mono tabular-nums text-slate-900">{stormRainfallMm} mm</span>
              </div>
              <input
                id="storm-rain"
                type="range"
                min={20}
                max={250}
                step={5}
                value={stormRainfallMm}
                onChange={(e) => setStormRainfallMm(Number(e.target.value))}
                className="mt-1.5 w-full accent-sky-700"
              />
            </div>

            <div>
              <div className="flex justify-between">
                <label htmlFor="cn-slider" className="font-medium text-slate-700">
                  Composite Curve Number (CN)
                </label>
                <span className="font-mono tabular-nums text-slate-900">{curveNumber}</span>
              </div>
              <input
                id="cn-slider"
                type="range"
                min={55}
                max={92}
                step={1}
                value={curveNumber}
                onChange={(e) => setCurveNumber(Number(e.target.value))}
                className="mt-1.5 w-full accent-teal-700"
              />
              <div className="mt-0.5 flex justify-between text-[11px] text-slate-400">
                <span>55 (Dense Forest)</span>
                <span>76 (Agri/Loam)</span>
                <span>92 (Impervious)</span>
              </div>
            </div>

            <div>
              <div className="flex justify-between">
                <label htmlFor="catchment-ha" className="font-medium text-slate-700">
                  Micro-Catchment Contributing Area
                </label>
                <span className="font-mono tabular-nums text-slate-900">{harvestAreaHa} ha</span>
              </div>
              <input
                id="catchment-ha"
                type="range"
                min={25}
                max={1000}
                step={25}
                value={harvestAreaHa}
                onChange={(e) => setHarvestAreaHa(Number(e.target.value))}
                className="mt-1.5 w-full accent-teal-700"
              />
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
              <div className="rounded bg-slate-50 p-3">
                <div className="text-[11px] text-slate-500">Estimated Runoff Depth (Q)</div>
                <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-sky-700">
                  {runoffDepthMm.toFixed(1)} mm
                </div>
              </div>
              <div className="rounded bg-slate-50 p-3">
                <div className="text-[11px] text-slate-500">Harvestable Volume (65% eff.)</div>
                <div className="mt-1 font-mono text-xl font-semibold tabular-nums text-teal-700">
                  {harvestableVolumeM3.toLocaleString()} m³
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sub-Basin Soil Erosion Susceptibility & Recharge Matrix */}
        <div className="rounded-lg border border-slate-200 bg-white lg:col-span-7">
          <div className="border-b border-slate-200 px-5 py-3.5">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Sub-Basin Soil Erosion Susceptibility & Recharge Matrix
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Simulated RUSLE soil loss rate, runoff coefficient, and aquifer recharge suitability
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Sub-Basin</th>
                  <th className="px-4 py-2.5 text-right font-medium">Runoff Coeff.</th>
                  <th className="px-4 py-2.5 text-right font-medium">Soil Loss (t/ha/yr)</th>
                  <th className="px-4 py-2.5 font-medium">Erosion Risk</th>
                  <th className="px-5 py-2.5 font-medium">Recharge Suitability</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {basin.subBasins.map((sb) => (
                  <tr key={sb.id} className="hover:bg-slate-50">
                    <td className="px-5 py-3">
                      <div className="font-medium text-slate-900">{sb.name}</div>
                      <div className="font-mono text-[11px] text-slate-500">
                        {sb.id} · {sb.areaKm2} km² · Slope {sb.meanSlopeDeg}°
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-900">
                      {sb.runoffCoeff.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-medium text-slate-900">
                      {sb.soilLossTonsHaYr.toFixed(1)}
                    </td>
                    <td className="px-4 py-3 font-medium">
                      <span
                        className={
                          sb.erosionRisk === 'Severe'
                            ? 'text-rose-700'
                            : sb.erosionRisk === 'High'
                              ? 'text-amber-700'
                              : 'text-teal-700'
                        }
                      >
                        {sb.erosionRisk}
                      </span>
                    </td>
                    <td className="px-5 py-3 font-medium text-sky-800">{sb.rechargePotential}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
