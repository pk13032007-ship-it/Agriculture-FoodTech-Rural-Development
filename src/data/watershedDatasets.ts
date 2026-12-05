import { GeoScene, LulcClassName, WatershedBasin } from '../types/watershed';

export const LULC_COLORS: Record<LulcClassName, string> = {
  Forest: '#15803d',
  'Agricultural Land': '#65a30d',
  'Water Bodies': '#0284c7',
  'Built-up Areas': '#64748b',
  'Barren Land': '#d97706',
  Grassland: '#84cc16',
  Wetlands: '#0d9488',
};

export const DEMO_SCENES: GeoScene[] = [
  {
    id: 'demo-s2-2020',
    name: 'Upper Godavari Basin — Baseline (2020)',
    filename: 'S2A_MSIL2A_20200514_T43QBB_TCI.tif',
    sensor: 'Sentinel-2 MSI (Illustrative Demo)',
    acquisitionDate: '2020-05-14',
    provenance: 'Illustrative Demo Dataset',
    hasGeoreference: true,
    crs: 'EPSG:4326 (WGS 84)',
    bounds: { south: 19.935, west: 73.615, north: 20.035, east: 73.755 },
    centerLat: 19.985,
    centerLng: 73.685,
    widthPx: 1408,
    heightPx: 1056,
    bands: 3,
    pixelResolutionM: 10,
    areaKm2: 148.6,
    fileSizeKB: 4280,
    previewUrl: '/src/assets/images/watershed_sat_2020_1796454150075.jpg',
    mimeType: 'image/jpeg',
    georeferenceNotes:
      'Illustrative reference bounding box registered to Upper Godavari–Gangapur sub-basin for GIS overlay demonstration.',
  },
  {
    id: 'demo-s2-2025',
    name: 'Upper Godavari Basin — Recent (2025)',
    filename: 'S2B_MSIL2A_20250518_T43QBB_TCI.tif',
    sensor: 'Sentinel-2 MSI (Illustrative Demo)',
    acquisitionDate: '2025-05-18',
    provenance: 'Illustrative Demo Dataset',
    hasGeoreference: true,
    crs: 'EPSG:4326 (WGS 84)',
    bounds: { south: 19.935, west: 73.615, north: 20.035, east: 73.755 },
    centerLat: 19.985,
    centerLng: 73.685,
    widthPx: 1408,
    heightPx: 1056,
    bands: 3,
    pixelResolutionM: 10,
    areaKm2: 148.6,
    fileSizeKB: 4390,
    previewUrl: '/src/assets/images/watershed_sat_2025_1796454151295.jpg',
    mimeType: 'image/jpeg',
    georeferenceNotes:
      'Co-registered multi-temporal demonstration scene aligned to the 2020 footprint for change detection analysis.',
  },
  {
    id: 'demo-uav-gully',
    name: 'Trimbak Micro-Catchment UAV Orthomosaic',
    filename: 'UAV_ORTHO_TRIMBAK_GULLY_202502.tif',
    sensor: 'Fixed-Wing UAV RGB (Illustrative Demo)',
    acquisitionDate: '2025-02-22',
    provenance: 'Illustrative Demo Dataset',
    hasGeoreference: true,
    crs: 'EPSG:4326 (WGS 84)',
    bounds: { south: 19.942, west: 73.628, north: 19.968, east: 73.662 },
    centerLat: 19.955,
    centerLng: 73.645,
    widthPx: 1408,
    heightPx: 1056,
    bands: 3,
    pixelResolutionM: 0.12,
    areaKm2: 10.4,
    fileSizeKB: 6820,
    previewUrl: '/src/assets/images/watershed_drone_gully_1796454153523.jpg',
    mimeType: 'image/jpeg',
    georeferenceNotes:
      'High-resolution drone demonstration footprint positioned over eroded upland gully slopes.',
  },
  {
    id: 'demo-wetland-basin',
    name: 'Kaveri Riparian Floodplain & Oxbow Wetlands',
    filename: 'S2A_KAVERI_FLOODPLAIN_202501.tif',
    sensor: 'Sentinel-2 MSI (Illustrative Demo)',
    acquisitionDate: '2025-01-19',
    provenance: 'Illustrative Demo Dataset',
    hasGeoreference: true,
    crs: 'EPSG:4326 (WGS 84)',
    bounds: { south: 12.31, west: 75.76, north: 12.40, east: 75.89 },
    centerLat: 12.355,
    centerLng: 75.825,
    widthPx: 1408,
    heightPx: 1056,
    bands: 3,
    pixelResolutionM: 10,
    areaKm2: 112.4,
    fileSizeKB: 3910,
    previewUrl: '/src/assets/images/watershed_wetland_basin_1796454153152.jpg',
    mimeType: 'image/jpeg',
    georeferenceNotes:
      'Illustrative riparian floodplain scene demonstrating wetland and oxbow lake delineation.',
  },
];

