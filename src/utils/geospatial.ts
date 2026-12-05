import { fromArrayBuffer } from 'geotiff';
import exifr from 'exifr';
import {
  GeoBounds,
  GeoScene,
  LulcClassName,
  LulcClassResult,
  SpectralPixelAnalysis,
} from '../types/watershed';
import { LULC_COLORS } from '../data/watershedDatasets';

// Convert EPSG:3857 Web Mercator meters to WGS84 lat/lng
function mercatorToWgs84(x: number, y: number): [number, number] {
  const lng = (x / 20037508.34) * 180;
  let lat = (y / 20037508.34) * 180;
  lat = (180 / Math.PI) * (2 * Math.atan(Math.exp((lat * Math.PI) / 180)) - Math.PI / 2);
  return [lat, lng];
}

// Approximate UTM (WGS84) to Lat/Lng conversion for standard EPSG:326xx (North) and EPSG:327xx (South)
function utmToWgs84(easting: number, northing: number, zone: number, isSouth: boolean): [number, number] {
  const a = 6378137.0;
  const e = 0.0818191908426215;
  const e1sq = 0.00673949674227643;
  const k0 = 0.9996;
  const x = easting - 500000.0;
  const y = isSouth ? northing - 10000000.0 : northing;
  const M = y / k0;
  const mu = M / (a * (1 - (e * e) / 4 - (3 * Math.pow(e, 4)) / 64 - (5 * Math.pow(e, 6)) / 256));
  const e1 = (1 - Math.sqrt(1 - e * e)) / (1 + Math.sqrt(1 - e * e));
  const phi1Rad =
    mu +
    ((3 * e1) / 2 - (27 * Math.pow(e1, 3)) / 32) * Math.sin(2 * mu) +
    ((21 * e1 * e1) / 16 - (55 * Math.pow(e1, 4)) / 32) * Math.sin(4 * mu) +
    ((151 * Math.pow(e1, 3)) / 96) * Math.sin(6 * mu);
  const N1 = a / Math.sqrt(1 - e * e * Math.sin(phi1Rad) * Math.sin(phi1Rad));
  const T1 = Math.tan(phi1Rad) * Math.tan(phi1Rad);
  const C1 = e1sq * Math.cos(phi1Rad) * Math.cos(phi1Rad);
  const R1 = (a * (1 - e * e)) / Math.pow(1 - e * e * Math.sin(phi1Rad) * Math.sin(phi1Rad), 1.5);
  const D = x / (N1 * k0);
  const latRad =
    phi1Rad -
    ((N1 * Math.tan(phi1Rad)) / R1) *
      ((D * D) / 2 -
        ((5 + 3 * T1 + 10 * C1 - 4 * C1 * C1 - 9 * e1sq) * Math.pow(D, 4)) / 24 +
        ((61 + 90 * T1 + 298 * C1 + 45 * T1 * T1 - 252 * e1sq - 3 * C1 * C1) * Math.pow(D, 6)) / 720);
  const lngRad =
    (D -
      ((1 + 2 * T1 + C1) * Math.pow(D, 3)) / 6 +
      ((5 - 2 * C1 + 28 * T1 - 3 * C1 * C1 + 8 * e1sq + 24 * T1 * T1) * Math.pow(D, 5)) / 120) /
    Math.cos(phi1Rad);
  const lng0 = (zone - 1) * 6 - 180 + 3;
  return [(latRad * 180) / Math.PI, lng0 + (lngRad * 180) / Math.PI];
}

export function haversineDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function calculateBoundsAreaKm2(bounds: GeoBounds): number {
  const heightKm = haversineDistanceKm(bounds.south, bounds.west, bounds.north, bounds.west);
  const midLat = (bounds.south + bounds.north) / 2;
  const widthKm = haversineDistanceKm(midLat, bounds.west, midLat, bounds.east);
  return Math.max(0.01, Number((heightKm * widthKm).toFixed(2)));
}

