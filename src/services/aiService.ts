import {
  AiClassificationResult,
  ChangeDetectionReport,
  GeoScene,
  LulcClassName,
  LulcClassResult,
  WatershedBasin,
  WatershedRecommendation,
} from '../types/watershed';
import { LULC_COLORS } from '../data/watershedDatasets';
import { imageUrlToBase64 } from '../utils/geospatial';

const STANDARD_CLASSES: LulcClassName[] = [
  'Forest',
  'Agricultural Land',
  'Water Bodies',
  'Built-up Areas',
  'Barren Land',
  'Grassland',
  'Wetlands',
];

function normalizeClassName(raw: string): LulcClassName {
  const lower = raw.toLowerCase();
  if (lower.includes('forest') || lower.includes('wood')) return 'Forest';
  if (lower.includes('agri') || lower.includes('crop') || lower.includes('farm')) return 'Agricultural Land';
  if (lower.includes('water') || lower.includes('river') || lower.includes('lake')) return 'Water Bodies';
  if (lower.includes('built') || lower.includes('urban') || lower.includes('settlement')) return 'Built-up Areas';
  if (lower.includes('barren') || lower.includes('bare') || lower.includes('rock') || lower.includes('soil'))
    return 'Barren Land';
  if (lower.includes('wetland') || lower.includes('marsh')) return 'Wetlands';
  return 'Grassland';
}

export async function requestAiImageClassification(scene: GeoScene): Promise<AiClassificationResult> {
  const { base64, mimeType } = await imageUrlToBase64(scene.previewUrl, 900);
  const res = await fetch('/api/ai/classify-image', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      imageBase64: base64,
      mimeType,
      metadata: {
        name: scene.name,
        areaKm2: scene.areaKm2,
        hasGeoreference: scene.hasGeoreference,
        crs: scene.crs,
        sensor: scene.sensor,
      },
    }),
  });

  const payload = await res.json();
  if (!res.ok) {
    throw new Error(payload.error || 'AI classification failed.');
  }

  const rawClasses: Array<{ name: string; percentage: number; confidence: number; notes: string }> =
    Array.isArray(payload.result?.classes) ? payload.result.classes : [];

  const merged = new Map<LulcClassName, LulcClassResult>();
  for (const name of STANDARD_CLASSES) {
    merged.set(name, {
      name,
      percentage: 0,
      areaKm2: 0,
      color: LULC_COLORS[name],
      confidence: 78,
      notes: 'Minimal coverage detected in visual band.',
    });
  }

  for (const item of rawClasses) {
    const mapped = normalizeClassName(item.name || '');
    const prev = merged.get(mapped)!;
    const pct = Math.max(0, Number(item.percentage) || 0);
    merged.set(mapped, {
      name: mapped,
      percentage: Number((prev.percentage + pct).toFixed(1)),
      areaKm2: Number((((prev.percentage + pct) / 100) * scene.areaKm2).toFixed(2)),
      color: LULC_COLORS[mapped],
      confidence: Math.min(99, Math.max(40, Math.round(Number(item.confidence) || 80))),
      notes: item.notes || prev.notes,
    });
  }

  // Normalize strictly to 100%
  const list = Array.from(merged.values());
  const sum = list.reduce((acc, c) => acc + c.percentage, 0);
  if (sum > 0 && Math.abs(sum - 100) > 0.2) {
    const scale = 100 / sum;
    for (const item of list) {
      item.percentage = Number((item.percentage * scale).toFixed(1));
      item.areaKm2 = Number(((item.percentage / 100) * scene.areaKm2).toFixed(2));
    }
  }

  return {
    model: payload.model || 'gemini-4-hydrogen',
    provenance: payload.provenance || 'Gemini AI Vision Prediction',
    analyzedAt: payload.analyzedAt || new Date().toISOString(),
    summary: payload.result?.summary || 'Visual land cover estimation completed.',
    classes: list,
    waterBodyAssessment: payload.result?.waterBodyAssessment || '',
    vegetationAssessment: payload.result?.vegetationAssessment || '',
    erosionAndBarrenAssessment: payload.result?.erosionAndBarrenAssessment || '',
    conservationPriorityAreas: Array.isArray(payload.result?.conservationPriorityAreas)
      ? payload.result.conservationPriorityAreas
      : [],
    spectralLimitationsNote:
      payload.result?.spectralLimitationsNote ||
      'Estimated from RGB visual bands; calibrated NIR/SWIR satellite reflectance and ground truth sampling are required for operational mapping.',
  };
}