// Synthetic 16x16 DEM elevation grid (meters ASL) representing an upland ridge on west sloping to central valley & reservoir on east
const GODAVARI_DEM_GRID: number[][] = [
  [842, 825, 804, 780, 754, 732, 712, 695, 682, 674, 668, 664, 658, 652, 646, 640],
  [834, 814, 791, 765, 738, 716, 696, 680, 668, 660, 654, 649, 644, 639, 634, 629],
  [821, 802, 778, 750, 722, 698, 678, 664, 652, 644, 638, 633, 628, 623, 619, 615],
  [808, 789, 764, 734, 704, 680, 660, 645, 635, 627, 621, 617, 613, 609, 605, 602],
  [796, 775, 748, 718, 688, 662, 642, 628, 618, 612, 607, 603, 599, 596, 593, 590],
  [788, 765, 736, 705, 674, 648, 626, 612, 602, 596, 592, 589, 586, 584, 582, 580],
  [782, 758, 728, 695, 664, 636, 614, 598, 588, 582, 578, 576, 575, 574, 572, 570],
  [779, 754, 724, 691, 658, 629, 606, 589, 577, 571, 568, 567, 566, 565, 564, 562],
  [785, 761, 732, 698, 666, 636, 612, 594, 581, 574, 570, 568, 567, 566, 565, 563],
  [794, 770, 742, 709, 678, 648, 622, 604, 591, 584, 580, 578, 577, 575, 574, 572],
  [805, 782, 754, 722, 692, 662, 636, 617, 605, 597, 593, 590, 588, 586, 584, 582],
  [814, 792, 766, 736, 706, 678, 652, 633, 619, 611, 606, 603, 600, 598, 596, 593],
  [822, 801, 776, 748, 720, 692, 668, 649, 635, 626, 620, 616, 612, 609, 606, 604],
  [830, 810, 786, 760, 733, 708, 684, 665, 651, 641, 635, 630, 625, 621, 617, 614],
  [838, 819, 796, 772, 746, 722, 699, 680, 666, 656, 649, 643, 638, 633, 628, 624],
  [845, 828, 806, 782, 758, 735, 714, 695, 681, 670, 662, 655, 649, 644, 639, 634],
];

const KAVERI_DEM_GRID: number[][] = [
  [1120, 1085, 1045, 1010, 975, 945, 918, 895, 876, 860, 848, 838, 830, 824, 818, 812],
  [1095, 1060, 1022, 986, 954, 924, 898, 875, 858, 844, 832, 823, 816, 810, 805, 800],
  [1065, 1032, 995, 960, 928, 900, 876, 855, 838, 825, 815, 808, 801, 796, 791, 787],
  [1035, 1002, 968, 935, 904, 878, 855, 835, 820, 809, 800, 793, 788, 783, 779, 775],
  [1005, 975, 942, 910, 882, 856, 835, 817, 804, 794, 786, 780, 775, 771, 767, 764],
  [982, 952, 920, 890, 862, 838, 818, 802, 790, 781, 774, 769, 764, 760, 757, 754],
  [964, 934, 904, 875, 848, 824, 805, 790, 779, 771, 765, 760, 756, 753, 750, 748],
  [952, 924, 894, 865, 838, 815, 796, 782, 772, 764, 758, 754, 751, 748, 746, 744],
  [948, 920, 890, 862, 835, 812, 794, 780, 770, 762, 756, 752, 749, 747, 745, 743],
  [956, 928, 898, 870, 844, 822, 804, 790, 779, 771, 766, 762, 758, 755, 752, 750],
  [970, 942, 912, 884, 858, 835, 817, 802, 791, 783, 777, 772, 768, 765, 762, 759],
  [990, 962, 932, 902, 876, 852, 833, 818, 806, 797, 790, 785, 780, 776, 773, 770],
  [1014, 985, 954, 924, 896, 872, 852, 835, 823, 813, 805, 799, 794, 789, 785, 781],
  [1040, 1010, 978, 948, 920, 895, 874, 856, 842, 831, 822, 815, 809, 804, 799, 795],
  [1068, 1038, 1005, 974, 945, 918, 896, 878, 862, 850, 840, 832, 825, 819, 814, 809],
  [1096, 1065, 1032, 1000, 970, 942, 920, 900, 884, 870, 859, 850, 842, 835, 829, 824],
];

