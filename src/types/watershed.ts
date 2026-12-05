export type NavPageId =
  | 'dashboard'
  | 'upload'
  | 'analysis'
  | 'map'
  | 'classification'
  | 'watershed'
  | 'water'
  | 'change-detection'
  | 'recommendations'
  | 'reports';

export type DataProvenance =
  | 'Illustrative Demo Dataset'
  | 'GeoTIFF Metadata Extracted'
  | 'EXIF GPS Extracted'
  | 'World File Georeferenced'
  | 'User-Defined Bounds'
  | 'Ungeoreferenced (Pixel Space Only)'
  | 'Client RGB Index Estimate'
  | 'Gemini AI Vision Prediction'
  | 'DEM Hydrological Simulation';

export type LulcClassName =
  | 'Forest'
  | 'Agricultural Land'
  | 'Water Bodies'
  | 'Built-up Areas'
  | 'Barren Land'
  | 'Grassland'
  | 'Wetlands';

export interface LulcClassResult {
  name: LulcClassName;
  percentage: number;
  areaKm2: number;
  color: string;
  confidence?: number;
  notes?: string;
}

export interface SpectralPixelAnalysis {
  analyzedAt: string;
  provenance: DataProvenance;
  classes: LulcClassResult[];
  meanExG: number; // Excess Green Vegetation proxy (-1 to +1)
  waterPixelRatio: number;
  vegetationPixelRatio: number;
  barrenPixelRatio: number;
  classifiedOverlayUrl: string;
}

export interface AiClassificationResult {
  model: string;
  provenance: string;
  analyzedAt: string;
  summary: string;
  classes: LulcClassResult[];
  waterBodyAssessment: string;
  vegetationAssessment: string;
  erosionAndBarrenAssessment: string;
  conservationPriorityAreas: string[];
  spectralLimitationsNote: string;
}

export interface GeoBounds {
  south: number;
  west: number;
  north: number;
  east: number;
}

export interface GeoScene {
  id: string;
  name: string;
  filename: string;
  sensor: string;
  acquisitionDate: string;
  provenance: DataProvenance;
  hasGeoreference: boolean;
  crs: string;
  bounds: GeoBounds | null;
  centerLat: number | null;
  centerLng: number | null;
  widthPx: number;
  heightPx: number;
  bands: number;
  pixelResolutionM: number | null;
  areaKm2: number;
  fileSizeKB: number;
  previewUrl: string;
  mimeType: string;
  georeferenceNotes: string;
  exifMetadata?: Record<string, string | number>;
  spectralAnalysis?: SpectralPixelAnalysis;
  aiClassification?: AiClassificationResult;
}

export interface MapMarkerItem {
  id: string;
  label: string;
  category: 'Check Dam Site' | 'Observation Point' | 'Soil Sample' | 'Water Gauge' | 'Erosion Hotspot';
  lat: number;
  lng: number;
  notes: string;
  createdAt: string;
}

export interface DrawnPolygonItem {
  id: string;
  name: string;
  points: [number, number][];
  areaKm2: number;
  perimeterKm: number;
}

export interface ChangeDetectionMetrics {
  vegetationChangePct: number;
  waterBodyChangePct: number;
  agriculturalChangePct: number;
  deforestationPct: number;
  landDegradationPct: number;
  urbanExpansionPct: number;
}

export interface ChangeDetectionReport {
  id: string;
  beforeSceneId: string;
  afterSceneId: string;
  beforeDate: string;
  afterDate: string;
  provenance: DataProvenance | string;
  model?: string;
  analyzedAt: string;
  executiveSummary: string;
  overallSeverity: string;
  metrics: ChangeDetectionMetrics;
  keyFindings: string[];
  mitigationActions: string[];
}

export interface WatershedRecommendation {
  id: string;
  measure: string;
  locationLabel: string;
  latitude: number;
  longitude: number;
  reason: string;
  expectedBenefits: string;
  estimatedAreaHa: number;
  priority: 'High' | 'Medium' | 'Low';
  fieldVerificationRequired: string;
  provenance: DataProvenance | string;
}

export interface RainfallRecord {
  month: string;
  rainfallMm: number;
  runoffMm: number;
  soilMoisturePct: number;
  groundwaterLevelM: number;
}

export interface SubBasinMetrics {
  id: string;
  name: string;
  areaKm2: number;
  meanElevationM: number;
  meanSlopeDeg: number;
  drainageDensity: number; // km/km^2
  streamOrderMax: number;
  erosionRisk: 'Low' | 'Moderate' | 'High' | 'Severe';
  soilLossTonsHaYr: number;
  rechargePotential: 'Low' | 'Moderate' | 'High';
  runoffCoeff: number;
  conservationPriority: 'Critical' | 'High' | 'Moderate' | 'Low';
}

export interface WatershedBasin {
  id: string;
  name: string;
  region: string;
  provenance: DataProvenance;
  center: [number, number];
  zoom: number;
  bounds: GeoBounds;
  totalAreaKm2: number;
  waterBodyCoveragePct: number;
  vegetationCoveragePct: number;
  soilMoistureIndexPct: number;
  annualRainfallMm: number;
  groundwaterRechargeMcm: number; // Million Cubic Meters / year
  groundwaterPotentialLabel: 'High' | 'Moderate-High' | 'Moderate' | 'Low';
  watershedHealthScore: number; // 0-100 transparent weighted composite
  conservationAreaKm2: number;
  elevationMinM: number;
  elevationMaxM: number;
  meanSlopeDeg: number;
  drainageDensityKmPerKm2: number;
  maxStreamOrder: number;
  demGrid: number[][]; // 16x16 elevation matrix (meters)
  baselineLulc: LulcClassResult[];
  rainfallSeries: RainfallRecord[];
  multiYearLulcTrend: Array<{
    year: string;
    forest: number;
    agriculture: number;
    water: number;
    builtUp: number;
    barren: number;
  }>;
  subBasins: SubBasinMetrics[];
  geoJson: {
    boundary: GeoJSON.FeatureCollection;
    rivers: GeoJSON.FeatureCollection;
    waterBodies: GeoJSON.FeatureCollection;
    agriculture: GeoJSON.FeatureCollection;
    forests: GeoJSON.FeatureCollection;
    drainage: GeoJSON.FeatureCollection;
    contours: GeoJSON.FeatureCollection;
  };
  baselineRecommendations: WatershedRecommendation[];
}