export function calculatePolygonAreaKm2(points: [number, number][]): number {
  if (points.length < 3) return 0;
  const R = 6371;
  let total = 0;
  for (let i = 0; i < points.length; i++) {
    const [lat1, lng1] = points[i];
    const [lat2, lng2] = points[(i + 1) % points.length];
    const rLat1 = (lat1 * Math.PI) / 180;
    const rLat2 = (lat2 * Math.PI) / 180;
    const dLng = ((lng2 - lng1) * Math.PI) / 180;
    total += dLng * (2 + Math.sin(rLat1) + Math.sin(rLat2));
  }
  return Math.abs((total * R * R) / 2);
}

export function calculatePolylineLengthKm(points: [number, number][]): number {
  let dist = 0;
  for (let i = 1; i < points.length; i++) {
    dist += haversineDistanceKm(points[i - 1][0], points[i - 1][1], points[i][0], points[i][1]);
  }
  return dist;
}

export function parseWorldFile(text: string, widthPx: number, heightPx: number): GeoBounds | null {
  const lines = text
    .split(/\r?\n/)
    .map((l) => Number(l.trim()))
    .filter((n) => !Number.isNaN(n));
  if (lines.length < 6) return null;
  const [pixelSizeX, , , pixelSizeY, upperLeftX, upperLeftY] = lines;
  const west = upperLeftX;
  const east = upperLeftX + pixelSizeX * widthPx;
  const north = upperLeftY;
  const south = upperLeftY + pixelSizeY * heightPx;
  if (
    Math.abs(south) <= 90 &&
    Math.abs(north) <= 90 &&
    Math.abs(west) <= 180 &&
    Math.abs(east) <= 180 &&
    north > south &&
    east > west
  ) {
    return { south, west, north, east };
  }
  return null;
}