export const WATERSHED_BASINS: WatershedBasin[] = [
  {
    id: 'upper-godavari',
    name: 'Upper Godavari–Gangapur Watershed',
    region: 'Sahyadri Foothills, Nashik District, India',
    provenance: 'Illustrative Demo Dataset',
    center: [19.985, 73.685],
    zoom: 12,
    bounds: { south: 19.935, west: 73.615, north: 20.035, east: 73.755 },
    totalAreaKm2: 148.6,
    waterBodyCoveragePct: 9.4,
    vegetationCoveragePct: 54.2,
    soilMoistureIndexPct: 41.8,
    annualRainfallMm: 1142,
    groundwaterRechargeMcm: 18.7,
    groundwaterPotentialLabel: 'Moderate-High',
    watershedHealthScore: 68,
    conservationAreaKm2: 34.8,
    elevationMinM: 562,
    elevationMaxM: 845,
    meanSlopeDeg: 9.8,
    drainageDensityKmPerKm2: 2.64,
    maxStreamOrder: 4,
    demGrid: GODAVARI_DEM_GRID,
    baselineLulc: [
      { name: 'Forest', percentage: 31.4, areaKm2: 46.66, color: LULC_COLORS.Forest },
      { name: 'Agricultural Land', percentage: 33.8, areaKm2: 50.23, color: LULC_COLORS['Agricultural Land'] },
      { name: 'Water Bodies', percentage: 9.4, areaKm2: 13.97, color: LULC_COLORS['Water Bodies'] },
      { name: 'Built-up Areas', percentage: 8.6, areaKm2: 12.78, color: LULC_COLORS['Built-up Areas'] },
      { name: 'Barren Land', percentage: 7.5, areaKm2: 11.15, color: LULC_COLORS['Barren Land'] },
      { name: 'Grassland', percentage: 6.1, areaKm2: 9.06, color: LULC_COLORS.Grassland },
      { name: 'Wetlands', percentage: 3.2, areaKm2: 4.75, color: LULC_COLORS.Wetlands },
    ],
    rainfallSeries: [
      { month: 'Jan', rainfallMm: 6, runoffMm: 1, soilMoisturePct: 31, groundwaterLevelM: 9.8 },
      { month: 'Feb', rainfallMm: 4, runoffMm: 0.5, soilMoisturePct: 26, groundwaterLevelM: 10.6 },
      { month: 'Mar', rainfallMm: 8, runoffMm: 1, soilMoisturePct: 21, groundwaterLevelM: 11.7 },
      { month: 'Apr', rainfallMm: 14, runoffMm: 2, soilMoisturePct: 18, groundwaterLevelM: 12.9 },
      { month: 'May', rainfallMm: 32, runoffMm: 6, soilMoisturePct: 22, groundwaterLevelM: 13.2 },
      { month: 'Jun', rainfallMm: 198, runoffMm: 52, soilMoisturePct: 48, groundwaterLevelM: 10.1 },
      { month: 'Jul', rainfallMm: 342, runoffMm: 124, soilMoisturePct: 68, groundwaterLevelM: 6.4 },
      { month: 'Aug', rainfallMm: 276, runoffMm: 98, soilMoisturePct: 71, groundwaterLevelM: 5.2 },
      { month: 'Sep', rainfallMm: 168, runoffMm: 49, soilMoisturePct: 62, groundwaterLevelM: 5.8 },
      { month: 'Oct', rainfallMm: 64, runoffMm: 14, soilMoisturePct: 49, groundwaterLevelM: 6.9 },
      { month: 'Nov', rainfallMm: 21, runoffMm: 4, soilMoisturePct: 41, groundwaterLevelM: 7.9 },
      { month: 'Dec', rainfallMm: 9, runoffMm: 1.5, soilMoisturePct: 35, groundwaterLevelM: 8.8 },
    ],
    multiYearLulcTrend: [
      { year: '2019', forest: 35.8, agriculture: 31.2, water: 11.4, builtUp: 5.8, barren: 5.6 },
      { year: '2020', forest: 34.9, agriculture: 31.9, water: 11.2, builtUp: 6.3, barren: 5.9 },
      { year: '2021', forest: 34.0, agriculture: 32.4, water: 10.6, builtUp: 6.9, barren: 6.3 },
      { year: '2022', forest: 33.1, agriculture: 33.0, water: 10.1, builtUp: 7.4, barren: 6.7 },
      { year: '2023', forest: 32.4, agriculture: 33.4, water: 9.8, builtUp: 8.0, barren: 7.1 },
      { year: '2025', forest: 31.4, agriculture: 33.8, water: 9.4, builtUp: 8.6, barren: 7.5 },
    ],
    subBasins: [
      {
        id: 'SW-1',
        name: 'Western Upland Ridge (Trimbak Slopes)',
        areaKm2: 41.2,
        meanElevationM: 764,
        meanSlopeDeg: 17.4,
        drainageDensity: 3.42,
        streamOrderMax: 3,
        erosionRisk: 'Severe',
        soilLossTonsHaYr: 24.6,
        rechargePotential: 'Low',
        runoffCoeff: 0.48,
        conservationPriority: 'Critical',
      },
      {
        id: 'SW-2',
        name: 'Central Gangapur Reservoir Valley',
        areaKm2: 38.5,
        meanElevationM: 604,
        meanSlopeDeg: 5.1,
        drainageDensity: 2.18,
        streamOrderMax: 4,
        erosionRisk: 'Low',
        soilLossTonsHaYr: 5.2,
        rechargePotential: 'High',
        runoffCoeff: 0.28,
        conservationPriority: 'Moderate',
      },
      {
        id: 'SW-3',
        name: 'Southern Agricultural Terraces',
        areaKm2: 42.1,
        meanElevationM: 642,
        meanSlopeDeg: 8.6,
        drainageDensity: 2.55,
        streamOrderMax: 3,
        erosionRisk: 'High',
        soilLossTonsHaYr: 16.4,
        rechargePotential: 'Moderate',
        runoffCoeff: 0.36,
        conservationPriority: 'High',
      },
      {
        id: 'SW-4',
        name: 'Eastern Peri-Urban Catchment',
        areaKm2: 26.8,
        meanElevationM: 586,
        meanSlopeDeg: 4.2,
        drainageDensity: 1.94,
        streamOrderMax: 2,
        erosionRisk: 'Moderate',
        soilLossTonsHaYr: 9.8,
        rechargePotential: 'Moderate',
        runoffCoeff: 0.54,
        conservationPriority: 'High',
      },
    ],
    geoJson: {
      boundary: {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: { name: 'Upper Godavari–Gangapur Watershed', areaKm2: 148.6, order: 4 },
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [73.618, 20.025],
                  [73.658, 20.034],
                  [73.715, 20.031],
                  [73.752, 20.008],
                  [73.748, 19.962],
                  [73.712, 19.938],
                  [73.652, 19.941],
                  [73.619, 19.968],
                  [73.618, 20.025],
                ],
              ],
            },
          },
        ],
      },
      rivers: {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: { name: 'Godavari Main Channel', streamOrder: 4, lengthKm: 18.4 },
            geometry: {
              type: 'LineString',
              coordinates: [
                [73.621, 19.998],
                [73.645, 19.994],
                [73.668, 19.985],
                [73.694, 19.983],
                [73.725, 19.978],
                [73.750, 19.974],
              ],
            },
          },
          {
            type: 'Feature',
            properties: { name: 'Kashyapi North Tributary', streamOrder: 3, lengthKm: 9.2 },
            geometry: {
              type: 'LineString',
              coordinates: [
                [73.655, 20.029],
                [73.669, 20.014],
                [73.681, 19.998],
                [73.688, 19.986],
              ],
            },
          },
          {
            type: 'Feature',
            properties: { name: 'South Trimbak Feeder Stream', streamOrder: 2, lengthKm: 7.6 },
            geometry: {
              type: 'LineString',
              coordinates: [
                [73.638, 19.949],
                [73.656, 19.963],
                [73.671, 19.976],
                [73.682, 19.984],
              ],
            },
          },
        ],
      },
      waterBodies: {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: { name: 'Gangapur Reservoir Basin', type: 'Reservoir', areaKm2: 11.4 },
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [73.669, 19.991],
                  [73.691, 19.995],
                  [73.709, 19.988],
                  [73.702, 19.976],
                  [73.681, 19.974],
                  [73.666, 19.982],
                  [73.669, 19.991],
                ],
              ],
            },
          },
          {
            type: 'Feature',
            properties: { name: 'Upland Farm Pond Cluster', type: 'Percolation Tank', areaKm2: 1.2 },
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [73.642, 19.956],
                  [73.650, 19.958],
                  [73.652, 19.951],
                  [73.644, 19.950],
                  [73.642, 19.956],
                ],
              ],
            },
          },
        ],
      },
      agriculture: {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: { name: 'Southern Irrigated Farmland', cropType: 'Vineyards & Millet', areaKm2: 28.4 },
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [73.672, 19.970],
                  [73.732, 19.972],
                  [73.738, 19.946],
                  [73.678, 19.944],
                  [73.672, 19.970],
                ],
              ],
            },
          },
          {
            type: 'Feature',
            properties: { name: 'Northeast Valley Cropland', cropType: 'Seasonal Cereals', areaKm2: 21.8 },
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [73.694, 20.024],
                  [73.741, 20.019],
                  [73.744, 19.994],
                  [73.698, 19.998],
                  [73.694, 20.024],
                ],
              ],
            },
          },
        ],
      },
      forests: {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: { name: 'Sahyadri Western Forest Reserve', canopyDensity: 'Dense (>65%)', areaKm2: 46.6 },
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [73.622, 20.022],
                  [73.658, 20.025],
                  [73.662, 19.988],
                  [73.648, 19.964],
                  [73.624, 19.971],
                  [73.622, 20.022],
                ],
              ],
            },
          },
        ],
      },
      drainage: {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: { name: 'First-Order Gully Network A', streamOrder: 1, erosionRisk: 'Severe' },
            geometry: {
              type: 'LineString',
              coordinates: [
                [73.628, 20.015],
                [73.638, 20.008],
                [73.649, 20.001],
                [73.658, 19.992],
              ],
            },
          },
          {
            type: 'Feature',
            properties: { name: 'First-Order Gully Network B', streamOrder: 1, erosionRisk: 'High' },
            geometry: {
              type: 'LineString',
              coordinates: [
                [73.631, 19.974],
                [73.643, 19.976],
                [73.655, 19.981],
                [73.667, 19.984],
              ],
            },
          },
          {
            type: 'Feature',
            properties: { name: 'Eastern Stormwater Drainage', streamOrder: 2, erosionRisk: 'Moderate' },
            geometry: {
              type: 'LineString',
              coordinates: [
                [73.736, 20.009],
                [73.722, 19.998],
                [73.711, 19.987],
              ],
            },
          },
        ],
      },
      contours: {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: { elevationM: 760, label: '760 m' },
            geometry: {
              type: 'LineString',
              coordinates: [
                [73.632, 20.026],
                [73.636, 20.002],
                [73.634, 19.974],
                [73.640, 19.951],
              ],
            },
          },
          {
            type: 'Feature',
            properties: { elevationM: 680, label: '680 m' },
            geometry: {
              type: 'LineString',
              coordinates: [
                [73.654, 20.028],
                [73.659, 20.005],
                [73.657, 19.978],
                [73.664, 19.948],
              ],
            },
          },
          {
            type: 'Feature',
            properties: { elevationM: 600, label: '600 m' },
            geometry: {
              type: 'LineString',
              coordinates: [
                [73.688, 20.025],
                [73.694, 20.002],
                [73.714, 19.981],
                [73.718, 19.946],
              ],
            },
          },
        ],
      },
    },
    baselineRecommendations: [
      {
        id: 'rec-checkdam-01',
        measure: 'Check Dams',
        locationLabel: 'Kashyapi 2nd-Order Tributary Confluence (SW-1 / SW-2)',
        latitude: 20.004,
        longitude: 73.672,
        reason:
          'Moderate channel gradient (4.8%) with high monsoon peak discharge and high upstream siltation load threatening central reservoir capacity.',
        expectedBenefits:
          'Slows monsoon runoff velocity, traps upland sediment, and increases localized shallow aquifer recharge by an estimated 18–25%.',
        estimatedAreaHa: 320,
        priority: 'High',
        fieldVerificationRequired:
          'Requires geotechnical foundation bore testing, bank stability survey, 25-year return flood peak discharge gauging, and civil hydrologist approval.',
        provenance: 'Illustrative Demo Dataset',
      },
      {
        id: 'rec-gullyplug-02',
        measure: 'Gully Plugs',
        locationLabel: 'Western Upland Ridge First-Order Gullies (SW-1)',
        latitude: 20.009,
        longitude: 73.638,
        reason:
          'Steep slopes (>16°) with thinned tree cover and severe simulated sheet-to-gully soil loss (24.6 t/ha/yr).',
        expectedBenefits:
          'Stabilizes active gully head-cuts, retains topsoil moisture, and supports natural shrub regeneration along eroded channels.',
        estimatedAreaHa: 185,
        priority: 'High',
        fieldVerificationRequired:
          'Requires on-site gully cross-section profiling, loose-boulder availability check, and soil shear strength assessment.',
        provenance: 'Illustrative Demo Dataset',
      },
      {
        id: 'rec-contourbund-03',
        measure: 'Contour Bunding',
        locationLabel: 'Southern Agricultural Terraces (SW-3)',
        latitude: 19.958,
        longitude: 73.694,
        reason:
          'Cultivated fields on 6–10° slopes experiencing moderate topsoil wash during intense June–August rainfall events.',
        expectedBenefits:
          'Reduces overland sheet flow length, improves in-situ root-zone soil moisture retention, and boosts dry-spell crop resilience.',
        estimatedAreaHa: 640,
        priority: 'High',
        fieldVerificationRequired:
          'Requires precision topographic contour leveling survey, soil infiltration rate testing, and farmer land-parcel consent.',
        provenance: 'Illustrative Demo Dataset',
      },
      {
        id: 'rec-percolation-04',
        measure: 'Percolation Ponds',
        locationLabel: 'Eastern Peri-Urban Piedmont Zone (SW-4)',
        latitude: 19.992,
        longitude: 73.724,
        reason:
          'Expanding impervious built-up surfaces (+2.8 percentage points since 2019) elevating urban stormwater runoff coefficient to 0.54.',
        expectedBenefits:
          'Captures excess monsoon runoff before discharge, replenishes declining local borewell tables, and attenuates downstream flooding.',
        estimatedAreaHa: 210,
        priority: 'Medium',
        fieldVerificationRequired:
          'Requires hydrogeological aquifer permeability logging, water-table depth monitoring, and municipal land-use clearance.',
        provenance: 'Illustrative Demo Dataset',
      },
      {
        id: 'rec-afforestation-05',
        measure: 'Afforestation',
        locationLabel: 'Degraded Western Canopy Patches (SW-1)',
        latitude: 19.978,
        longitude: 73.636,
        reason:
          'Multi-temporal comparison indicates ~4.4 percentage point canopy reduction since 2019 with exposed ochre soil slopes.',
        expectedBenefits:
          'Restores canopy rainfall interception, binds shallow regolith via native root networks, and lowers overland sediment yield.',
        estimatedAreaHa: 410,
        priority: 'High',
        fieldVerificationRequired:
          'Requires native species ecological suitability survey, soil pH/nutrient testing, and local forest department coordination.',
        provenance: 'Illustrative Demo Dataset',
      },
      {
        id: 'rec-farmponds-06',
        measure: 'Farm Ponds',
        locationLabel: 'Northeast Valley Smallholder Croplands (SW-3)',
        latitude: 20.008,
        longitude: 73.715,
        reason:
          'Low winter soil moisture (<26% in Feb–Apr) creates protective irrigation deficits for post-monsoon crops.',
        expectedBenefits:
          'Harvests localized farm runoff for supplemental drip/protective irrigation during critical dry spells.',
        estimatedAreaHa: 290,
        priority: 'Medium',
        fieldVerificationRequired:
          'Requires subsoil clay/seepage testing (to assess lining need), catchment yield verification, and site drainage layout.',
        provenance: 'Illustrative Demo Dataset',
      },
    ],
  },
  {
    id: 'kaveri-foothills',
    name: 'Kaveri Riparian & Foothill Catchment',
    region: 'Kodagu–Mysuru Transition Basin, Karnataka, India',
    provenance: 'Illustrative Demo Dataset',
    center: [12.355, 75.825],
    zoom: 12,
    bounds: { south: 12.31, west: 75.76, north: 12.40, east: 75.89 },
    totalAreaKm2: 112.4,
    waterBodyCoveragePct: 12.6,
    vegetationCoveragePct: 67.8,
    soilMoistureIndexPct: 58.4,
    annualRainfallMm: 1865,
    groundwaterRechargeMcm: 24.3,
    groundwaterPotentialLabel: 'High',
    watershedHealthScore: 81,
    conservationAreaKm2: 19.2,
    elevationMinM: 743,
    elevationMaxM: 1120,
    meanSlopeDeg: 11.2,
    drainageDensityKmPerKm2: 3.12,
    maxStreamOrder: 4,
    demGrid: KAVERI_DEM_GRID,
    baselineLulc: [
      { name: 'Forest', percentage: 44.2, areaKm2: 49.68, color: LULC_COLORS.Forest },
      { name: 'Agricultural Land', percentage: 24.5, areaKm2: 27.54, color: LULC_COLORS['Agricultural Land'] },
      { name: 'Water Bodies', percentage: 12.6, areaKm2: 14.16, color: LULC_COLORS['Water Bodies'] },
      { name: 'Wetlands', percentage: 7.4, areaKm2: 8.32, color: LULC_COLORS.Wetlands },
      { name: 'Grassland', percentage: 5.1, areaKm2: 5.73, color: LULC_COLORS.Grassland },
      { name: 'Built-up Areas', percentage: 3.9, areaKm2: 4.38, color: LULC_COLORS['Built-up Areas'] },
      { name: 'Barren Land', percentage: 2.3, areaKm2: 2.59, color: LULC_COLORS['Barren Land'] },
    ],
    rainfallSeries: [
      { month: 'Jan', rainfallMm: 12, runoffMm: 2, soilMoisturePct: 44, groundwaterLevelM: 6.4 },
      { month: 'Feb', rainfallMm: 15, runoffMm: 2, soilMoisturePct: 39, groundwaterLevelM: 7.1 },
      { month: 'Mar', rainfallMm: 28, runoffMm: 5, soilMoisturePct: 37, groundwaterLevelM: 7.8 },
      { month: 'Apr', rainfallMm: 64, runoffMm: 14, soilMoisturePct: 42, groundwaterLevelM: 7.9 },
      { month: 'May', rainfallMm: 132, runoffMm: 36, soilMoisturePct: 54, groundwaterLevelM: 6.8 },
      { month: 'Jun', rainfallMm: 365, runoffMm: 142, soilMoisturePct: 76, groundwaterLevelM: 4.1 },
      { month: 'Jul', rainfallMm: 488, runoffMm: 210, soilMoisturePct: 84, groundwaterLevelM: 2.8 },
      { month: 'Aug', rainfallMm: 344, runoffMm: 138, soilMoisturePct: 81, groundwaterLevelM: 2.9 },
      { month: 'Sep', rainfallMm: 186, runoffMm: 62, soilMoisturePct: 71, groundwaterLevelM: 3.6 },
      { month: 'Oct', rainfallMm: 148, runoffMm: 46, soilMoisturePct: 65, groundwaterLevelM: 4.2 },
      { month: 'Nov', rainfallMm: 62, runoffMm: 16, soilMoisturePct: 56, groundwaterLevelM: 5.0 },
      { month: 'Dec', rainfallMm: 21, runoffMm: 4, soilMoisturePct: 48, groundwaterLevelM: 5.8 },
    ],
    multiYearLulcTrend: [
      { year: '2019', forest: 46.8, agriculture: 22.8, water: 13.0, builtUp: 2.9, barren: 1.9 },
      { year: '2020', forest: 46.2, agriculture: 23.1, water: 12.9, builtUp: 3.1, barren: 2.0 },
      { year: '2021', forest: 45.7, agriculture: 23.5, water: 12.8, builtUp: 3.3, barren: 2.1 },
      { year: '2022', forest: 45.1, agriculture: 23.9, water: 12.7, builtUp: 3.5, barren: 2.1 },
      { year: '2023', forest: 44.6, agriculture: 24.2, water: 12.7, builtUp: 3.7, barren: 2.2 },
      { year: '2025', forest: 44.2, agriculture: 24.5, water: 12.6, builtUp: 3.9, barren: 2.3 },
    ],
    subBasins: [
      {
        id: 'KW-1',
        name: 'Upper Shola Forest Headwaters',
        areaKm2: 39.4,
        meanElevationM: 982,
        meanSlopeDeg: 18.2,
        drainageDensity: 3.65,
        streamOrderMax: 3,
        erosionRisk: 'Moderate',
        soilLossTonsHaYr: 9.4,
        rechargePotential: 'High',
        runoffCoeff: 0.31,
        conservationPriority: 'Moderate',
      },
      {
        id: 'KW-2',
        name: 'Meandering Oxbow Floodplain',
        areaKm2: 43.8,
        meanElevationM: 778,
        meanSlopeDeg: 3.4,
        drainageDensity: 2.84,
        streamOrderMax: 4,
        erosionRisk: 'Low',
        soilLossTonsHaYr: 4.1,
        rechargePotential: 'High',
        runoffCoeff: 0.24,
        conservationPriority: 'High',
      },
      {
        id: 'KW-3',
        name: 'Agroforestry & Plantation Slopes',
        areaKm2: 29.2,
        meanElevationM: 856,
        meanSlopeDeg: 12.6,
        drainageDensity: 2.91,
        streamOrderMax: 3,
        erosionRisk: 'High',
        soilLossTonsHaYr: 14.2,
        rechargePotential: 'Moderate',
        runoffCoeff: 0.39,
        conservationPriority: 'High',
      },
    ],
    geoJson: {
      boundary: {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: { name: 'Kaveri Riparian Catchment', areaKm2: 112.4, order: 4 },
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [75.765, 12.392],
                  [75.818, 12.398],
                  [75.882, 12.388],
                  [75.886, 12.326],
                  [75.835, 12.313],
                  [75.772, 12.322],
                  [75.765, 12.392],
                ],
              ],
            },
          },
        ],
      },
      rivers: {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: { name: 'Kaveri Meander Channel', streamOrder: 4, lengthKm: 16.2 },
            geometry: {
              type: 'LineString',
              coordinates: [
                [75.768, 12.382],
                [75.792, 12.374],
                [75.814, 12.362],
                [75.836, 12.354],
                [75.858, 12.339],
                [75.884, 12.332],
              ],
            },
          },
        ],
      },
      waterBodies: {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: { name: 'Oxbow Riparian Wetland', type: 'Oxbow Lake', areaKm2: 6.4 },
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [75.808, 12.369],
                  [75.826, 12.366],
                  [75.834, 12.352],
                  [75.816, 12.349],
                  [75.808, 12.369],
                ],
              ],
            },
          },
        ],
      },
      agriculture: {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: { name: 'Paddy & Shade-Coffee Belt', cropType: 'Paddy / Agroforestry', areaKm2: 27.5 },
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [75.835, 12.386],
                  [75.878, 12.381],
                  [75.876, 12.348],
                  [75.838, 12.358],
                  [75.835, 12.386],
                ],
              ],
            },
          },
        ],
      },
      forests: {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: { name: 'Kodagu Upland Evergreen Reserve', canopyDensity: 'Very Dense (>75%)', areaKm2: 49.7 },
            geometry: {
              type: 'Polygon',
              coordinates: [
                [
                  [75.770, 12.388],
                  [75.812, 12.390],
                  [75.805, 12.335],
                  [75.774, 12.329],
                  [75.770, 12.388],
                ],
              ],
            },
          },
        ],
      },
      drainage: {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: { name: 'Foothill Feeder Channel', streamOrder: 2, erosionRisk: 'Moderate' },
            geometry: {
              type: 'LineString',
              coordinates: [
                [75.782, 12.344],
                [75.801, 12.350],
                [75.815, 12.358],
              ],
            },
          },
        ],
      },
      contours: {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: { elevationM: 960, label: '960 m' },
            geometry: {
              type: 'LineString',
              coordinates: [
                [75.782, 12.391],
                [75.786, 12.362],
                [75.784, 12.326],
              ],
            },
          },
          {
            type: 'Feature',
            properties: { elevationM: 840, label: '840 m' },
            geometry: {
              type: 'LineString',
              coordinates: [
                [75.822, 12.392],
                [75.826, 12.358],
                [75.824, 12.321],
              ],
            },
          },
        ],
      },
    },
    baselineRecommendations: [
      {
        id: 'rec-stream-01',
        measure: 'Stream Restoration',
        locationLabel: 'Oxbow Floodplain Riparian Corridor (KW-2)',
        latitude: 12.358,
        longitude: 75.821,
        reason:
          'Active bank scouring along meandering reaches during heavy July monsoon inflows (488 mm/month).',
        expectedBenefits:
          'Protects riparian wetlands, stabilizes riverbanks with native vetiver/bamboo bio-engineering, and preserves floodplain flood-buffering.',
        estimatedAreaHa: 340,
        priority: 'High',
        fieldVerificationRequired:
          'Requires river cross-section bathymetry, high-flood-level (HFL) validation, and biodiversity impact review.',
        provenance: 'Illustrative Demo Dataset',
      },
      {
        id: 'rec-terracing-02',
        measure: 'Terracing',
        locationLabel: 'Agroforestry Plantation Slopes (KW-3)',
        latitude: 12.371,
        longitude: 75.856,
        reason:
          'Slopes averaging 12.6° under intense monsoon rainfall experience elevated topsoil erosion (14.2 t/ha/yr).',
        expectedBenefits:
          'Breaks slope length, prevents shallow landslides, and conserves fertile organic topsoil across plantations.',
        estimatedAreaHa: 480,
        priority: 'High',
        fieldVerificationRequired:
          'Requires geotechnical slope-stability assessment, subsoil drainage design, and agronomist sign-off.',
        provenance: 'Illustrative Demo Dataset',
      },
      {
        id: 'rec-rechargepit-03',
        measure: 'Recharge Pits',
        locationLabel: 'Eastern Foothill Habitations (KW-3)',
        latitude: 12.342,
        longitude: 75.869,
        reason:
          'Localized pre-monsoon water table drawdown in rural settlements despite high seasonal precipitation.',
        expectedBenefits:
          'Captures rooftop and farmyard rainwater directly into weathered gneissic aquifers.',
        estimatedAreaHa: 125,
        priority: 'Medium',
        fieldVerificationRequired:
          'Requires percolation rate testing, filter media sizing, and local groundwater quality screening.',
        provenance: 'Illustrative Demo Dataset',
      },
    ],
  },
];