export async function requestAiChangeDetection(
  beforeScene: GeoScene,
  afterScene: GeoScene
): Promise<ChangeDetectionReport> {
  const [beforeImg, afterImg] = await Promise.all([
    imageUrlToBase64(beforeScene.previewUrl, 800),
    imageUrlToBase64(afterScene.previewUrl, 800),
  ]);

  const res = await fetch('/api/ai/change-detection', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      beforeBase64: beforeImg.base64,
      beforeMimeType: beforeImg.mimeType,
      afterBase64: afterImg.base64,
      afterMimeType: afterImg.mimeType,
      beforeDate: beforeScene.acquisitionDate,
      afterDate: afterScene.acquisitionDate,
      areaKm2: beforeScene.areaKm2,
    }),
  });

  const payload = await res.json();
  if (!res.ok) {
    throw new Error(payload.error || 'Change detection analysis failed.');
  }

  return {
    id: `cd-${Date.now()}`,
    beforeSceneId: beforeScene.id,
    afterSceneId: afterScene.id,
    beforeDate: beforeScene.acquisitionDate,
    afterDate: afterScene.acquisitionDate,
    provenance: payload.provenance || 'Gemini AI Multi-Temporal Vision Comparison',
    model: payload.model,
    analyzedAt: payload.analyzedAt || new Date().toISOString(),
    executiveSummary: payload.result?.executiveSummary || '',
    overallSeverity: payload.result?.overallSeverity || 'Moderate',
    metrics: payload.result?.metrics || {
      vegetationChangePct: 0,
      waterBodyChangePct: 0,
      agriculturalChangePct: 0,
      deforestationPct: 0,
      landDegradationPct: 0,
      urbanExpansionPct: 0,
    },
    keyFindings: Array.isArray(payload.result?.keyFindings) ? payload.result.keyFindings : [],
    mitigationActions: Array.isArray(payload.result?.mitigationActions) ? payload.result.mitigationActions : [],
  };
}

export async function requestAiRecommendations(
  basin: WatershedBasin,
  activeScene: GeoScene,
  activeLulc: LulcClassResult[],
  customFocus: string
): Promise<{
  planningSummary: string;
  engineeringDisclaimer: string;
  recommendations: WatershedRecommendation[];
}> {
  const res = await fetch('/api/ai/recommendations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      watershedContext: {
        basinName: basin.name,
        region: basin.region,
        bounds: basin.bounds,
        totalAreaKm2: basin.totalAreaKm2,
        elevationRangeM: [basin.elevationMinM, basin.elevationMaxM],
        meanSlopeDeg: basin.meanSlopeDeg,
        drainageDensityKmPerKm2: basin.drainageDensityKmPerKm2,
        maxStreamOrder: basin.maxStreamOrder,
        annualRainfallMm: basin.annualRainfallMm,
        soilMoistureIndexPct: basin.soilMoistureIndexPct,
        groundwaterPotential: basin.groundwaterPotentialLabel,
        subBasins: basin.subBasins,
        lulcDistribution: activeLulc.map((c) => ({ name: c.name, pct: c.percentage, areaKm2: c.areaKm2 })),
        activeScene: {
          name: activeScene.name,
          sensor: activeScene.sensor,
          hasGeoreference: activeScene.hasGeoreference,
        },
        plannerFocus: customFocus.slice(0, 400),
      },
    }),
  });

  const payload = await res.json();
  if (!res.ok) {
    throw new Error(payload.error || 'Failed to generate AI watershed recommendations.');
  }

  const recs: WatershedRecommendation[] = (payload.result?.recommendations || []).map(
    (item: Record<string, unknown>, idx: number) => ({
      id: String(item.id || `ai-rec-${Date.now()}-${idx}`),
      measure: String(item.measure || 'Conservation Intervention'),
      locationLabel: String(item.locationLabel || basin.name),
      latitude: Number(item.latitude) || basin.center[0],
      longitude: Number(item.longitude) || basin.center[1],
      reason: String(item.reason || ''),
      expectedBenefits: String(item.expectedBenefits || ''),
      estimatedAreaHa: Number(item.estimatedAreaHa) || 120,
      priority:
        item.priority === 'High' || item.priority === 'Medium' || item.priority === 'Low'
          ? item.priority
          : 'Medium',
      fieldVerificationRequired: String(
        item.fieldVerificationRequired ||
          'Requires on-site geotechnical, soil infiltration, and hydrological engineering verification before construction.'
      ),
      provenance: payload.provenance || 'Gemini AI Decision-Support Recommendation',
    })
  );

  return {
    planningSummary: payload.result?.planningSummary || '',
    engineeringDisclaimer:
      payload.result?.engineeringDisclaimer ||
      'Remote sensing and AI insights do not establish engineering suitability. Mandatory field verification, soil testing, hydrological gauging, and expert civil approval are required prior to any structure construction.',
    recommendations: recs,
  };
}