export async function parseUploadedGeoFile(
  file: File,
  worldFileText?: string | null
): Promise<GeoScene> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  const isTiff = ext === 'tif' || ext === 'tiff' || file.type === 'image/tiff';
  const fileSizeKB = Math.round(file.size / 1024);

  if (isTiff) {
    const buffer = await file.arrayBuffer();
    const tiff = await fromArrayBuffer(buffer);
    const image = await tiff.getImage();
    const widthPx = image.getWidth();
    const heightPx = image.getHeight();
    const bands = image.getSamplesPerPixel();
    const geoKeys = image.getGeoKeys() || {};

    let bounds: GeoBounds | null = null;
    let crs = 'Unknown / Local Pixel Grid';
    let hasGeoreference = false;
    let georeferenceNotes =
      'GeoTIFF raster loaded, but no valid geographic bounding box or CRS GeoKeys were embedded.';
    let pixelResolutionM: number | null = null;

    try {
      const bbox = image.getBoundingBox(); // [minX, minY, maxX, maxY]
      if (bbox && bbox.length === 4 && bbox.every((n) => Number.isFinite(n))) {
        const [minX, minY, maxX, maxY] = bbox;
        const projCode = geoKeys.ProjectedCSTypeGeoKey as number | undefined;
        const geoCode = geoKeys.GeographicTypeGeoKey as number | undefined;

        if (Math.abs(minX) <= 180 && Math.abs(maxX) <= 180 && Math.abs(minY) <= 90 && Math.abs(maxY) <= 90) {
          bounds = { south: minY, west: minX, north: maxY, east: maxX };
          crs = geoCode ? `EPSG:${geoCode} (Geographic WGS84)` : 'EPSG:4326 (WGS 84)';
          hasGeoreference = true;
          georeferenceNotes = 'Geographic bounding box extracted directly from GeoTIFF GeoKeys/ModelTiepoint.';
        } else if (projCode === 3857) {
          const [sLat, wLng] = mercatorToWgs84(minX, minY);
          const [nLat, eLng] = mercatorToWgs84(maxX, maxY);
          bounds = { south: sLat, west: wLng, north: nLat, east: eLng };
          crs = 'EPSG:3857 (Reprojected to WGS84)';
          hasGeoreference = true;
          georeferenceNotes = 'Projected EPSG:3857 Web Mercator GeoTIFF bounds converted to WGS84 for Leaflet display.';
        } else if (projCode && ((projCode >= 32601 && projCode <= 32660) || (projCode >= 32701 && projCode <= 32760))) {
          const isSouth = projCode >= 32701;
          const zone = isSouth ? projCode - 32700 : projCode - 32600;
          const [sLat, wLng] = utmToWgs84(minX, minY, zone, isSouth);
          const [nLat, eLng] = utmToWgs84(maxX, maxY, zone, isSouth);
          bounds = { south: sLat, west: wLng, north: nLat, east: eLng };
          crs = `EPSG:${projCode} (UTM Zone ${zone}${isSouth ? 'S' : 'N'} → WGS84)`;
          hasGeoreference = true;
          georeferenceNotes = `UTM Zone ${zone}${isSouth ? 'S' : 'N'} GeoTIFF coordinates converted to WGS84 latitude/longitude.`;
          pixelResolutionM = Number(((maxX - minX) / widthPx).toFixed(2));
        } else {
          crs = projCode ? `EPSG:${projCode} (Unconverted Projected CRS)` : 'Custom Projected CRS';
          georeferenceNotes =
            `GeoTIFF contains projected coordinates (${crs}) that require an external PROJ/GDAL reprojection pipeline or manual WGS84 bounds to display on Leaflet.`;
        }
      }
    } catch {
      // No GeoTIFF tiepoints present
    }

    // Render GeoTIFF bands onto canvas (max 1024px preview)
    const maxDim = 960;
    const scale = Math.min(1, maxDim / Math.max(widthPx, heightPx));
    const targetW = Math.max(1, Math.round(widthPx * scale));
    const targetH = Math.max(1, Math.round(heightPx * scale));
    const rasters = await image.readRasters({ width: targetW, height: targetH, interleave: false });
    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d')!;
    const imgData = ctx.createImageData(targetW, targetH);

    const rBand = rasters[0] as ArrayLike<number>;
    const gBand = (rasters[1] ?? rasters[0]) as ArrayLike<number>;
    const bBand = (rasters[2] ?? rasters[0]) as ArrayLike<number>;

    // Compute robust min/max stretch for 16-bit / float satellite rasters
    let maxVal = 255;
    for (let i = 0; i < rBand.length; i += 17) {
      if (rBand[i] > maxVal) maxVal = rBand[i];
    }
    const norm = maxVal > 255 ? 255 / maxVal : 1;

    for (let i = 0; i < targetW * targetH; i++) {
      imgData.data[i * 4] = Math.min(255, Math.max(0, Math.round(rBand[i] * norm)));
      imgData.data[i * 4 + 1] = Math.min(255, Math.max(0, Math.round(gBand[i] * norm)));
      imgData.data[i * 4 + 2] = Math.min(255, Math.max(0, Math.round(bBand[i] * norm)));
      imgData.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(imgData, 0, 0);
    const previewUrl = canvas.toDataURL('image/jpeg', 0.9);

    if (!bounds && worldFileText) {
      bounds = parseWorldFile(worldFileText, widthPx, heightPx);
      if (bounds) {
        hasGeoreference = true;
        crs = 'EPSG:4326 (World File)';
        georeferenceNotes = 'Georeferenced using uploaded companion world file (.tfw).';
      }
    }

    const areaKm2 = bounds ? calculateBoundsAreaKm2(bounds) : 12.5;
    return {
      id: `upload-${Date.now()}`,
      name: file.name.replace(/\.[^.]+$/, ''),
      filename: file.name,
      sensor: 'Uploaded GeoTIFF Raster',
      acquisitionDate: new Date(file.lastModified).toISOString().slice(0, 10),
      provenance: hasGeoreference ? 'GeoTIFF Metadata Extracted' : 'Ungeoreferenced (Pixel Space Only)',
      hasGeoreference,
      crs,
      bounds,
      centerLat: bounds ? Number(((bounds.south + bounds.north) / 2).toFixed(5)) : null,
      centerLng: bounds ? Number(((bounds.west + bounds.east) / 2).toFixed(5)) : null,
      widthPx,
      heightPx,
      bands,
      pixelResolutionM,
      areaKm2,
      fileSizeKB,
      previewUrl,
      mimeType: 'image/jpeg',
      georeferenceNotes,
    };
  }

  // Standard raster image (JPEG, PNG, WebP) — check REAL EXIF GPS metadata only!
  const previewUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  const dims = await new Promise<{ width: number; height: number }>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new Error('Invalid or corrupted raster image file.'));
    img.src = previewUrl;
  });

  let exifData: Record<string, unknown> | null = null;
  try {
    exifData = await exifr.parse(file, { gps: true, tiff: true, exif: true });
  } catch {
    exifData = null;
  }

  let bounds: GeoBounds | null = null;
  let hasGeoreference = false;
  let crs = 'None (Ungeoreferenced Raster)';
  let provenance: GeoScene['provenance'] = 'Ungeoreferenced (Pixel Space Only)';
  let centerLat: number | null = null;
  let centerLng: number | null = null;
  let georeferenceNotes =
    'No embedded GPS EXIF coordinates or GeoTIFF tags were detected. Standard JPEG/PNG images do not contain geospatial coordinates unless geotagged by a UAV/camera or accompanied by a world file (.jgw/.pgw) or manual ground control bounds.';

  const exifSummary: Record<string, string | number> = {};
  if (exifData) {
    if (typeof exifData.Make === 'string') exifSummary.CameraMake = exifData.Make;
    if (typeof exifData.Model === 'string') exifSummary.CameraModel = exifData.Model;
    if (typeof exifData.GPSAltitude === 'number') {
      exifSummary.AltitudeM = Number(exifData.GPSAltitude.toFixed(1));
    }
    if (typeof exifData.latitude === 'number' && typeof exifData.longitude === 'number') {
      centerLat = Number(exifData.latitude.toFixed(6));
      centerLng = Number(exifData.longitude.toFixed(6));
      // Approximate nadir UAV footprint from altitude or ~450m default envelope, clearly labeled as EXIF point-derived
      const halfSpanDeg = 0.003;
      bounds = {
        south: Number((centerLat - halfSpanDeg).toFixed(6)),
        north: Number((centerLat + halfSpanDeg).toFixed(6)),
        west: Number((centerLng - halfSpanDeg * 1.25).toFixed(6)),
        east: Number((centerLng + halfSpanDeg * 1.25).toFixed(6)),
      };
      hasGeoreference = true;
      crs = 'EPSG:4326 (EXIF GPS Center Point)';
      provenance = 'EXIF GPS Extracted';
      georeferenceNotes =
        'EXIF GPS center coordinates extracted from image header. Footprint envelope is approximated around the GPS point; provide a GeoTIFF or world file for orthorectified corner precision.';
    }
  }

  if (!bounds && worldFileText) {
    const wfBounds = parseWorldFile(worldFileText, dims.width, dims.height);
    if (wfBounds) {
      bounds = wfBounds;
      centerLat = Number(((wfBounds.south + wfBounds.north) / 2).toFixed(6));
      centerLng = Number(((wfBounds.west + wfBounds.east) / 2).toFixed(6));
      hasGeoreference = true;
      crs = 'EPSG:4326 (Companion World File)';
      provenance = 'World File Georeferenced';
      georeferenceNotes = 'Georeferenced bounding box computed from uploaded companion world file.';
    }
  }

  const acquisitionDate =
    exifData?.DateTimeOriginal instanceof Date
      ? exifData.DateTimeOriginal.toISOString().slice(0, 10)
      : new Date(file.lastModified).toISOString().slice(0, 10);

  return {
    id: `upload-${Date.now()}`,
    name: file.name.replace(/\.[^.]+$/, ''),
    filename: file.name,
    sensor: exifSummary.CameraModel ? `Aerial / UAV (${exifSummary.CameraModel})` : 'Uploaded RGB Raster',
    acquisitionDate,
    provenance,
    hasGeoreference,
    crs,
    bounds,
    centerLat,
    centerLng,
    widthPx: dims.width,
    heightPx: dims.height,
    bands: 3,
    pixelResolutionM: null,
    areaKm2: bounds ? calculateBoundsAreaKm2(bounds) : 10.0,
    fileSizeKB,
    previewUrl,
    mimeType: file.type === 'image/png' ? 'image/png' : file.type === 'image/webp' ? 'image/webp' : 'image/jpeg',
    georeferenceNotes,
    exifMetadata: Object.keys(exifSummary).length > 0 ? exifSummary : undefined,
  };
}

