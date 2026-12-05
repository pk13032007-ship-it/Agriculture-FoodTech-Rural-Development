import { jsPDF } from 'jspdf';
import {
  ChangeDetectionReport,
  GeoScene,
  LulcClassResult,
  WatershedBasin,
  WatershedRecommendation,
} from '../types/watershed';

interface PdfReportPayload {
  basin: WatershedBasin;
  activeScene: GeoScene;
  activeLulc: LulcClassResult[];
  lulcProvenance: string;
  recommendations: WatershedRecommendation[];
  changeReport: ChangeDetectionReport | null;
  projectNotes: string;
}

export function generateWatershedPdfReport(payload: PdfReportPayload): void {
  const { basin, activeScene, activeLulc, lulcProvenance, recommendations, changeReport, projectNotes } =
    payload;

  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  let y = 18;

  const checkPageBreak = (neededMm: number) => {
    if (y + neededMm > 278) {
      doc.addPage();
      y = 18;
    }
  };

  // Header Banner
  doc.setFillColor(15, 118, 110); // Deep emerald-teal
  doc.rect(0, 0, pageWidth, 34, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('GeoWatershed AI — Watershed Assessment Report', margin, 15);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`${basin.name} | ${basin.region}`, margin, 22);
  doc.setFontSize(8.5);
  doc.text(
    `Generated: ${new Date().toLocaleDateString()} | Active Imagery: ${activeScene.filename} | Provenance: ${basin.provenance}`,
    margin,
    29
  );

  y = 44;
  doc.setTextColor(15, 23, 42);

  // Section 1: Project Area & Imagery Metadata
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('1. Project Area & Geo-Coded Imagery Summary', margin, y);
  y += 6;
  doc.setDrawColor(203, 213, 225);
  doc.line(margin, y, pageWidth - margin, y);
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const coordText = activeScene.bounds
    ? `Lat ${activeScene.bounds.south.toFixed(4)}° to ${activeScene.bounds.north.toFixed(4)}°, Lng ${activeScene.bounds.west.toFixed(4)}° to ${activeScene.bounds.east.toFixed(4)}° (${activeScene.crs})`
    : 'No embedded geographic coordinates (Pixel-space analysis only)';

  const metaLines = [
    `Watershed Area: ${basin.totalAreaKm2.toFixed(1)} km²   |   Elevation Range: ${basin.elevationMinM}–${basin.elevationMaxM} m ASL   |   Mean Slope: ${basin.meanSlopeDeg}°`,
    `Active Scene: ${activeScene.name} (${activeScene.sensor}, Acquired: ${activeScene.acquisitionDate})`,
    `Spatial Footprint: ${coordText}`,
    `Resolution & Dimensions: ${activeScene.widthPx} × ${activeScene.heightPx} px, ${activeScene.bands} bands, ${activeScene.pixelResolutionM ? `${activeScene.pixelResolutionM} m/px` : 'Resolution unspecified'}`,
    `Watershed Health Index (Weighted Composite): ${basin.watershedHealthScore}/100   |   Priority Conservation Area: ${basin.conservationAreaKm2} km²`,
  ];

  for (const line of metaLines) {
    const wrapped = doc.splitTextToSize(line, contentWidth);
    doc.text(wrapped, margin, y);
    y += wrapped.length * 4.8 + 1;
  }

  if (projectNotes.trim()) {
    y += 2;
    doc.setFont('helvetica', 'italic');
    const wrappedNotes = doc.splitTextToSize(`Analyst Notes: ${projectNotes.trim()}`, contentWidth);
    doc.text(wrappedNotes, margin, y);
    y += wrappedNotes.length * 4.6 + 2;
    doc.setFont('helvetica', 'normal');
  }

  // Section 2: Land Use & Land Cover Classification
  y += 5;
  checkPageBreak(55);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(`2. Land Use & Land Cover (LULC) Distribution`, margin, y);
  y += 4.5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Classification Source: ${lulcProvenance}`, margin, y);
  doc.setTextColor(15, 23, 42);
  y += 5;

  // Table header
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, y - 3.5, contentWidth, 6.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('Land Cover Class', margin + 2, y + 1);
  doc.text('Share (%)', margin + 72, y + 1);
  doc.text('Area (km²)', margin + 100, y + 1);
  doc.text('Visual Distribution', margin + 130, y + 1);
  y += 7;

  doc.setFont('helvetica', 'normal');
  for (const item of activeLulc) {
    doc.text(item.name, margin + 2, y);
    doc.text(`${item.percentage.toFixed(1)}%`, margin + 72, y);
    doc.text(`${item.areaKm2.toFixed(2)}`, margin + 100, y);
    // Horizontal bar chart inside PDF
    doc.setFillColor(226, 232, 240);
    doc.rect(margin + 130, y - 3, 44, 3.2, 'F');
    doc.setFillColor(15, 118, 110);
    doc.rect(margin + 130, y - 3, Math.max(1, (item.percentage / 100) * 44), 3.2, 'F');
    y += 5.8;
  }

  // Section 3: Drainage, Hydrology & Soil Erosion Assessment
  y += 5;
  checkPageBreak(55);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('3. Watershed Hydrology, Drainage & Soil Erosion (Simulated Estimates)', margin, y);
  y += 6;
  doc.setDrawColor(203, 213, 225);
  doc.line(margin, y, pageWidth - margin, y);
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const hydroLines = [
    `Annual Rainfall: ${basin.annualRainfallMm} mm/yr   |   Surface Water Coverage: ${basin.waterBodyCoveragePct}%   |   Soil Moisture Index: ${basin.soilMoistureIndexPct}%`,
    `Groundwater Recharge Potential: ${basin.groundwaterPotentialLabel} (~${basin.groundwaterRechargeMcm} MCM/yr)   |   Drainage Density: ${basin.drainageDensityKmPerKm2} km/km² (Order ${basin.maxStreamOrder})`,
  ];
  for (const line of hydroLines) {
    const wrapped = doc.splitTextToSize(line, contentWidth);
    doc.text(wrapped, margin, y);
    y += wrapped.length * 4.8 + 1;
  }

  y += 2;
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, y - 3.5, contentWidth, 6.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('Sub-Basin', margin + 2, y + 1);
  doc.text('Area (km²)', margin + 68, y + 1);
  doc.text('Mean Slope', margin + 92, y + 1);
  doc.text('Soil Loss (t/ha/yr)', margin + 118, y + 1);
  doc.text('Erosion Risk', margin + 154, y + 1);
  y += 7;

  doc.setFont('helvetica', 'normal');
  for (const sb of basin.subBasins) {
    checkPageBreak(8);
    doc.text(`${sb.id}: ${sb.name.slice(0, 34)}`, margin + 2, y);
    doc.text(`${sb.areaKm2.toFixed(1)}`, margin + 68, y);
    doc.text(`${sb.meanSlopeDeg.toFixed(1)}°`, margin + 92, y);
    doc.text(`${sb.soilLossTonsHaYr.toFixed(1)}`, margin + 118, y);
    doc.text(sb.erosionRisk, margin + 154, y);
    y += 5.5;
  }

  // Section 4: Multi-Temporal Change Detection (if available)
  if (changeReport) {
    y += 6;
    checkPageBreak(40);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('4. Multi-Temporal Change Detection Summary', margin, y);
    y += 6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    const cdText = [
      `Comparison Window: ${changeReport.beforeDate} vs ${changeReport.afterDate} | Severity: ${changeReport.overallSeverity} | Source: ${changeReport.provenance}`,
      `Deltas: Vegetation ${changeReport.metrics.vegetationChangePct > 0 ? '+' : ''}${changeReport.metrics.vegetationChangePct}%, Water ${changeReport.metrics.waterBodyChangePct > 0 ? '+' : ''}${changeReport.metrics.waterBodyChangePct}%, Urban +${changeReport.metrics.urbanExpansionPct}%, Degradation +${changeReport.metrics.landDegradationPct}%`,
      changeReport.executiveSummary,
    ];
    for (const line of cdText) {
      const wrapped = doc.splitTextToSize(line, contentWidth);
      doc.text(wrapped, margin, y);
      y += wrapped.length * 4.5 + 1.5;
    }
  }

  // Section 5: Watershed Development Recommendations
  y += 6;
  checkPageBreak(45);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(`${changeReport ? '5' : '4'}. Watershed Development Recommendations`, margin, y);
  y += 6;

  // Mandatory Engineering Caution Box
  doc.setFillColor(254, 243, 199);
  doc.setDrawColor(217, 119, 6);
  doc.rect(margin, y - 2, contentWidth, 16, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(146, 64, 14);
  doc.text('MANDATORY ENGINEERING & FIELD VERIFICATION NOTICE', margin + 3, y + 3);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  const disclaimer = doc.splitTextToSize(
    'Remote sensing and AI-based recommendations are preliminary planning indicators only. They do NOT certify structural or engineering suitability. Field verification, geotechnical soil investigation, hydrological gauging, and licensed civil/hydrological expert approval are mandatory prior to any construction.',
    contentWidth - 6
  );
  doc.text(disclaimer, margin + 3, y + 7.5);
  doc.setTextColor(15, 23, 42);
  y += 20;

  for (const rec of recommendations) {
    checkPageBreak(26);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(
      `${rec.measure} — ${rec.locationLabel}  [${rec.priority} Priority | ~${rec.estimatedAreaHa} ha]`,
      margin,
      y
    );
    y += 4.5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(
      `Coords: ${rec.latitude.toFixed(4)}°N, ${rec.longitude.toFixed(4)}°E  |  Source: ${rec.provenance}`,
      margin,
      y
    );
    doc.setTextColor(15, 23, 42);
    y += 4.5;
    const reasonWrapped = doc.splitTextToSize(`Rationale: ${rec.reason} Benefits: ${rec.expectedBenefits}`, contentWidth);
    doc.text(reasonWrapped, margin, y);
    y += reasonWrapped.length * 4.2 + 1;
    doc.setFont('helvetica', 'italic');
    const verWrapped = doc.splitTextToSize(`Field Checks: ${rec.fieldVerificationRequired}`, contentWidth);
    doc.text(verWrapped, margin, y);
    doc.setFont('helvetica', 'normal');
    y += verWrapped.length * 4.2 + 4;
  }

  // Footer page numbers
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `GeoWatershed AI — Sustainable Watershed Planning Report  |  Page ${p} of ${totalPages}`,
      margin,
      290
    );
  }

  const safeName = basin.id.replace(/[^a-z0-9-_]/gi, '_');
  doc.save(`GeoWatershed_Report_${safeName}_${new Date().toISOString().slice(0, 10)}.pdf`);
}
