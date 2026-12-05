import { useState } from 'react';
import { DEMO_SCENES, WATERSHED_BASINS } from './data/watershedDatasets';
import {
  ChangeDetectionReport,
  DrawnPolygonItem,
  GeoScene,
  MapMarkerItem,
  NavPageId,
  WatershedRecommendation,
} from './types/watershed';
import { LayoutShell } from './components/LayoutShell';
import { DashboardPage } from './pages/DashboardPage';
import { GeoUploadPage } from './pages/GeoUploadPage';
import { ImageAnalysisPage } from './pages/ImageAnalysisPage';
import { InteractiveMapPage } from './pages/InteractiveMapPage';
import { LandUseClassificationPage } from './pages/LandUseClassificationPage';
import { WatershedAnalysisPage } from './pages/WatershedAnalysisPage';
import { WaterResourcePage } from './pages/WaterResourcePage';
import { ChangeDetectionPage } from './pages/ChangeDetectionPage';
import { RecommendationsPage } from './pages/RecommendationsPage';
import { ReportsAnalyticsPage } from './pages/ReportsAnalyticsPage';
import { generateWatershedPdfReport } from './utils/pdfReport';

export default function App() {
  const [activePage, setActivePage] = useState<NavPageId>('dashboard');
  const [activeBasinId, setActiveBasinId] = useState<string>(WATERSHED_BASINS[0].id);
  const [scenes, setScenes] = useState<GeoScene[]>(DEMO_SCENES);
  const [activeSceneId, setActiveSceneId] = useState<string>(DEMO_SCENES[0].id);
  const [markers, setMarkers] = useState<MapMarkerItem[]>([
    {
      id: 'init-gauge-1',
      label: 'Gangapur Outflow Gauge',
      category: 'Water Gauge',
      lat: 19.9835,
      lng: 73.696,
      notes: 'Reference surface water monitoring point',
      createdAt: '2026-01-15T08:00:00Z',
    },
  ]);
  const [drawnPolygons, setDrawnPolygons] = useState<DrawnPolygonItem[]>([]);
  const [recommendationsByBasin, setRecommendationsByBasin] = useState<
    Record<string, WatershedRecommendation[]>
  >({
    [WATERSHED_BASINS[0].id]: WATERSHED_BASINS[0].baselineRecommendations,
    [WATERSHED_BASINS[1].id]: WATERSHED_BASINS[1].baselineRecommendations,
  });
  const [changeReport, setChangeReport] = useState<ChangeDetectionReport | null>(null);

  const activeBasin =
    WATERSHED_BASINS.find((b) => b.id === activeBasinId) ?? WATERSHED_BASINS[0];
  const activeScene = scenes.find((s) => s.id === activeSceneId) ?? scenes[0];
  const activeRecommendations =
    recommendationsByBasin[activeBasin.id] ?? activeBasin.baselineRecommendations;

  const activeLulc =
    activeScene.aiClassification?.classes ??
    activeScene.spectralAnalysis?.classes ??
    activeBasin.baselineLulc;
  const lulcProvenance = activeScene.aiClassification
    ? activeScene.aiClassification.provenance
    : activeScene.spectralAnalysis
      ? activeScene.spectralAnalysis.provenance
      : activeBasin.provenance;

  const handleSelectBasin = (basinId: string) => {
    setActiveBasinId(basinId);
    if (basinId === 'kaveri-foothills') {
      setActiveSceneId('demo-wetland-basin');
    } else {
      setActiveSceneId('demo-s2-2020');
    }
  };

  const handleAddScene = (newScene: GeoScene) => {
    setScenes((prev) => [newScene, ...prev]);
  };

  const handleUpdateScene = (updated: GeoScene) => {
    setScenes((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
  };

  const handleAddMarker = (marker: MapMarkerItem) => {
    setMarkers((prev) => [...prev, marker]);
  };

  const handleRemoveMarker = (id: string) => {
    setMarkers((prev) => prev.filter((m) => m.id !== id));
  };

  const handleAddDrawnPolygon = (poly: DrawnPolygonItem) => {
    setDrawnPolygons((prev) => [...prev, poly]);
  };

  const handleRemoveDrawnPolygon = (id: string) => {
    setDrawnPolygons((prev) => prev.filter((p) => p.id !== id));
  };

  const handleSetRecommendations = (recs: WatershedRecommendation[]) => {
    setRecommendationsByBasin((prev) => ({
      ...prev,
      [activeBasin.id]: recs,
    }));
  };

  const handleQuickExportPdf = () => {
    generateWatershedPdfReport({
      basin: activeBasin,
      activeScene,
      activeLulc,
      lulcProvenance,
      recommendations: activeRecommendations,
      changeReport,
      projectNotes: 'Exported directly from GeoWatershed AI workbench.',
    });
  };

  return (
    <LayoutShell
      activePage={activePage}
      onSelectPage={setActivePage}
      basins={WATERSHED_BASINS}
      activeBasin={activeBasin}
      onSelectBasin={handleSelectBasin}
      activeScene={activeScene}
      onQuickExportPdf={handleQuickExportPdf}
    >
      {activePage === 'dashboard' && (
        <DashboardPage
          basin={activeBasin}
          activeScene={activeScene}
          activeLulc={activeLulc}
          lulcProvenance={lulcProvenance}
          markers={markers}
          drawnPolygons={drawnPolygons}
          recommendations={activeRecommendations}
          onAddMarker={handleAddMarker}
          onAddDrawnPolygon={handleAddDrawnPolygon}
          onNavigate={setActivePage}
        />
      )}

      {activePage === 'upload' && (
        <GeoUploadPage
          scenes={scenes}
          activeScene={activeScene}
          activeBasin={activeBasin}
          onAddScene={handleAddScene}
          onUpdateScene={handleUpdateScene}
          onSelectScene={setActiveSceneId}
          onNavigate={setActivePage}
        />
      )}

      {activePage === 'analysis' && (
        <ImageAnalysisPage
          scenes={scenes}
          activeScene={activeScene}
          onSelectScene={setActiveSceneId}
          onUpdateScene={handleUpdateScene}
          onNavigate={setActivePage}
        />
      )}

      {activePage === 'map' && (
        <InteractiveMapPage
          basin={activeBasin}
          activeScene={activeScene}
          markers={markers}
          drawnPolygons={drawnPolygons}
          recommendations={activeRecommendations}
          onAddMarker={handleAddMarker}
          onRemoveMarker={handleRemoveMarker}
          onAddDrawnPolygon={handleAddDrawnPolygon}
          onRemoveDrawnPolygon={handleRemoveDrawnPolygon}
        />
      )}

      {activePage === 'classification' && (
        <LandUseClassificationPage
          basin={activeBasin}
          scenes={scenes}
          activeScene={activeScene}
          onSelectScene={setActiveSceneId}
          onUpdateScene={handleUpdateScene}
        />
      )}

      {activePage === 'watershed' && <WatershedAnalysisPage basin={activeBasin} />}

      {activePage === 'water' && <WaterResourcePage basin={activeBasin} />}

      {activePage === 'change-detection' && (
        <ChangeDetectionPage
          scenes={scenes}
          onAddScene={handleAddScene}
          changeReport={changeReport}
          onSetChangeReport={setChangeReport}
        />
      )}

      {activePage === 'recommendations' && (
        <RecommendationsPage
          basin={activeBasin}
          activeScene={activeScene}
          activeLulc={activeLulc}
          recommendations={activeRecommendations}
          onSetRecommendations={handleSetRecommendations}
          onNavigate={setActivePage}
        />
      )}

      {activePage === 'reports' && (
        <ReportsAnalyticsPage
          basin={activeBasin}
          activeScene={activeScene}
          activeLulc={activeLulc}
          lulcProvenance={lulcProvenance}
          recommendations={activeRecommendations}
          changeReport={changeReport}
        />
      )}
    </LayoutShell>
  );
}