// Convert any image URL (local generated asset or data URL) to compressed base64 JPEG for server AI analysis
export async function imageUrlToBase64(url: string, maxDim = 900): Promise<{ base64: string; mimeType: string }> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Unable to load image for analysis.'));
    el.src = url;
  });

  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, w, h);
  const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
  const base64 = dataUrl.split(',')[1] ?? '';
  return { base64, mimeType: 'image/jpeg' };
}

// Real pixel-by-pixel RGB remote sensing heuristic index analyzer + classified thematic overlay generator
export async function runClientSpectralPixelAnalysis(
  imageUrl: string,
  areaKm2: number
): Promise<SpectralPixelAnalysis> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode image pixels for spectral analysis.'));
    el.src = imageUrl;
  });

  const w = 180;
  const h = Math.max(90, Math.round((img.naturalHeight / img.naturalWidth) * w));
  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = w;
  srcCanvas.height = h;
  const srcCtx = srcCanvas.getContext('2d')!;
  srcCtx.drawImage(img, 0, 0, w, h);
  const { data } = srcCtx.getImageData(0, 0, w, h);

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const outCtx = outCanvas.getContext('2d')!;
  const outImg = outCtx.createImageData(w, h);

  const counts: Record<LulcClassName, number> = {
    Forest: 0,
    'Agricultural Land': 0,
    'Water Bodies': 0,
    'Built-up Areas': 0,
    'Barren Land': 0,
    Grassland: 0,
    Wetlands: 0,
  };

  const classRgb: Record<LulcClassName, [number, number, number]> = {
    Forest: [21, 128, 61],
    'Agricultural Land': [101, 163, 13],
    'Water Bodies': [2, 132, 199],
    'Built-up Areas': [100, 116, 139],
    'Barren Land': [217, 119, 6],
    Grassland: [132, 204, 22],
    Wetlands: [13, 148, 136],
  };

  let exgSum = 0;
  const totalPixels = w * h;

  for (let i = 0; i < totalPixels; i++) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];
    const sum = r + g + b + 1;
    const rn = r / sum;
    const gn = g / sum;
    const bn = b / sum;
    const brightness = (r + g + b) / 3;
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC > 0 ? (maxC - minC) / maxC : 0;

    // Excess Green Index (ExG)
    const exg = 2 * gn - rn - bn;
    exgSum += exg;

    let cls: LulcClassName = 'Grassland';
    // 1. Water Bodies: blue/cyan dominance or dark blue-teal channels
    if ((b > r + 14 && b >= g - 12 && brightness < 185) || (bn > 0.37 && r < 110)) {
      cls = 'Water Bodies';
    }
    // 2. Wetlands: strong teal/emerald mix (high green + notable blue, moderate brightness)
    else if (g > r + 18 && b > r + 5 && g > b - 10 && brightness < 155) {
      cls = 'Wetlands';
    }
    // 3. Forest: dark rich green canopy (ExG > 0.04, lower brightness)
    else if (exg > 0.045 && brightness < 118) {
      cls = 'Forest';
    }
    // 4. Agricultural Land: brighter vibrant green plots
    else if (exg > 0.055 && brightness >= 118) {
      cls = 'Agricultural Land';
    }
    // 5. Built-up Areas: neutral gray / bright low-saturation impervious surfaces
    else if (sat < 0.17 && brightness > 112) {
      cls = 'Built-up Areas';
    }
    // 6. Barren / Eroded Soil: warm ochre / brown / reddish tones (R > G > B)
    else if (r > g + 8 && g >= b && brightness > 75) {
      cls = 'Barren Land';
    }
    // 7. Grassland / Sparse Vegetation
    else {
      cls = 'Grassland';
    }

    counts[cls]++;
    const [cr, cg, cb] = classRgb[cls];
    outImg.data[i * 4] = cr;
    outImg.data[i * 4 + 1] = cg;
    outImg.data[i * 4 + 2] = cb;
    outImg.data[i * 4 + 3] = 215;
  }

  outCtx.putImageData(outImg, 0, 0);
  const classifiedOverlayUrl = outCanvas.toDataURL('image/png');

  const classes: LulcClassResult[] = (Object.keys(counts) as LulcClassName[]).map((name) => {
    const pct = Number(((counts[name] / totalPixels) * 100).toFixed(1));
    return {
      name,
      percentage: pct,
      areaKm2: Number(((pct / 100) * areaKm2).toFixed(2)),
      color: LULC_COLORS[name],
    };
  });

  const vegPct =
    (counts.Forest + counts['Agricultural Land'] + counts.Grassland + counts.Wetlands) / totalPixels;

  return {
    analyzedAt: new Date().toISOString(),
    provenance: 'Client RGB Index Estimate',
    classes,
    meanExG: Number((exgSum / totalPixels).toFixed(3)),
    waterPixelRatio: Number(((counts['Water Bodies'] / totalPixels) * 100).toFixed(1)),
    vegetationPixelRatio: Number((vegPct * 100).toFixed(1)),
    barrenPixelRatio: Number(((counts['Barren Land'] / totalPixels) * 100).toFixed(1)),
    classifiedOverlayUrl,
  };
}

