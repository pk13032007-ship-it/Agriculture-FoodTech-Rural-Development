import React, { useState } from 'react';
import {
  Compass,
  Download,
  Droplets,
  FileText,
  GitCompare,
  Layers,
  LayoutDashboard,
  Map as MapIcon,
  Menu,
  Mountain,
  ScanSearch,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { GeoScene, NavPageId, WatershedBasin } from '../types/watershed';

interface NavItem {
  id: NavPageId;
  label: string;
  section: 'Overview' | 'Geospatial' | 'Planning';
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', section: 'Overview', icon: LayoutDashboard },
  { id: 'map', label: 'Interactive GIS Map', section: 'Overview', icon: MapIcon },
  { id: 'upload', label: 'Geo-Coded Image Upload', section: 'Geospatial', icon: Upload },
  { id: 'analysis', label: 'Image Analysis', section: 'Geospatial', icon: ScanSearch },
  { id: 'classification', label: 'Land Use Classification', section: 'Geospatial', icon: Layers },
  { id: 'watershed', label: 'Watershed Analysis', section: 'Geospatial', icon: Mountain },
  { id: 'water', label: 'Water Resource Monitoring', section: 'Geospatial', icon: Droplets },
  { id: 'change-detection', label: 'Change Detection', section: 'Geospatial', icon: GitCompare },
  { id: 'recommendations', label: 'AI Recommendations', section: 'Planning', icon: Sparkles },
  { id: 'reports', label: 'Reports and Analytics', section: 'Planning', icon: FileText },
];

const NAV_SECTIONS: Array<NavItem['section']> = ['Overview', 'Geospatial', 'Planning'];

interface LayoutShellProps {
  activePage: NavPageId;
  onSelectPage: (page: NavPageId) => void;
  basins: WatershedBasin[];
  activeBasin: WatershedBasin;
  onSelectBasin: (id: string) => void;
  activeScene: GeoScene;
  onQuickExportPdf: () => void;
  children: React.ReactNode;
}

export const LayoutShell: React.FC<LayoutShellProps> = ({
  activePage,
  onSelectPage,
  basins,
  activeBasin,
  onSelectBasin,
  activeScene,
  onQuickExportPdf,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const currentNav = NAV_ITEMS.find((n) => n.id === activePage) ?? NAV_ITEMS[0];

  const renderNavGroups = (onAfterSelect?: () => void) => (
    <div className="space-y-5">
      {NAV_SECTIONS.map((section) => {
        const items = NAV_ITEMS.filter((item) => item.section === section);
        return (
          <div key={section}>
            <div className="px-3 pb-1.5 text-[11px] font-medium tracking-wide text-teal-200/60">
              {section}
            </div>
            <div className="space-y-0.5">
              {items.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectPage(item.id);
                      onAfterSelect?.();
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-[13px] font-medium transition-colors whitespace-nowrap ${
                      isActive
                        ? 'bg-teal-500/20 text-white'
                        : 'text-slate-300 hover:bg-white/6 hover:text-white'
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isActive ? 'text-teal-300' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F4F7F9] text-slate-900">
      {/* Deep Hydrological Slate-Teal Sidebar (Desktop) */}
      <aside className="hidden w-64 shrink-0 flex-col bg-[#0B242A] text-slate-100 lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-white/10 px-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-teal-500/20 text-teal-300 ring-1 ring-teal-400/30">
            <Compass className="h-4.5 w-4.5" />
          </div>
          <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap">
            GeoWatershed AI
          </span>
        </div>

        {/* Study Basin Selector */}
        <div className="border-b border-white/10 px-4 py-3.5">
          <label
            htmlFor="basin-selector"
            className="block text-[11px] font-medium text-teal-200/70"
          >
            Active Study Basin
          </label>
          <select
            id="basin-selector"
            value={activeBasin.id}
            onChange={(e) => onSelectBasin(e.target.value)}
            className="mt-1.5 w-full rounded-md border border-white/15 bg-white/8 px-2.5 py-1.5 text-xs font-medium text-white focus:border-teal-400 focus:outline-none"
          >
            {basins.map((b) => (
              <option key={b.id} value={b.id} className="bg-[#0B242A] text-white">
                {b.name}
              </option>
            ))}
          </select>
          <div className="mt-1.5 truncate font-mono text-[11px] tabular-nums text-slate-400">
            {activeBasin.totalAreaKm2} km² · {activeBasin.elevationMinM}–{activeBasin.elevationMaxM} m
          </div>
        </div>

        {/* Grouped Navigation Menu */}
        <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Primary navigation">
          {renderNavGroups()}
        </nav>

        {/* Active Raster Footer */}
        <div className="border-t border-white/10 bg-black/15 px-4 py-3 text-xs">
          <div className="text-[11px] text-teal-200/70">Active Imagery</div>
          <div className="mt-0.5 truncate font-medium text-white" title={activeScene.name}>
            {activeScene.name}
          </div>
          <div className="mt-0.5 truncate font-mono text-[11px] text-slate-400">
            {activeScene.hasGeoreference ? activeScene.crs : 'Ungeoreferenced Raster'}
          </div>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[1000] flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-[#0B242A] text-slate-100 shadow-xl">
            <div className="flex h-14 items-center justify-between border-b border-white/10 px-4">
              <span className="font-display text-base font-bold text-white">
                GeoWatershed AI
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded p-1.5 text-slate-300 hover:bg-white/10"
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="border-b border-white/10 p-4">
              <select
                value={activeBasin.id}
                onChange={(e) => onSelectBasin(e.target.value)}
                className="w-full rounded-md border border-white/15 bg-white/10 px-2.5 py-1.5 text-xs font-medium text-white"
              >
                {basins.map((b) => (
                  <option key={b.id} value={b.id} className="bg-[#0B242A] text-white">
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <nav className="flex-1 overflow-y-auto p-3">
              {renderNavGroups(() => setMobileMenuOpen(false))}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Viewport */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Crisp 3-Zone Top Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200/90 bg-white/95 px-4 backdrop-blur-sm lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-md border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden text-slate-400 sm:inline whitespace-nowrap">
                {activeBasin.name}
              </span>
              <span className="hidden text-slate-300 sm:inline">/</span>
              <h1 className="truncate font-display text-base font-semibold text-slate-900">
                {currentNav.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onQuickExportPdf}
              className="inline-flex items-center gap-1.5 rounded-md bg-teal-700 px-4 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-teal-800"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export PDF Report</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
};
