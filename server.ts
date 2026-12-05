import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BASE64_LENGTH = 12 * 1024 * 1024; // ~9 MB binary

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function parseApiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : 'Unexpected server error';
  if (msg.includes('GEMINI_API_KEY')) {
    return {
      status: 503,
      message: 'AI analysis service is not configured. Please check GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (msg.includes('403') || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'Gemini API authentication failed. Verify your API key in Settings > Secrets.',
    };
  }
  if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'Gemini API rate limit or quota reached. Please wait a moment and try again.',
    };
  }
  return {
    status: 500,
    message: 'AI geospatial inference encountered an error. Please retry with a valid raster image.',
  };
}

function validateImagePayload(imageBase64: unknown, mimeType: unknown): string | null {
  if (typeof imageBase64 !== 'string' || imageBase64.length < 64) {
    return 'A valid base64-encoded image is required.';
  }
  if (imageBase64.length > MAX_BASE64_LENGTH) {
    return 'Image payload exceeds maximum supported size (9 MB).';
  }
  if (typeof mimeType !== 'string' || !ALLOWED_MIME_TYPES.has(mimeType)) {
    return 'Unsupported image MIME type. Use JPEG, PNG, or WebP.';
  }
  return null;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', aiConfigured: Boolean(process.env.GEMINI_API_KEY) });
  });

  // 1. AI Land Use / Land Cover Classification + Remote Sensing Analysis
  app.post('/api/ai/classify-image', async (req: Request, res: Response) => {
    try {
      const { imageBase64, mimeType, metadata } = req.body ?? {};
      const imgErr = validateImagePayload(imageBase64, mimeType);
      if (imgErr) {
        res.status(400).json({ error: imgErr });
        return;
      }

      const ai = getAiClient();
      const safeMeta = typeof metadata === 'object' && metadata !== null ? metadata : {};
      const areaKm2 =
        typeof safeMeta.areaKm2 === 'number' && safeMeta.areaKm2 > 0 && safeMeta.areaKm2 < 1000000
          ? safeMeta.areaKm2
          : 42.5;
      const sceneName = typeof safeMeta.name === 'string' ? safeMeta.name.slice(0, 120) : 'Uploaded Imagery';
      const hasGeoCoords = Boolean(safeMeta.hasGeoreference);

      const prompt = [
        'You are a remote sensing scientist and GIS hydrologist analyzing an earth observation or aerial image.',
        `Scene label: ${sceneName}. Reference footprint area: ${areaKm2.toFixed(2)} km². Georeferenced coordinates present: ${hasGeoCoords ? 'Yes' : 'No (pixel-space visual analysis only)'}.`,
        'Carefully inspect the image and estimate the Land Use / Land Cover (LULC) distribution across exactly these 7 standard classes:',
        'Forest, Agricultural Land, Water Bodies, Built-up Areas, Barren Land, Grassland, Wetlands.',
        'Ensure the 7 percentages sum strictly to 100.0%.',
        'Also evaluate visible surface water features, vegetation density, bare/eroded soil patches, and hydrologic conservation observations.',
        'Do NOT claim geographic coordinates that are not in metadata, and clearly note limitations of RGB visual inference compared to multispectral NIR/SWIR bands.',
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            { inlineData: { mimeType, data: imageBase64 } },
            { text: prompt },
          ],
        },
        config: {
          systemInstruction:
            'Return strict, scientifically grounded remote-sensing JSON estimates based solely on visible features in the supplied imagery. Never fabricate coordinates.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING, description: 'Concise 2-3 sentence scientific overview of the scene.' },
              classes: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    percentage: { type: Type.NUMBER },
                    confidence: { type: Type.NUMBER, description: '0 to 100 confidence score' },
                    notes: { type: Type.STRING },
                  },
                  required: ['name', 'percentage', 'confidence', 'notes'],
                },
              },
              waterBodyAssessment: { type: Type.STRING },
              vegetationAssessment: { type: Type.STRING },
              erosionAndBarrenAssessment: { type: Type.STRING },
              conservationPriorityAreas: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              spectralLimitationsNote: { type: Type.STRING },
            },
            required: [
              'summary',
              'classes',
              'waterBodyAssessment',
              'vegetationAssessment',
              'erosionAndBarrenAssessment',
              'conservationPriorityAreas',
              'spectralLimitationsNote',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({
        model: 'gemini-4-hydrogen',
        provenance: 'AI Vision Prediction (RGB Visual Inference)',
        analyzedAt: new Date().toISOString(),
        result: parsed,
      });
    } catch (err) {
      const { status, message } = parseApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // 2. Multi-Temporal Change Detection (Before vs After Satellite Images)
  app.post('/api/ai/change-detection', async (req: Request, res: Response) => {
    try {
      const { beforeBase64, beforeMimeType, afterBase64, afterMimeType, beforeDate, afterDate, areaKm2 } =
        req.body ?? {};
      const err1 = validateImagePayload(beforeBase64, beforeMimeType);
      const err2 = validateImagePayload(afterBase64, afterMimeType);
      if (err1 || err2) {
        res.status(400).json({ error: err1 || err2 });
        return;
      }

      const ai = getAiClient();
      const safeBeforeDate = typeof beforeDate === 'string' ? beforeDate.slice(0, 40) : 'Baseline Date';
      const safeAfterDate = typeof afterDate === 'string' ? afterDate.slice(0, 40) : 'Target Date';
      const safeArea = typeof areaKm2 === 'number' && areaKm2 > 0 ? areaKm2 : 42.5;

      const prompt = [
        'You are a remote sensing change-detection analyst comparing two watershed images taken at different dates.',
        `Image 1 (Before): ${safeBeforeDate}. Image 2 (After): ${safeAfterDate}. Estimated footprint: ${safeArea.toFixed(2)} km².`,
        'Compare visible changes in: vegetation cover, water body extent, agricultural land expansion, deforestation/canopy loss, barren land degradation, and built-up urban expansion.',
        'Provide realistic estimated percentage-point deltas (positive for increase, negative for loss) grounded strictly in what is visible between Image 1 and Image 2.',
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            { inlineData: { mimeType: beforeMimeType, data: beforeBase64 } },
            { inlineData: { mimeType: afterMimeType, data: afterBase64 } },
            { text: prompt },
          ],
        },
        config: {
          systemInstruction:
            'Provide objective multi-temporal remote sensing change detection JSON grounded solely in visible differences between the two supplied scenes.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              executiveSummary: { type: Type.STRING },
              overallSeverity: { type: Type.STRING, description: 'Low, Moderate, High, or Critical' },
              metrics: {
                type: Type.OBJECT,
                properties: {
                  vegetationChangePct: { type: Type.NUMBER },
                  waterBodyChangePct: { type: Type.NUMBER },
                  agriculturalChangePct: { type: Type.NUMBER },
                  deforestationPct: { type: Type.NUMBER },
                  landDegradationPct: { type: Type.NUMBER },
                  urbanExpansionPct: { type: Type.NUMBER },
                },
                required: [
                  'vegetationChangePct',
                  'waterBodyChangePct',
                  'agriculturalChangePct',
                  'deforestationPct',
                  'landDegradationPct',
                  'urbanExpansionPct',
                ],
              },
              keyFindings: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              mitigationActions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: ['executiveSummary', 'overallSeverity', 'metrics', 'keyFindings', 'mitigationActions'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({
        model: 'gemini-4-hydrogen',
        provenance: 'AI Multi-Temporal Vision Comparison',
        analyzedAt: new Date().toISOString(),
        result: parsed,
      });
    } catch (err) {
      const { status, message } = parseApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // 3. AI Watershed Development Recommendations Engine
  app.post('/api/ai/recommendations', async (req: Request, res: Response) => {
    try {
      const { watershedContext } = req.body ?? {};
      if (typeof watershedContext !== 'object' || watershedContext === null) {
        res.status(400).json({ error: 'Watershed context parameters are required.' });
        return;
      }

      const ai = getAiClient();
      const serialized = JSON.stringify(watershedContext).slice(0, 6000);

      const prompt = [
        'You are an expert watershed hydrologist and soil conservation planner.',
        'Based on the provided watershed geospatial, topographic (DEM/slope/drainage), hydrological, soil erosion, and land-use parameters, recommend 6 to 8 targeted watershed development interventions selected from:',
        'Check dams, Farm ponds, Percolation ponds, Recharge pits, Contour bunding, Terracing, Afforestation, Gully plugs, Rainwater harvesting, Stream restoration.',
        `Watershed telemetry context: ${serialized}`,
        'For each recommendation include: intervention type, target sub-basin or zone name, approximate coordinate within the watershed bounds, scientific rationale tied directly to slope/stream order/runoff/LULC, expected environmental benefits, estimated treatment area (hectares), priority level (High, Medium, Low), and specific mandatory field verification checks required prior to engineering design.',
        'IMPORTANT: Never certify structural engineering suitability from remote sensing alone; explicitly note geotechnical, soil-bearing, and hydrological field verification steps.',
      ].join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction:
            'Produce structured watershed conservation planning recommendations. Always require field verification, soil testing, hydrological gauging, and licensed civil/hydrological approval before construction.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              planningSummary: { type: Type.STRING },
              engineeringDisclaimer: { type: Type.STRING },
              recommendations: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    measure: { type: Type.STRING },
                    locationLabel: { type: Type.STRING },
                    latitude: { type: Type.NUMBER },
                    longitude: { type: Type.NUMBER },
                    reason: { type: Type.STRING },
                    expectedBenefits: { type: Type.STRING },
                    estimatedAreaHa: { type: Type.NUMBER },
                    priority: { type: Type.STRING, description: 'High, Medium, or Low' },
                    fieldVerificationRequired: { type: Type.STRING },
                  },
                  required: [
                    'id',
                    'measure',
                    'locationLabel',
                    'latitude',
                    'longitude',
                    'reason',
                    'expectedBenefits',
                    'estimatedAreaHa',
                    'priority',
                    'fieldVerificationRequired',
                  ],
                },
              },
            },
            required: ['planningSummary', 'engineeringDisclaimer', 'recommendations'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      res.json({
        model: 'gemini-4-hydrogen',
        provenance: 'AI Decision-Support Recommendation (Requires Field Verification)',
        generatedAt: new Date().toISOString(),
        result: parsed,
      });
    } catch (err) {
      const { status, message } = parseApiError(err);
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GeoWatershed AI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