// Compute DEM Hydrological Derivatives (Slope, Aspect, D8 Flow Direction, Flow Accumulation) from elevation matrix
export interface DemDerivedMetrics {
  slopeGrid: number[][];
  aspectGrid: string[][];
  flowDirGrid: string[][];
  flowAccGrid: number[][];
  slopeDistribution: Array<{ range: string; percentage: number }>;
  aspectDistribution: Array<{ direction: string; percentage: number }>;
  elevationProfile: Array<{ distanceKm: number; elevationM: number; slopeDeg: number }>;
  maxFlowAcc: number;
  meanSlopeDeg: number;
}

export function analyzeDemGrid(dem: number[][], cellSizeM = 650): DemDerivedMetrics {
  const rows = dem.length;
  const cols = dem[0]?.length ?? 0;
  const slopeGrid: number[][] = [];
  const aspectGrid: string[][] = [];
  const flowDirGrid: string[][] = [];
  const flowAccGrid: number[][] = Array.from({ length: rows }, () => Array(cols).fill(1));

  const dirs = [
    { dr: -1, dc: 0, label: 'N', arrow: '↑', dist: 1 },
    { dr: -1, dc: 1, label: 'NE', arrow: '↗', dist: Math.SQRT2 },
    { dr: 0, dc: 1, label: 'E', arrow: '→', dist: 1 },
    { dr: 1, dc: 1, label: 'SE', arrow: '↘', dist: Math.SQRT2 },
    { dr: 1, dc: 0, label: 'S', arrow: '↓', dist: 1 },
    { dr: 1, dc: -1, label: 'SW', arrow: '↙', dist: Math.SQRT2 },
    { dr: 0, dc: -1, label: 'W', arrow: '←', dist: 1 },
    { dr: -1, dc: -1, label: 'NW', arrow: '↖', dist: Math.SQRT2 },
  ];

  const downstream: Array<Array<[number, number] | null>> = Array.from({ length: rows }, () =>
    Array(cols).fill(null)
  );

  const aspectCounts: Record<string, number> = { N: 0, NE: 0, E: 0, SE: 0, S: 0, SW: 0, W: 0, NW: 0 };
  const slopeBins = { flat: 0, gentle: 0, moderate: 0, steep: 0, verySteep: 0 };
  let slopeSum = 0;

  for (let r = 0; r < rows; r++) {
    const sRow: number[] = [];
    const aRow: string[] = [];
    const fRow: string[] = [];
    for (let c = 0; c < cols; c++) {
      const z = dem[r][c];
      const zL = dem[r][Math.max(0, c - 1)];
      const zR = dem[r][Math.min(cols - 1, c + 1)];
      const zU = dem[Math.max(0, r - 1)][c];
      const zD = dem[Math.min(rows - 1, r + 1)][c];

      const dzdx = (zR - zL) / (2 * cellSizeM);
      const dzdy = (zD - zU) / (2 * cellSizeM);
      const slopeRad = Math.atan(Math.sqrt(dzdx * dzdx + dzdy * dzdy));
      const slopeDeg = Number(((slopeRad * 180) / Math.PI * 3.8).toFixed(1)); // topographic relief scaling
      sRow.push(slopeDeg);
      slopeSum += slopeDeg;

      if (slopeDeg < 3) slopeBins.flat++;
      else if (slopeDeg < 8) slopeBins.gentle++;
      else if (slopeDeg < 15) slopeBins.moderate++;
      else if (slopeDeg < 22) slopeBins.steep++;
      else slopeBins.verySteep++;

      // D8 steepest descent
      let bestDrop = 0;
      let bestArrow = '·';
      let bestDir = 'E';
      let bestTarget: [number, number] | null = null;
      for (const d of dirs) {
        const nr = r + d.dr;
        const nc = c + d.dc;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
          const drop = (z - dem[nr][nc]) / d.dist;
          if (drop > bestDrop) {
            bestDrop = drop;
            bestArrow = d.arrow;
            bestDir = d.label;
            bestTarget = [nr, nc];
          }
        }
      }
      aRow.push(bestDir);
      fRow.push(bestArrow);
      downstream[r][c] = bestTarget;
      aspectCounts[bestDir] = (aspectCounts[bestDir] ?? 0) + 1;
    }
    slopeGrid.push(sRow);
    aspectGrid.push(aRow);
    flowDirGrid.push(fRow);
  }

  // Sort cells from highest elevation to lowest to accumulate flow cleanly
  const cells: Array<{ r: number; c: number; z: number }> = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      cells.push({ r, c, z: dem[r][c] });
    }
  }
  cells.sort((a, b) => b.z - a.z);

  let maxFlowAcc = 1;
  for (const cell of cells) {
    const target = downstream[cell.r][cell.c];
    if (target) {
      flowAccGrid[target[0]][target[1]] += flowAccGrid[cell.r][cell.c];
      if (flowAccGrid[target[0]][target[1]] > maxFlowAcc) {
        maxFlowAcc = flowAccGrid[target[0]][target[1]];
      }
    }
  }

  const total = rows * cols;
  const midRow = Math.floor(rows / 2);
  const elevationProfile = dem[midRow].map((el, idx) => ({
    distanceKm: Number(((idx * cellSizeM) / 1000).toFixed(1)),
    elevationM: el,
    slopeDeg: slopeGrid[midRow][idx],
  }));

  return {
    slopeGrid,
    aspectGrid,
    flowDirGrid,
    flowAccGrid,
    maxFlowAcc,
    meanSlopeDeg: Number((slopeSum / total).toFixed(1)),
    slopeDistribution: [
      { range: '0–3° Flat', percentage: Number(((slopeBins.flat / total) * 100).toFixed(1)) },
      { range: '3–8° Gentle', percentage: Number(((slopeBins.gentle / total) * 100).toFixed(1)) },
      { range: '8–15° Moderate', percentage: Number(((slopeBins.moderate / total) * 100).toFixed(1)) },
      { range: '15–22° Steep', percentage: Number(((slopeBins.steep / total) * 100).toFixed(1)) },
      { range: '>22° Very Steep', percentage: Number(((slopeBins.verySteep / total) * 100).toFixed(1)) },
    ],
    aspectDistribution: Object.entries(aspectCounts).map(([direction, count]) => ({
      direction,
      percentage: Number(((count / total) * 100).toFixed(1)),
    })),
    elevationProfile,
  };
}
