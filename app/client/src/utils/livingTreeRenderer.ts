/**
 * Living Botanical Tree Engine — HTML5 <canvas> 60fps HiDPI Renderer
 * Procedural organic branching, 3-layer foliage depth, 6 distinct biological growth stages,
 * 4 natural lighting atmospheres, continuous-phase traveling wind waves, sculpted ancient roots,
 * 3-tier clumped meadow grass, wildflowers, mossy river stones, butterflies, and 3D tumbling leaves.
 * Zero external image assets. Deterministic via mulberry32 PRNG.
 */

export type TreeStageIndex = 0 | 1 | 2 | 3 | 4 | 5;
export type ResolvedAtmosphere = 'day' | 'dawn' | 'sunset' | 'night';
export type AtmospherePreset = 'auto' | ResolvedAtmosphere;

export interface AtmosphereMeta {
  mode: ResolvedAtmosphere;
  label: string;
  shortLabel: string;
  overlayScrimClass: string;
  bgFallbackClass: string;
}

export const ATMOSPHERE_META: Record<ResolvedAtmosphere, AtmosphereMeta> = {
  dawn: {
    mode: 'dawn',
    label: 'Bình minh sương sớm',
    shortLabel: 'Bình minh',
    overlayScrimClass: 'bg-[#2A1F24]/52 text-[#FFF8F2]',
    bgFallbackClass: 'bg-[#F0D3C4] dark:bg-[#2A2334]',
  },
  day: {
    mode: 'day',
    label: 'Ban ngày nắng dịu',
    shortLabel: 'Ban ngày',
    overlayScrimClass: 'bg-[#1B241E]/52 text-[#FAF9F4]',
    bgFallbackClass: 'bg-[#D8EAE9] dark:bg-[#1B2E36]',
  },
  sunset: {
    mode: 'sunset',
    label: 'Hoàng hôn hổ phách',
    shortLabel: 'Hoàng hôn',
    overlayScrimClass: 'bg-[#261918]/58 text-[#FFF5E8]',
    bgFallbackClass: 'bg-[#D68E6C] dark:bg-[#2F2126]',
  },
  night: {
    mode: 'night',
    label: 'Đêm sao đom đóm',
    shortLabel: 'Đêm sao',
    overlayScrimClass: 'bg-[#0C1524]/68 text-[#F2EFE8]',
    bgFallbackClass: 'bg-[#122036]',
  },
};

export function resolveAtmosphere(
  preset: AtmospherePreset,
  date: Date = new Date()
): ResolvedAtmosphere {
  if (preset !== 'auto') return preset;
  const hour = date.getHours();
  if (hour >= 5 && hour < 8) return 'dawn';
  if (hour >= 8 && hour < 16) return 'day';
  if (hour >= 16 && hour < 19) return 'sunset';
  return 'night';
}

/* ---------------------------------------------------------------------------
   Deterministic PRNG (mulberry32) & Math Helpers
   --------------------------------------------------------------------------- */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/* ---------------------------------------------------------------------------
   Atmosphere Color Palettes
   --------------------------------------------------------------------------- */
interface ScenePalette {
  skyTop: string;
  skyMid: string;
  skyHorizon: string;
  mistColor: string;
  mistOpacity: number;
  celestialCore: string;
  celestialGlow: string;
  beamColor: string;
  beamAlpha: number;
  cloudFill: string;
  cloudAlpha: number;
  // Epic Alpine Valley & Snow-Capped Peaks
  peakDark: string;
  peakMid: string;
  snowLit: string;
  snowShadow: string;
  valleyFar: string;
  valleyMid: string;
  valleyDeep: string;
  riverBody: string;
  riverGlint: string;
  seaCloudTop: string;
  seaCloudShadow: string;
  seaCloudAlpha: number;
  // Weathered Cliff Ledge & Emerald Moss
  cliffLight: string;
  cliffMid: string;
  cliffDark: string;
  cliffRim: string;
  cliffCrack: string;
  mossLight: string;
  mossMid: string;
  mossDeep: string;
  soilTop: string;
  soilDeep: string;
  stoneLight: string;
  stoneMid: string;
  stoneDark: string;
  shadowColor: string;
  shadowAlpha: number;
  dappleLight: string;
  barkShadow: string;
  barkMid: string;
  barkLight: string;
  barkRim: string;
  barkGrain: string;
  leafShades: [string, string, string, string, string];
  leafVein: string;
  leafRim: string;
  leafRimAlpha: number;
  leafFallColors: [string, string, string];
  blossomOuter: string;
  blossomInner: string;
  blossomCore: string;
  fruitBodyTop: string;
  fruitBodyMid: string;
  fruitBodyBot: string;
  fruitGlow: string;
  fruitHighlight: string;
  vineColor: string;
  vineLeaf: string;
  vineLeafBright: string;
  grassDark: string;
  grassMid: string;
  grassLight: string;
  grassSunTip: string;
  wildflowerWhite: string;
  wildflowerCream: string;
  wildflowerCore: string;
  butterflyPrimary: string;
  butterflyAccent: string;
  moteColor: string;
  windRibbonColor: string;
  lightDirX: number;
}

const PALETTES: Record<ResolvedAtmosphere, ScenePalette> = {
  day: {
    skyTop: '#6FA9D4',
    skyMid: '#B9DCE8',
    skyHorizon: '#F8F0DC',
    mistColor: '#F4F7F8',
    mistOpacity: 0.34,
    celestialCore: '#FFFDF0',
    celestialGlow: '#FCE29B',
    beamColor: '#FFF6D0',
    beamAlpha: 0.26,
    cloudFill: '#FFFFFF',
    cloudAlpha: 0.64,
    peakDark: '#6A839C',
    peakMid: '#8EA6BC',
    snowLit: '#FDFEFF',
    snowShadow: '#C7D9EA',
    valleyFar: '#5D8094',
    valleyMid: '#486F7A',
    valleyDeep: '#2F5056',
    riverBody: '#8FC8DF',
    riverGlint: '#FFFBE4',
    seaCloudTop: '#FFFFFF',
    seaCloudShadow: '#C9DCE8',
    seaCloudAlpha: 0.78,
    cliffLight: '#8E928E',
    cliffMid: '#636867',
    cliffDark: '#3A3E3F',
    cliffRim: '#CFD4C8',
    cliffCrack: '#222627',
    mossLight: '#58BA84',
    mossMid: '#2D8A61',
    mossDeep: '#185A43',
    soilTop: '#564133',
    soilDeep: '#32241B',
    stoneLight: '#9FA39E',
    stoneMid: '#727773',
    stoneDark: '#444947',
    shadowColor: '#12221B',
    shadowAlpha: 0.34,
    dappleLight: '#D8F2B0',
    barkShadow: '#2E1F16',
    barkMid: '#563D2B',
    barkLight: '#805E44',
    barkRim: '#C49F77',
    barkGrain: '#1D120C',
    leafShades: ['#133B2C', '#1F5940', '#317A53', '#53A066', '#88C879'],
    leafVein: '#A6D992',
    leafRim: '#EBF8BC',
    leafRimAlpha: 0.28,
    leafFallColors: ['#3F8254', '#69AB68', '#B8C46A'],
    blossomOuter: '#FFF7F5',
    blossomInner: '#F4BCC5',
    blossomCore: '#EBB956',
    fruitBodyTop: '#FFF2B2',
    fruitBodyMid: '#F2B93B',
    fruitBodyBot: '#C97F1E',
    fruitGlow: '#FFD96B',
    fruitHighlight: '#FFFFFF',
    vineColor: '#2E6E52',
    vineLeaf: '#489A6D',
    vineLeafBright: '#78C78D',
    grassDark: '#1E4C39',
    grassMid: '#327554',
    grassLight: '#5AA372',
    grassSunTip: '#A5D88B',
    wildflowerWhite: '#FFFDF7',
    wildflowerCream: '#FCEAA8',
    wildflowerCore: '#E5A93B',
    butterflyPrimary: '#FFF6D8',
    butterflyAccent: '#F0B65B',
    moteColor: '#FFF4C2',
    windRibbonColor: 'rgba(255, 253, 244, 0.56)',
    lightDirX: 0.78,
  },
  dawn: {
    skyTop: '#47557B',
    skyMid: '#BC8D93',
    skyHorizon: '#FBD7B4',
    mistColor: '#FDE6D2',
    mistOpacity: 0.5,
    celestialCore: '#FFF3DE',
    celestialGlow: '#F7B48B',
    beamColor: '#FFE0B8',
    beamAlpha: 0.26,
    cloudFill: '#FFE6D4',
    cloudAlpha: 0.56,
    peakDark: '#695C78',
    peakMid: '#8F7B91',
    snowLit: '#FFF1E2',
    snowShadow: '#C2A8BC',
    valleyFar: '#6C5D74',
    valleyMid: '#4F4E62',
    valleyDeep: '#333845',
    riverBody: '#E2B4A6',
    riverGlint: '#FFF4DA',
    seaCloudTop: '#FFEBE0',
    seaCloudShadow: '#C8A5B0',
    seaCloudAlpha: 0.82,
    cliffLight: '#8E8486',
    cliffMid: '#635C62',
    cliffDark: '#3A353C',
    cliffRim: '#DFBAAC',
    cliffCrack: '#241F26',
    mossLight: '#5EB383',
    mossMid: '#317E5D',
    mossDeep: '#1A4E3F',
    soilTop: '#563F36',
    soilDeep: '#32231F',
    stoneLight: '#A29698',
    stoneMid: '#766E74',
    stoneDark: '#47424A',
    shadowColor: '#1E1624',
    shadowAlpha: 0.34,
    dappleLight: '#FBE0BA',
    barkShadow: '#30201D',
    barkMid: '#5A4036',
    barkLight: '#8A6252',
    barkRim: '#E2AC8F',
    barkGrain: '#1E1210',
    leafShades: ['#163B34', '#255B4C', '#3C7E63', '#68A476', '#BDCA8E'],
    leafVein: '#C0D6A6',
    leafRim: '#FFDCC2',
    leafRimAlpha: 0.36,
    leafFallColors: ['#448266', '#7BA87A', '#DFBD8E'],
    blossomOuter: '#FFF4F2',
    blossomInner: '#F5B5BF',
    blossomCore: '#F2BC61',
    fruitBodyTop: '#FFF0BA',
    fruitBodyMid: '#F3B449',
    fruitBodyBot: '#C87826',
    fruitGlow: '#FFD37A',
    fruitHighlight: '#FFFDF2',
    vineColor: '#306652',
    vineLeaf: '#54916E',
    vineLeafBright: '#90C494',
    grassDark: '#1E463B',
    grassMid: '#366E56',
    grassLight: '#6DA179',
    grassSunTip: '#D2D49C',
    wildflowerWhite: '#FFF7F0',
    wildflowerCream: '#FBDFA6',
    wildflowerCore: '#E8A54A',
    butterflyPrimary: '#FFF2E4',
    butterflyAccent: '#F0A88A',
    moteColor: '#FFE5C4',
    windRibbonColor: 'rgba(255, 238, 224, 0.54)',
    lightDirX: 0.85,
  },
  sunset: {
    skyTop: '#212846',
    skyMid: '#9B4F4B',
    skyHorizon: '#F9BA66',
    mistColor: '#F8C67D',
    mistOpacity: 0.36,
    celestialCore: '#FFF3C4',
    celestialGlow: '#F7933E',
    beamColor: '#FFD67D',
    beamAlpha: 0.34,
    cloudFill: '#FCD6A2',
    cloudAlpha: 0.54,
    peakDark: '#4D3B56',
    peakMid: '#7D515E',
    snowLit: '#FFE4BA',
    snowShadow: '#9E7385',
    valleyFar: '#5A4054',
    valleyMid: '#3F3443',
    valleyDeep: '#24222D',
    riverBody: '#E29E63',
    riverGlint: '#FFF1B8',
    seaCloudTop: '#FFE4B8',
    seaCloudShadow: '#A87478',
    seaCloudAlpha: 0.84,
    cliffLight: '#85756D',
    cliffMid: '#584D4A',
    cliffDark: '#2E282A',
    cliffRim: '#F2B46D',
    cliffCrack: '#1A1517',
    mossLight: '#58B478',
    mossMid: '#267855',
    mossDeep: '#124938',
    soilTop: '#4A3123',
    soilDeep: '#281811',
    stoneLight: '#968276',
    stoneMid: '#685B55',
    stoneDark: '#3A3230',
    shadowColor: '#160E14',
    shadowAlpha: 0.4,
    dappleLight: '#F7C972',
    barkShadow: '#231612',
    barkMid: '#4A3122',
    barkLight: '#825436',
    barkRim: '#F6B462',
    barkGrain: '#140B08',
    leafShades: ['#113328', '#1F533B', '#38744A', '#6B9854', '#D9B65B'],
    leafVein: '#C9BE74',
    leafRim: '#FFE084',
    leafRimAlpha: 0.56,
    leafFallColors: ['#447B4D', '#8EA054', '#E6AC4C'],
    blossomOuter: '#FFF0E6',
    blossomInner: '#F4A9A1',
    blossomCore: '#F7BD52',
    fruitBodyTop: '#FFF3BA',
    fruitBodyMid: '#F5AE35',
    fruitBodyBot: '#C46F18',
    fruitGlow: '#FFC959',
    fruitHighlight: '#FFFDF0',
    vineColor: '#296045',
    vineLeaf: '#4D8E5D',
    vineLeafBright: '#B0BF6B',
    grassDark: '#1A3B2B',
    grassMid: '#316546',
    grassLight: '#6F9556',
    grassSunTip: '#E6C66C',
    wildflowerWhite: '#FFF2E4',
    wildflowerCream: '#F9CF7E',
    wildflowerCore: '#E59632',
    butterflyPrimary: '#FFECC2',
    butterflyAccent: '#EB964C',
    moteColor: '#FFD98A',
    windRibbonColor: 'rgba(255, 224, 178, 0.54)',
    lightDirX: 0.65,
  },
  night: {
    skyTop: '#060D1A',
    skyMid: '#0F2138',
    skyHorizon: '#1D3954',
    mistColor: '#3B6482',
    mistOpacity: 0.26,
    celestialCore: '#FAF3D6',
    celestialGlow: '#8FB7D6',
    beamColor: '#B8DCF2',
    beamAlpha: 0.14,
    cloudFill: '#4C6D8A',
    cloudAlpha: 0.24,
    peakDark: '#102033',
    peakMid: '#1C344D',
    snowLit: '#D3E6F6',
    snowShadow: '#496B88',
    valleyFar: '#12263A',
    valleyMid: '#0C1D2D',
    valleyDeep: '#07121E',
    riverBody: '#4B7B9D',
    riverGlint: '#E2F2FF',
    seaCloudTop: '#8FB4D1',
    seaCloudShadow: '#233F58',
    seaCloudAlpha: 0.42,
    cliffLight: '#4F6170',
    cliffMid: '#34424E',
    cliffDark: '#1B242C',
    cliffRim: '#8FB0C6',
    cliffCrack: '#0E151B',
    mossLight: '#3F8E72',
    mossMid: '#1F5C4C',
    mossDeep: '#103630',
    soilTop: '#261E19',
    soilDeep: '#14100D',
    stoneLight: '#5C6F7D',
    stoneMid: '#3D4C58',
    stoneDark: '#222C35',
    shadowColor: '#03080E',
    shadowAlpha: 0.52,
    dappleLight: '#6B99AD',
    barkShadow: '#130D0B',
    barkMid: '#291F1B',
    barkLight: '#453832',
    barkRim: '#849DB2',
    barkGrain: '#0B0706',
    leafShades: ['#09211E', '#133B33', '#205B4B', '#357D66', '#61AA8E'],
    leafVein: '#75B096',
    leafRim: '#B4D9EB',
    leafRimAlpha: 0.3,
    leafFallColors: ['#266454', '#418670', '#70B095'],
    blossomOuter: '#EDEAF0',
    blossomInner: '#CAA2B2',
    blossomCore: '#F4CB73',
    fruitBodyTop: '#FFF7C8',
    fruitBodyMid: '#F5BC42',
    fruitBodyBot: '#C77E1F',
    fruitGlow: '#FFE07A',
    fruitHighlight: '#FFFFFF',
    vineColor: '#1E5245',
    vineLeaf: '#347A65',
    vineLeafBright: '#62A88C',
    grassDark: '#0D2923',
    grassMid: '#1B493E',
    grassLight: '#337260',
    grassSunTip: '#70AA95',
    wildflowerWhite: '#DCE8EC',
    wildflowerCream: '#D9D4AE',
    wildflowerCore: '#E8C568',
    butterflyPrimary: '#E4F0F5',
    butterflyAccent: '#9BC2D6',
    moteColor: '#FFE585',
    windRibbonColor: 'rgba(194, 224, 245, 0.38)',
    lightDirX: 0.72,
  },
};

/* ---------------------------------------------------------------------------
   Botanical Skeleton & Ecology Data Structures
   --------------------------------------------------------------------------- */
interface BranchNode {
  id: number;
  parentId: number;
  parentT: number;
  depth: number;
  baseAngle: number;
  length: number;
  startWidth: number;
  endWidth: number;
  curveBias: number;
  swayFactor: number;
  phase: number;
  // Computed per frame:
  x0: number;
  y0: number;
  cx: number;
  cy: number;
  x1: number;
  y1: number;
  liveAngle: number;
}

interface SubRootStrand {
  branchT: number;
  cpX: number;
  cpY: number;
  endX: number;
  endY: number;
  startW: number;
  endW: number;
}

interface RootStrand {
  side: number;
  depthOrder: 0 | 1; // 0 rear grounding root, 1 front sculpted buttress
  x0Off: number;
  y0Off: number;
  cp1x: number;
  cp1y: number;
  cp2x: number;
  cp2y: number;
  endX: number;
  endY: number;
  startWidth: number;
  endWidth: number;
  mossPatches: Array<{ t: number; rx: number; ry: number }>;
  subRoots: SubRootStrand[];
}

interface LeafInstance {
  branchId: number;
  t: number;
  offsetX: number;
  offsetY: number;
  baseRot: number;
  scaleX: number;
  scaleY: number;
  shadeIdx: 0 | 1 | 2 | 3 | 4;
  layer: 0 | 1 | 2;
  flutterPhase: number;
  flutterSpeed: number;
  flutterAmp: number;
}

interface BlossomInstance {
  branchId: number;
  t: number;
  offsetX: number;
  offsetY: number;
  scale: number;
  rot: number;
  phase: number;
  variant: 0 | 1;
}

interface BudInstance {
  branchId: number;
  t: number;
  offsetX: number;
  offsetY: number;
  rot: number;
  scale: number;
}

interface FruitInstance {
  branchId: number;
  t: number;
  offsetX: number;
  offsetY: number;
  stemLen: number;
  scale: number;
  glowPhase: number;
}

interface HangingVine {
  branchId: number;
  t: number;
  offsetX: number;
  offsetY: number;
  length: number;
  segments: number;
  phase: number;
  leafCount: number;
}

interface GrassBladeSpec {
  dx: number;
  height: number;
  lean: number;
  baseWidth: number;
  shade: 0 | 1 | 2;
  sunTip: boolean;
  phase: number;
}

interface GrassClump {
  u: number; // -1..1 across viewport width
  yOffset: number;
  tier: 0 | 1 | 2; // 0 behind roots, 1 around roots & stones, 2 foreground overlapping root tips
  blades: GrassBladeSpec[];
}

interface StoneItem {
  xOff: number;
  yOff: number;
  rx: number;
  ry: number;
  rot: number;
  hasMoss: boolean;
  shapeVariant: 0 | 1 | 2;
}

interface WildflowerItem {
  u: number;
  yOffset: number;
  stemH: number;
  lean: number;
  radius: number;
  variant: 'white' | 'cream';
  phase: number;
  tier: 1 | 2;
  minStage: TreeStageIndex;
}

interface GroundLitterItem {
  xOff: number;
  yOff: number;
  rot: number;
  scale: number;
  kind: 'leaf' | 'petal';
  colorIdx: number;
  minStage: TreeStageIndex;
}

interface ButterflyItem {
  anchorXOff: number;
  anchorY: number;
  orbitRx: number;
  orbitRy: number;
  speed: number;
  phase: number;
  wingSpeed: number;
  scale: number;
  windDriftX: number;
  windDriftY: number;
  minStage: TreeStageIndex;
}

interface StarItem {
  u: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
}

interface CloudItem {
  u: number;
  y: number;
  scale: number;
  speed: number;
  puffs: Array<{ dx: number; dy: number; rx: number; ry: number }>;
}

interface AmbientMote {
  xOff: number;
  y: number;
  r: number;
  phase: number;
  speedX: number;
  speedY: number;
  driftAmpX: number;
  driftAmpY: number;
  blinkSpeed: number;
}

interface FallingParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  rotSpeed: number;
  flipPhase: number;
  flipSpeed: number;
  swayPhase: number;
  swayFreq: number;
  scale: number;
  kind: 'leaf' | 'petal';
  colorIdx: number;
  state: 'falling' | 'landed';
  landedTimer: number;
  maxLandedTime: number;
  alpha: number;
  fromGust: boolean;
}

interface GustWave {
  age: number;
  riseTime: number;
  holdTime: number;
  decayTime: number;
  peakStrength: number;
  direction: 1 | -1;
  waveFrontX: number;
  waveSpeed: number;
  waveWidth: number;
}

interface PendingGustFall {
  delay: number;
  normXTarget: number;
  direction: 1 | -1;
}

interface WindRibbon {
  x: number;
  y: number;
  len: number;
  speed: number;
  amp: number;
  freq: number;
  life: number;
  maxLife: number;
  width: number;
}

interface TreeBlueprint {
  stage: TreeStageIndex;
  branches: BranchNode[];
  roots: RootStrand[];
  leavesBack: LeafInstance[];
  leavesMid: LeafInstance[];
  leavesFront: LeafInstance[];
  blossoms: BlossomInstance[];
  buds: BudInstance[];
  fruits: FruitInstance[];
  vines: HangingVine[];
  shadowRx: number;
  shadowRy: number;
  canopyTopY: number;
  canopySpanX: number;
  ambientFallTarget: number;
}

/* ---------------------------------------------------------------------------
   Sprite Cache per Atmosphere (Ultra-fast crisp HiDPI rendering)
   --------------------------------------------------------------------------- */
interface SpriteAtlas {
  atmosphere: ResolvedAtmosphere;
  leaves: HTMLCanvasElement[];
  fallingLeaves: HTMLCanvasElement[];
  blossoms: [HTMLCanvasElement, HTMLCanvasElement];
  petal: HTMLCanvasElement;
  bud: HTMLCanvasElement;
  glowGold: HTMLCanvasElement;
  glowMote: HTMLCanvasElement;
  crescentMoon: HTMLCanvasElement;
}

function createOffscreen(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

/**
 * Botanically authentic lobed Oak leaf (Quercus) sprite with midrib, lateral veins & golden rim highlight.
 */
function bakeLeafSprite(
  fill: string,
  vein: string,
  rim: string,
  rimAlpha: number,
  shadeIdx: number
): HTMLCanvasElement {
  const size = 48;
  const [c, ctx] = createOffscreen(size, size);
  ctx.translate(size / 2, size / 2);

  const traceOakLeaf = () => {
    ctx.beginPath();
    ctx.moveTo(-19, 0.5);
    // Upper lobed margin (3 organic rounded oak lobes)
    ctx.bezierCurveTo(-15.5, -6.5, -10.5, -9.8, -7.2, -5.8);
    ctx.bezierCurveTo(-4.8, -12.6, 2.2, -13.2, 5.2, -7.2);
    ctx.bezierCurveTo(8.5, -11.4, 15.2, -8.5, 19.2, 0);
    // Lower lobed margin (mirrored organic oak lobes)
    ctx.bezierCurveTo(15.2, 8.5, 8.5, 11.4, 5.2, 7.2);
    ctx.bezierCurveTo(2.2, 13.2, -4.8, 12.6, -7.2, 5.8);
    ctx.bezierCurveTo(-10.5, 9.8, -15.5, 6.5, -19, 0.5);
    ctx.closePath();
  };

  const grad = ctx.createLinearGradient(-16, -10, 18, 10);
  grad.addColorStop(0, fill);
  grad.addColorStop(1, shadeIdx >= 3 ? rim : fill);

  traceOakLeaf();
  ctx.fillStyle = fill;
  ctx.fill();

  if (shadeIdx >= 2) {
    ctx.save();
    traceOakLeaf();
    ctx.clip();
    ctx.fillStyle = grad;
    ctx.globalAlpha = shadeIdx === 4 ? 0.42 : 0.22;
    ctx.fillRect(-20, -15, 42, 15);
    ctx.restore();
  }

  if (shadeIdx >= 3 && rimAlpha > 0) {
    ctx.beginPath();
    ctx.moveTo(-15, -3.2);
    ctx.bezierCurveTo(-8, -10.5, 6, -11.8, 18, -1.2);
    ctx.strokeStyle = rim;
    ctx.globalAlpha = rimAlpha;
    ctx.lineWidth = 1.65;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Oak central midrib + lateral veins into lobes
  ctx.beginPath();
  ctx.moveTo(-17, 0.3);
  ctx.quadraticCurveTo(0, -0.5, 16, 0);
  ctx.moveTo(-8, 0.1);
  ctx.lineTo(-4, -6.2);
  ctx.moveTo(-8, 0.1);
  ctx.lineTo(-4, 6.2);
  ctx.moveTo(1, -0.1);
  ctx.lineTo(6.5, -7.4);
  ctx.moveTo(1, -0.1);
  ctx.lineTo(6.5, 7.4);
  ctx.strokeStyle = vein;
  ctx.globalAlpha = shadeIdx <= 1 ? 0.16 : 0.32;
  ctx.lineWidth = 0.9;
  ctx.lineCap = 'round';
  ctx.stroke();

  return c;
}

function bakeBlossomSprite(
  outer: string,
  inner: string,
  core: string,
  variant: 0 | 1
): HTMLCanvasElement {
  const size = 48;
  const [c, ctx] = createOffscreen(size, size);
  ctx.translate(size / 2, size / 2);

  const halo = ctx.createRadialGradient(0, 0, 2, 0, 0, 19);
  halo.addColorStop(0, 'rgba(255, 245, 242, 0.32)');
  halo.addColorStop(1, 'rgba(255, 245, 242, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, 19, 0, Math.PI * 2);
  ctx.fill();

  const petals = 5;
  const rotOff = variant === 0 ? -Math.PI / 2 : -Math.PI / 2 + 0.35;
  for (let i = 0; i < petals; i++) {
    const a = rotOff + (i * Math.PI * 2) / petals;
    ctx.save();
    ctx.rotate(a);

    const pGrad = ctx.createLinearGradient(0, 0, 0, -14);
    pGrad.addColorStop(0, inner);
    pGrad.addColorStop(0.55, outer);
    pGrad.addColorStop(1, outer);

    ctx.beginPath();
    ctx.moveTo(0, -1.5);
    ctx.bezierCurveTo(-5.8, -5, -6.2, -13.5, 0, -15.2);
    ctx.bezierCurveTo(6.2, -13.5, 5.8, -5, 0, -1.5);
    ctx.closePath();
    ctx.fillStyle = pGrad;
    ctx.fill();
    ctx.restore();
  }

  ctx.beginPath();
  ctx.arc(0, 0, 3.3, 0, Math.PI * 2);
  ctx.fillStyle = core;
  ctx.fill();

  ctx.fillStyle = '#FFF7D6';
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI * 2) / 5 + 0.2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 4.5, Math.sin(a) * 4.5, 0.9, 0, Math.PI * 2);
    ctx.fill();
  }

  return c;
}

function bakePetalSprite(outer: string, inner: string): HTMLCanvasElement {
  const size = 32;
  const [c, ctx] = createOffscreen(size, size);
  ctx.translate(size / 2, size / 2);
  const grad = ctx.createLinearGradient(-8, -8, 8, 8);
  grad.addColorStop(0, outer);
  grad.addColorStop(1, inner);
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.bezierCurveTo(7.5, -5.5, 7.5, 5.5, 0, 10.5);
  ctx.bezierCurveTo(-7.2, 5.5, -7.2, -5.5, 0, -10);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();
  return c;
}

function bakeBudSprite(outer: string, inner: string, sepal: string): HTMLCanvasElement {
  const size = 36;
  const [c, ctx] = createOffscreen(size, size);
  ctx.translate(size / 2, size / 2 + 2);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-5.2, 1, -4.6, -8.5, 0, -13);
  ctx.bezierCurveTo(4.6, -8.5, 5.2, 1, 0, 5);
  ctx.closePath();
  ctx.fillStyle = inner;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-0.5, 3);
  ctx.bezierCurveTo(-3, -1, -2.5, -8, 0, -11.5);
  ctx.bezierCurveTo(2.4, -7.8, 2.8, -1, 0.5, 3);
  ctx.closePath();
  ctx.fillStyle = outer;
  ctx.globalAlpha = 0.85;
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.beginPath();
  ctx.moveTo(-5.2, 3.8);
  ctx.quadraticCurveTo(0, 8.8, 5.2, 3.8);
  ctx.lineTo(0, 1.5);
  ctx.closePath();
  ctx.fillStyle = sepal;
  ctx.fill();
  return c;
}

function bakeGlowSprite(innerColor: string, outerColor: string): HTMLCanvasElement {
  const size = 96;
  const [c, ctx] = createOffscreen(size, size);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.32, outerColor);
  grad.addColorStop(1, 'rgba(255, 220, 120, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return c;
}

/**
 * Pure transparent crescent moon baked via destination-out on offscreen canvas.
 * Eliminates any dark circle occluding the sky gradient, stars, or moonlight halo!
 */
function bakeCrescentMoonSprite(coreColor: string): HTMLCanvasElement {
  const size = 96;
  const [c, ctx] = createOffscreen(size, size);
  const half = size / 2;
  const radius = 31;

  ctx.save();
  ctx.translate(half, half);

  // Soft ivory-silver lunar disc gradient
  const moonGrad = ctx.createRadialGradient(-10, 6, 4, 0, 0, radius);
  moonGrad.addColorStop(0, '#FFFDF0');
  moonGrad.addColorStop(0.65, coreColor);
  moonGrad.addColorStop(1, '#DDD6B8');
  ctx.fillStyle = moonGrad;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();

  // Ultra-subtle lunar surface texture on the lit limb
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(155, 165, 182, 0.14)';
  ctx.beginPath();
  ctx.ellipse(-14, 9, 7.5, 5.2, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-17, -6, 4.5, 3.6, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-6, 19, 5.2, 3.4, -0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Clean destination-out crescent cutout — leaves pure alpha=0!
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.arc(13.2, -7.2, 26.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  return c;
}

function createSpriteAtlas(atmosphere: ResolvedAtmosphere): SpriteAtlas {
  const p = PALETTES[atmosphere];
  return {
    atmosphere,
    leaves: p.leafShades.map((hex, i) =>
      bakeLeafSprite(hex, p.leafVein, p.leafRim, p.leafRimAlpha, i)
    ),
    fallingLeaves: p.leafFallColors.map((hex, i) =>
      bakeLeafSprite(hex, p.leafVein, p.leafRim, p.leafRimAlpha * 0.8, i + 2)
    ),
    blossoms: [
      bakeBlossomSprite(p.blossomOuter, p.blossomInner, p.blossomCore, 0),
      bakeBlossomSprite(p.blossomOuter, p.blossomInner, p.blossomCore, 1),
    ],
    petal: bakePetalSprite(p.blossomOuter, p.blossomInner),
    bud: bakeBudSprite(p.blossomOuter, p.blossomInner, p.leafShades[0]),
    glowGold: bakeGlowSprite('rgba(255, 246, 188, 0.92)', 'rgba(247, 190, 72, 0.42)'),
    glowMote: bakeGlowSprite('rgba(255, 250, 210, 0.95)', 'rgba(255, 214, 108, 0.34)'),
    crescentMoon: bakeCrescentMoonSprite(p.celestialCore),
  };
}

/* ---------------------------------------------------------------------------
   Sculpted Organic Buttress Root Generator
   --------------------------------------------------------------------------- */
function buildOrganicRoots(
  stage: TreeStageIndex,
  trunkW0: number,
  rootSpan: number,
  rand: () => number
): RootStrand[] {
  const roots: RootStrand[] = [];
  if (stage === 0) return roots;

  if (stage === 1) {
    // Stage 2: 3 delicate curved young surface roots
    roots.push(
      {
        side: -1,
        depthOrder: 1,
        x0Off: -2.2,
        y0Off: -1,
        cp1x: -9,
        cp1y: -1.5,
        cp2x: -16,
        cp2y: 4.5,
        endX: -25,
        endY: 7.5,
        startWidth: 3.1,
        endWidth: 0.6,
        mossPatches: [],
        subRoots: [],
      },
      {
        side: 1,
        depthOrder: 1,
        x0Off: 2.2,
        y0Off: -1,
        cp1x: 10,
        cp1y: -1.2,
        cp2x: 18,
        cp2y: 4.2,
        endX: 27,
        endY: 7.2,
        startWidth: 2.9,
        endWidth: 0.6,
        mossPatches: [],
        subRoots: [],
      },
      {
        side: 0,
        depthOrder: 1,
        x0Off: -0.4,
        y0Off: 0,
        cp1x: 1.8,
        cp1y: 3.5,
        cp2x: 5.5,
        cp2y: 6.2,
        endX: 9.5,
        endY: 9.2,
        startWidth: 2.2,
        endWidth: 0.55,
        mossPatches: [],
        subRoots: [],
      }
    );
    return roots;
  }

  // Hand-crafted organic asymmetric buttress templates (5-7 distinct sculptural roots)
  // Each root flares smoothly out of the trunk collar, arches over the mound, undulates, and buries its tip.
  const templates: Array<{
    side: number;
    depthOrder: 0 | 1;
    x0Frac: number;
    y0Off: number;
    cp1XFrac: number;
    cp1Y: number;
    cp2XFrac: number;
    cp2Y: number;
    endXFrac: number;
    endY: number;
    widthFrac: number;
    hasSub: boolean;
    subDir: number;
    minStage: number;
  }> = [
    // Far-left main ancient buttress (high arch then crawling over knoll)
    {
      side: -1,
      depthOrder: 1,
      x0Frac: -0.38,
      y0Off: -12,
      cp1XFrac: -0.34,
      cp1Y: -3.5,
      cp2XFrac: -0.68,
      cp2Y: 7.5,
      endXFrac: -1.04,
      endY: 13.5,
      widthFrac: 0.36,
      hasSub: true,
      subDir: 1,
      minStage: 2,
    },
    // Far-right main ancient buttress (asymmetric organic sweep)
    {
      side: 1,
      depthOrder: 1,
      x0Frac: 0.36,
      y0Off: -11,
      cp1XFrac: 0.32,
      cp1Y: -4.0,
      cp2XFrac: 0.72,
      cp2Y: 6.2,
      endXFrac: 1.0,
      endY: 12.8,
      widthFrac: 0.34,
      hasSub: true,
      subDir: -1,
      minStage: 2,
    },
    // Mid-left foreground grasping root (snakes forward-left)
    {
      side: -1,
      depthOrder: 1,
      x0Frac: -0.22,
      y0Off: -7,
      cp1XFrac: -0.26,
      cp1Y: 2.5,
      cp2XFrac: -0.44,
      cp2Y: 11.8,
      endXFrac: -0.68,
      endY: 17.2,
      widthFrac: 0.28,
      hasSub: true,
      subDir: -1,
      minStage: 2,
    },
    // Mid-right foreground grasping root (curves downward-right into moss)
    {
      side: 1,
      depthOrder: 1,
      x0Frac: 0.2,
      y0Off: -6,
      cp1XFrac: 0.24,
      cp1Y: 3.0,
      cp2XFrac: 0.46,
      cp2Y: 12.5,
      endXFrac: 0.66,
      endY: 16.8,
      widthFrac: 0.27,
      hasSub: true,
      subDir: 1,
      minStage: 2,
    },
    // Center-front knotted root anchoring the trunk directly into the foreground knoll
    {
      side: 0,
      depthOrder: 1,
      x0Frac: -0.03,
      y0Off: -5,
      cp1XFrac: -0.08,
      cp1Y: 5.5,
      cp2XFrac: 0.06,
      cp2Y: 12.8,
      endXFrac: 0.16,
      endY: 18.5,
      widthFrac: 0.24,
      hasSub: false,
      subDir: 1,
      minStage: 2,
    },
    // Rear-left grounding buttress (peeks behind far-left root for 3D depth)
    {
      side: -1,
      depthOrder: 0,
      x0Frac: -0.44,
      y0Off: -8,
      cp1XFrac: -0.5,
      cp1Y: -4.2,
      cp2XFrac: -0.78,
      cp2Y: 1.5,
      endXFrac: -0.96,
      endY: 6.2,
      widthFrac: 0.23,
      hasSub: false,
      subDir: -1,
      minStage: 3,
    },
    // Rear-right grounding buttress
    {
      side: 1,
      depthOrder: 0,
      x0Frac: 0.44,
      y0Off: -8,
      cp1XFrac: 0.48,
      cp1Y: -3.5,
      cp2XFrac: 0.8,
      cp2Y: 2.2,
      endXFrac: 0.98,
      endY: 6.8,
      widthFrac: 0.22,
      hasSub: true,
      subDir: 1,
      minStage: 4,
    },
  ];

  const yScale = stage === 2 ? 0.65 : stage === 3 ? 0.8 : stage === 4 ? 0.94 : 1.06;

  for (const tpl of templates) {
    if (stage < tpl.minStage) continue;
    const jitterX = 0.93 + rand() * 0.14;
    const jitterY = 0.9 + rand() * 0.2;

    const x0Off = trunkW0 * tpl.x0Frac;
    const y0Off = tpl.y0Off * yScale;
    const cp1x = rootSpan * tpl.cp1XFrac * jitterX;
    const cp1y = tpl.cp1Y * yScale * jitterY;
    const cp2x = rootSpan * tpl.cp2XFrac * jitterX;
    const cp2y = tpl.cp2Y * yScale * jitterY;
    const endX = rootSpan * tpl.endXFrac * jitterX;
    const endY = tpl.endY * yScale * jitterY;
    const startWidth = Math.max(3.6, trunkW0 * tpl.widthFrac * (0.94 + rand() * 0.12));
    const endWidth = Math.max(0.75, startWidth * 0.085);

    const mossPatches: Array<{ t: number; rx: number; ry: number }> = [];
    if (stage >= 3 && tpl.depthOrder === 1) {
      mossPatches.push({
        t: 0.26 + rand() * 0.14,
        rx: (4.8 + rand() * 3.2) * (stage >= 5 ? 1.25 : 0.92),
        ry: (2.0 + rand() * 1.1) * (stage >= 5 ? 1.15 : 0.9),
      });
      if (stage >= 4 && Math.abs(tpl.endXFrac) > 0.6) {
        mossPatches.push({
          t: 0.56 + rand() * 0.15,
          rx: (4.0 + rand() * 2.5) * (stage >= 5 ? 1.2 : 0.9),
          ry: 1.7 + rand() * 0.8,
        });
      }
    }

    const subRoots: SubRootStrand[] = [];
    if (tpl.hasSub && (stage >= 3 || Math.abs(tpl.endXFrac) > 0.9)) {
      const bT = 0.42 + rand() * 0.22;
      const inv = 1 - bT;
      const bx =
        inv * inv * inv * x0Off +
        3 * inv * inv * bT * cp1x +
        3 * inv * bT * bT * cp2x +
        bT * bT * bT * endX;
      const by =
        inv * inv * inv * y0Off +
        3 * inv * inv * bT * cp1y +
        3 * inv * bT * bT * cp2y +
        bT * bT * bT * endY;
      const dirX = tpl.side === 0 ? 1 : tpl.side;
      const subLen = rootSpan * (0.22 + rand() * 0.14);
      const subDy = tpl.subDir > 0 ? 5.5 + rand() * 4.5 : -1.5 + rand() * 3.5;

      subRoots.push({
        branchT: bT,
        cpX: bx + dirX * subLen * 0.48,
        cpY: by + subDy * 0.45,
        endX: bx + dirX * subLen,
        endY: by + subDy + 2.5,
        startW: Math.max(1.8, startWidth * (1 - bT * 0.55) * 0.52),
        endW: 0.55,
      });

      // Ancient Stage 6 roots get a second fine rootlet fork
      if (stage === 5 && Math.abs(tpl.endXFrac) > 0.85) {
        const bT2 = 0.68 + rand() * 0.1;
        const inv2 = 1 - bT2;
        const bx2 =
          inv2 * inv2 * inv2 * x0Off +
          3 * inv2 * inv2 * bT2 * cp1x +
          3 * inv2 * bT2 * bT2 * cp2x +
          bT2 * bT2 * bT2 * endX;
        const by2 =
          inv2 * inv2 * inv2 * y0Off +
          3 * inv2 * inv2 * bT2 * cp1y +
          3 * inv2 * bT2 * bT2 * cp2y +
          bT2 * bT2 * bT2 * endY;
        subRoots.push({
          branchT: bT2,
          cpX: bx2 + dirX * 11,
          cpY: by2 + 3.8,
          endX: bx2 + dirX * 22,
          endY: by2 + 6.4,
          startW: Math.max(1.5, startWidth * 0.24),
          endW: 0.5,
        });
      }
    }

    roots.push({
      side: tpl.side,
      depthOrder: tpl.depthOrder,
      x0Off,
      y0Off,
      cp1x,
      cp1y,
      cp2x,
      cp2y,
      endX,
      endY,
      startWidth,
      endWidth,
      mossPatches,
      subRoots,
    });
  }

  // Draw rear roots first so front buttress roots layer convincingly in front
  roots.sort((a, b) => a.depthOrder - b.depthOrder);
  return roots;
}

/* ---------------------------------------------------------------------------
   Procedural Botanical Tree Generator (6 Distinct Biological Stages)
   --------------------------------------------------------------------------- */
function buildTreeBlueprint(stage: TreeStageIndex): TreeBlueprint {
  const seeds = [1019, 2087, 3347, 4817, 6199, 8831];
  const rand = mulberry32(seeds[stage]);

  const branches: BranchNode[] = [];
  const leavesBack: LeafInstance[] = [];
  const leavesMid: LeafInstance[] = [];
  const leavesFront: LeafInstance[] = [];
  const blossoms: BlossomInstance[] = [];
  const buds: BudInstance[] = [];
  const fruits: FruitInstance[] = [];
  const vines: HangingVine[] = [];

  const pushLeaf = (leaf: LeafInstance) => {
    if (leaf.layer === 0) leavesBack.push(leaf);
    else if (leaf.layer === 1) leavesMid.push(leaf);
    else leavesFront.push(leaf);
  };

  const addBranch = (
    parentId: number,
    parentT: number,
    depth: number,
    baseAngle: number,
    length: number,
    startWidth: number,
    endWidth: number,
    curveBias: number
  ): number => {
    const id = branches.length;
    const swayByDepth = [0.008, 0.02, 0.04, 0.068, 0.098];
    branches.push({
      id,
      parentId,
      parentT,
      depth,
      baseAngle,
      length,
      startWidth,
      endWidth,
      curveBias,
      swayFactor: swayByDepth[Math.min(depth, swayByDepth.length - 1)] * (0.85 + rand() * 0.35),
      phase: rand() * Math.PI * 2,
      x0: 0,
      y0: 0,
      cx: 0,
      cy: 0,
      x1: 0,
      y1: 0,
      liveAngle: baseAngle,
    });
    return id;
  };

  // Stage 0: Hạt mầm tỉnh thức
  if (stage === 0) {
    return {
      stage,
      branches,
      roots: [],
      leavesBack,
      leavesMid,
      leavesFront,
      blossoms,
      buds,
      fruits,
      vines,
      shadowRx: 34,
      shadowRy: 8,
      canopyTopY: 222,
      canopySpanX: 34,
      ambientFallTarget: 0,
    };
  }

  // Stage 1: Chồi non vươn sáng (0 falling leaves)
  if (stage === 1) {
    const t0 = addBranch(-1, 0, 0, -Math.PI / 2 - 0.04, 48, 5.4, 3.8, 0.12);
    const t1 = addBranch(t0, 0.96, 1, -Math.PI / 2 + 0.05, 46, 3.8, 2.4, -0.14);
    const t2 = addBranch(t1, 0.95, 2, -Math.PI / 2 - 0.03, 34, 2.3, 1.2, 0.1);

    const twigL1 = addBranch(t0, 0.82, 2, -Math.PI / 2 - 0.84, 34, 2.4, 1.1, -0.18);
    const twigR1 = addBranch(t1, 0.42, 2, -Math.PI / 2 + 0.78, 36, 2.3, 1.0, 0.16);
    const twigL2 = addBranch(t1, 0.86, 3, -Math.PI / 2 - 0.62, 28, 1.7, 0.85, -0.12);
    const twigR2 = addBranch(t2, 0.45, 3, -Math.PI / 2 + 0.56, 26, 1.6, 0.8, 0.12);

    const roots = buildOrganicRoots(1, 5.4, 26, rand);

    const twigSpecs = [
      { id: twigL1, count: 8, dir: -1 },
      { id: twigR1, count: 8, dir: 1 },
      { id: twigL2, count: 6, dir: -1 },
      { id: twigR2, count: 6, dir: 1 },
      { id: t2, count: 6, dir: 0 },
    ];

    for (const spec of twigSpecs) {
      for (let i = 0; i < spec.count; i++) {
        const frac = 0.35 + (i / Math.max(1, spec.count - 1)) * 0.68;
        const side = i % 2 === 0 ? -1 : 1;
        const spread = 6 + rand() * 11;
        const angle =
          spec.dir === 0
            ? -Math.PI / 2 + (rand() - 0.5) * 1.4
            : -Math.PI / 2 + spec.dir * (0.45 + rand() * 0.9) + side * 0.35;
        const shade = (i === spec.count - 1 ? 4 : i % 3 === 0 ? 2 : 3) as 0 | 1 | 2 | 3 | 4;
        pushLeaf({
          branchId: spec.id,
          t: clamp(frac, 0.25, 1.03),
          offsetX: (rand() - 0.5) * spread + side * 3.5,
          offsetY: (rand() - 0.5) * 7 - 2,
          baseRot: angle,
          scaleX: 0.42 + rand() * 0.2,
          scaleY: 0.4 + rand() * 0.18,
          shadeIdx: shade,
          layer: i % 4 === 0 ? 0 : 2,
          flutterPhase: rand() * Math.PI * 2,
          flutterSpeed: 1.45 + rand() * 1.2,
          flutterAmp: 0.075 + rand() * 0.075,
        });
      }
    }

    return {
      stage,
      branches,
      roots,
      leavesBack,
      leavesMid,
      leavesFront,
      blossoms,
      buds,
      fruits,
      vines,
      shadowRx: 44,
      shadowRy: 9,
      canopyTopY: 152,
      canopySpanX: 62,
      ambientFallTarget: 0,
    };
  }

  // Stages 2..5 (Mốc 3, 4, 5, 6): Full recursive organic woody trees
  const cfg = {
    2: {
      trunkSeg1Len: 52,
      trunkSeg2Len: 46,
      trunkW0: 16.5,
      trunkW1: 10.6,
      trunkW2: 6.4,
      trunkLean: -0.04,
      mainBoughs: [
        { t: 0.72, parentSeg: 0, angle: -Math.PI / 2 - 0.88, len: 50, w: 6.2, curve: -0.15, sub: 2 },
        { t: 0.85, parentSeg: 0, angle: -Math.PI / 2 + 0.84, len: 52, w: 6.0, curve: 0.16, sub: 2 },
        { t: 0.58, parentSeg: 1, angle: -Math.PI / 2 - 0.55, len: 48, w: 5.0, curve: -0.12, sub: 2 },
        { t: 0.68, parentSeg: 1, angle: -Math.PI / 2 + 0.52, len: 47, w: 4.8, curve: 0.12, sub: 2 },
        { t: 0.96, parentSeg: 1, angle: -Math.PI / 2 - 0.12, len: 44, w: 4.4, curve: 0.08, sub: 2 },
        { t: 0.96, parentSeg: 1, angle: -Math.PI / 2 + 0.18, len: 40, w: 4.0, curve: -0.08, sub: 2 },
      ],
      leafPerTwig: 7,
      leafScale: 0.41,
      clusterRadius: 21,
      deepBackPerPrimary: 0,
      rootSpan: 50,
      buds: 0,
      blossoms: 0,
      fruits: 0,
      vines: 0,
      shadowRx: 76,
      shadowRy: 11,
      canopyTopY: 106,
      canopySpanX: 98,
      ambientFallTarget: 2,
    },
    3: {
      trunkSeg1Len: 58,
      trunkSeg2Len: 52,
      trunkW0: 26,
      trunkW1: 17,
      trunkW2: 10.6,
      trunkLean: -0.05,
      mainBoughs: [
        { t: 0.68, parentSeg: 0, angle: -Math.PI / 2 - 1.05, len: 74, w: 9.2, curve: -0.16, sub: 3 },
        { t: 0.76, parentSeg: 0, angle: -Math.PI / 2 + 1.02, len: 76, w: 9.0, curve: 0.17, sub: 3 },
        { t: 0.44, parentSeg: 1, angle: -Math.PI / 2 - 0.68, len: 68, w: 7.4, curve: -0.12, sub: 3 },
        { t: 0.52, parentSeg: 1, angle: -Math.PI / 2 + 0.66, len: 70, w: 7.2, curve: 0.14, sub: 3 },
        { t: 0.88, parentSeg: 1, angle: -Math.PI / 2 - 0.3, len: 62, w: 6.2, curve: -0.08, sub: 3 },
        { t: 0.92, parentSeg: 1, angle: -Math.PI / 2 + 0.28, len: 60, w: 6.0, curve: 0.09, sub: 3 },
        { t: 0.96, parentSeg: 1, angle: -Math.PI / 2 + 0.02, len: 54, w: 5.4, curve: -0.05, sub: 2 },
      ],
      leafPerTwig: 9,
      leafScale: 0.43,
      clusterRadius: 25,
      deepBackPerPrimary: 4,
      rootSpan: 72,
      buds: 15,
      blossoms: 0,
      fruits: 0,
      vines: 0,
      shadowRx: 106,
      shadowRy: 13.5,
      canopyTopY: 78,
      canopySpanX: 132,
      ambientFallTarget: 5,
    },
    4: {
      trunkSeg1Len: 60,
      trunkSeg2Len: 56,
      trunkW0: 36,
      trunkW1: 23,
      trunkW2: 14.5,
      trunkLean: 0.04,
      mainBoughs: [
        { t: 0.62, parentSeg: 0, angle: -Math.PI / 2 - 1.16, len: 92, w: 12.2, curve: -0.18, sub: 3 },
        { t: 0.68, parentSeg: 0, angle: -Math.PI / 2 + 1.14, len: 94, w: 12.0, curve: 0.18, sub: 3 },
        { t: 0.36, parentSeg: 1, angle: -Math.PI / 2 - 0.8, len: 82, w: 9.4, curve: -0.13, sub: 3 },
        { t: 0.44, parentSeg: 1, angle: -Math.PI / 2 + 0.78, len: 84, w: 9.2, curve: 0.13, sub: 3 },
        { t: 0.78, parentSeg: 1, angle: -Math.PI / 2 - 0.44, len: 74, w: 7.8, curve: -0.1, sub: 3 },
        { t: 0.82, parentSeg: 1, angle: -Math.PI / 2 + 0.42, len: 74, w: 7.6, curve: 0.1, sub: 3 },
        { t: 0.94, parentSeg: 1, angle: -Math.PI / 2 - 0.14, len: 66, w: 6.6, curve: 0.06, sub: 3 },
        { t: 0.96, parentSeg: 1, angle: -Math.PI / 2 + 0.16, len: 64, w: 6.4, curve: -0.07, sub: 3 },
      ],
      leafPerTwig: 10,
      leafScale: 0.44,
      clusterRadius: 28,
      deepBackPerPrimary: 10,
      rootSpan: 94,
      buds: 0,
      blossoms: 34,
      fruits: 0,
      vines: 0,
      shadowRx: 136,
      shadowRy: 15.5,
      canopyTopY: 58,
      canopySpanX: 158,
      ambientFallTarget: 9,
    },
    5: {
      trunkSeg1Len: 66,
      trunkSeg2Len: 58,
      trunkW0: 54,
      trunkW1: 33,
      trunkW2: 20,
      trunkLean: -0.055,
      mainBoughs: [
        { t: 0.52, parentSeg: 0, angle: -Math.PI / 2 - 1.28, len: 118, w: 17.2, curve: -0.22, sub: 4 },
        { t: 0.58, parentSeg: 0, angle: -Math.PI / 2 + 1.26, len: 120, w: 16.8, curve: 0.22, sub: 4 },
        { t: 0.26, parentSeg: 1, angle: -Math.PI / 2 - 0.92, len: 102, w: 12.6, curve: -0.15, sub: 3 },
        { t: 0.34, parentSeg: 1, angle: -Math.PI / 2 + 0.9, len: 104, w: 12.2, curve: 0.15, sub: 3 },
        { t: 0.66, parentSeg: 1, angle: -Math.PI / 2 - 0.56, len: 90, w: 10.0, curve: -0.12, sub: 3 },
        { t: 0.72, parentSeg: 1, angle: -Math.PI / 2 + 0.54, len: 90, w: 9.8, curve: 0.12, sub: 3 },
        { t: 0.9, parentSeg: 1, angle: -Math.PI / 2 - 0.24, len: 78, w: 8.4, curve: 0.08, sub: 3 },
        { t: 0.94, parentSeg: 1, angle: -Math.PI / 2 + 0.24, len: 78, w: 8.2, curve: -0.08, sub: 3 },
        { t: 0.97, parentSeg: 1, angle: -Math.PI / 2 + 0.0, len: 70, w: 7.4, curve: 0.05, sub: 3 },
      ],
      leafPerTwig: 13,
      leafScale: 0.49,
      clusterRadius: 32,
      deepBackPerPrimary: 16,
      rootSpan: 132,
      buds: 0,
      blossoms: 18,
      fruits: 10,
      vines: 16,
      shadowRx: 172,
      shadowRy: 18.5,
      canopyTopY: 38,
      canopySpanX: 204,
      ambientFallTarget: 13,
    },
  }[stage];

  // Sculpted 2-segment slightly gnarled trunk
  const trunk0 = addBranch(
    -1,
    0,
    0,
    -Math.PI / 2 + cfg.trunkLean,
    cfg.trunkSeg1Len,
    cfg.trunkW0,
    cfg.trunkW1,
    stage === 5 ? 0.13 : 0.07
  );
  const trunk1 = addBranch(
    trunk0,
    0.94,
    0,
    -Math.PI / 2 - cfg.trunkLean * 0.85,
    cfg.trunkSeg2Len,
    cfg.trunkW1,
    cfg.trunkW2,
    stage === 5 ? -0.11 : -0.05
  );

  // Sculpted organic buttress roots with secondary forks & moss
  const roots = buildOrganicRoots(stage, cfg.trunkW0, cfg.rootSpan, rand);

  const primaryBoughIds: Array<{ id: number; angle: number }> = [];
  const outerTwigIds: Array<{ id: number; angle: number; depth: number; isLowBough: boolean }> = [];
  const lowerBoughIds: number[] = [];

  for (let bIdx = 0; bIdx < cfg.mainBoughs.length; bIdx++) {
    const b = cfg.mainBoughs[bIdx];
    const parentId = b.parentSeg === 0 ? trunk0 : trunk1;
    const isLow = bIdx <= 1;
    const pId = addBranch(
      parentId,
      b.t,
      1,
      b.angle + (rand() - 0.5) * 0.06,
      b.len * (0.94 + rand() * 0.12),
      b.w,
      b.w * 0.48,
      b.curve
    );
    primaryBoughIds.push({ id: pId, angle: b.angle });
    if (isLow || bIdx <= 3) lowerBoughIds.push(pId);

    for (let s = 0; s < b.sub; s++) {
      const sFrac = 0.44 + (s / Math.max(1, b.sub - 1)) * 0.52;
      const spreadSide = s % 2 === 0 ? -1 : 1;
      const sAngle =
        b.angle +
        spreadSide * (0.34 + rand() * 0.32) +
        (isLow ? -0.18 : 0) * (s === b.sub - 1 ? 1.4 : 0.7);
      const sLen = b.len * (0.5 + rand() * 0.16);
      const sW = b.w * 0.48 * (1 - s * 0.08);
      const sId = addBranch(
        pId,
        clamp(sFrac, 0.35, 0.98),
        2,
        sAngle,
        sLen,
        sW,
        Math.max(1.5, sW * 0.42),
        spreadSide * (0.1 + rand() * 0.08)
      );
      if (isLow && s <= 2) lowerBoughIds.push(sId);

      const subTwigs = stage >= 4 ? 2 : s === b.sub - 1 ? 2 : 1;
      for (let k = 0; k < subTwigs; k++) {
        const kSide = k === 0 ? -1 : 1;
        const kAngle = sAngle + kSide * (0.32 + rand() * 0.28) - 0.06;
        const kLen = sLen * (0.46 + rand() * 0.2);
        const kW = Math.max(1.4, sW * 0.44);
        const kId = addBranch(
          sId,
          0.56 + k * 0.38,
          3,
          kAngle,
          kLen,
          kW,
          Math.max(0.8, kW * 0.45),
          kSide * 0.12
        );
        outerTwigIds.push({ id: kId, angle: kAngle, depth: 3, isLowBough: isLow });
      }

      outerTwigIds.push({ id: sId, angle: sAngle, depth: 2, isLowBough: isLow });
    }
  }

  // Deep interior back-canopy volume behind primary boughs for majestic Stages 5-6 density
  // Keeps crisp sky gaps near outer silhouette while eliminating hollow center look
  if (cfg.deepBackPerPrimary > 0) {
    for (const pb of primaryBoughIds) {
      for (let i = 0; i < cfg.deepBackPerPrimary; i++) {
        const a = rand() * Math.PI * 2;
        const dist = Math.sqrt(rand()) * (cfg.clusterRadius * 1.15);
        const ox = Math.cos(a) * dist * 1.25;
        const oy = Math.sin(a) * dist * 0.8 - 6;
        const sc = cfg.leafScale * (1.02 + rand() * 0.48);
        pushLeaf({
          branchId: pb.id,
          t: 0.48 + rand() * 0.52,
          offsetX: ox,
          offsetY: oy,
          baseRot: pb.angle + (rand() - 0.5) * 2.2,
          scaleX: sc * (0.96 + rand() * 0.24),
          scaleY: sc * (0.92 + rand() * 0.22),
          shadeIdx: rand() < 0.72 ? 0 : 1,
          layer: 0,
          flutterPhase: rand() * Math.PI * 2,
          flutterSpeed: 1.1 + rand() * 1.2,
          flutterAmp: 0.045 + rand() * 0.06,
        });
      }
    }
  }

  // Populate individual botanical leaves around twig clusters across 3 depth layers
  for (const twig of outerTwigIds) {
    const count =
      twig.depth === 3
        ? cfg.leafPerTwig
        : Math.max(2, Math.floor(cfg.leafPerTwig * (stage >= 4 ? 0.48 : 0.36)));
    const rad = twig.depth === 3 ? cfg.clusterRadius : cfg.clusterRadius * 0.72;

    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2;
      const dist = Math.sqrt(rand()) * rad;
      const ox = Math.cos(a) * dist * 1.18;
      const oy = Math.sin(a) * dist * 0.78 - 3;

      const sunBias = (-oy / Math.max(1, rad)) * 0.55 + (ox / Math.max(1, rad)) * 0.25;
      const layerRoll = rand();
      let layer: 0 | 1 | 2;
      let shadeIdx: 0 | 1 | 2 | 3 | 4;

      if (layerRoll < (stage >= 4 ? 0.34 : 0.3)) {
        layer = 0;
        shadeIdx = rand() < 0.65 ? 0 : 1;
      } else if (layerRoll < 0.72) {
        layer = 1;
        shadeIdx = sunBias > 0.15 ? 2 : 1;
      } else {
        layer = 2;
        if (sunBias > 0.28 || rand() > 0.72) shadeIdx = 4;
        else if (sunBias > -0.1) shadeIdx = 3;
        else shadeIdx = 2;
      }

      const scaleBase = cfg.leafScale * (0.78 + rand() * 0.54);
      pushLeaf({
        branchId: twig.id,
        t: twig.depth === 3 ? 0.46 + rand() * 0.56 : 0.42 + rand() * 0.48,
        offsetX: ox,
        offsetY: oy,
        baseRot: twig.angle + (rand() - 0.5) * 1.9,
        scaleX: scaleBase * (0.9 + rand() * 0.25),
        scaleY: scaleBase * (0.85 + rand() * 0.26),
        shadeIdx,
        layer,
        flutterPhase: rand() * Math.PI * 2,
        flutterSpeed: 1.35 + rand() * 1.75,
        flutterAmp: 0.065 + rand() * 0.095,
      });
    }
  }

  // Stage 4: Delicate flower buds
  if (cfg.buds > 0) {
    const tipTwigs = outerTwigIds.filter((t) => t.depth === 3);
    for (let i = 0; i < cfg.buds && tipTwigs.length > 0; i++) {
      const tw = tipTwigs[Math.floor((i * 7 + rand() * 3) % tipTwigs.length)];
      buds.push({
        branchId: tw.id,
        t: 0.78 + rand() * 0.24,
        offsetX: (rand() - 0.5) * 20,
        offsetY: -4 + (rand() - 0.5) * 14,
        rot: (rand() - 0.5) * 0.9,
        scale: 0.44 + rand() * 0.18,
      });
    }
  }

  // Stage 5 & 6: Natural clusters of layered white-pink blossoms
  if (cfg.blossoms > 0) {
    const tipTwigs = outerTwigIds.filter((t) => t.depth === 3);
    for (let i = 0; i < cfg.blossoms && tipTwigs.length > 0; i++) {
      const tw = tipTwigs[Math.floor((i * 5 + Math.floor(rand() * 3)) % tipTwigs.length)];
      blossoms.push({
        branchId: tw.id,
        t: 0.65 + rand() * 0.36,
        offsetX: (rand() - 0.5) * 26,
        offsetY: (rand() - 0.5) * 18 - 3,
        scale: 0.34 + rand() * 0.22,
        rot: rand() * Math.PI * 2,
        phase: rand() * Math.PI * 2,
        variant: i % 2 === 0 ? 0 : 1,
      });
    }
  }

  // Stage 6: Graceful weeping moss tendrils draping beneath lower boughs
  if (cfg.vines > 0 && lowerBoughIds.length > 0) {
    for (let i = 0; i < cfg.vines; i++) {
      const bId = lowerBoughIds[i % lowerBoughIds.length];
      vines.push({
        branchId: bId,
        t: 0.32 + ((i * 0.618) % 0.62),
        offsetX: (rand() - 0.5) * 12,
        offsetY: 3.5,
        length: 30 + rand() * 38,
        segments: 6,
        phase: rand() * Math.PI * 2,
        leafCount: 4 + Math.floor(rand() * 4),
      });
    }
  }

  // Stage 6: Luminous Golden Fruits of Knowledge
  if (cfg.fruits > 0) {
    const tipTwigs = outerTwigIds.filter((t) => t.depth === 3);
    const stride = Math.max(1, Math.floor(tipTwigs.length / cfg.fruits));
    for (let i = 0; i < cfg.fruits && tipTwigs.length > 0; i++) {
      const tw = tipTwigs[(i * stride + 2) % tipTwigs.length];
      fruits.push({
        branchId: tw.id,
        t: 0.74 + rand() * 0.24,
        offsetX: (rand() - 0.5) * 18,
        offsetY: 4 + rand() * 8,
        stemLen: 5.5 + rand() * 4,
        scale: 0.88 + rand() * 0.32,
        glowPhase: rand() * Math.PI * 2,
      });
    }
  }

  return {
    stage,
    branches,
    roots,
    leavesBack,
    leavesMid,
    leavesFront,
    blossoms,
    buds,
    fruits,
    vines,
    shadowRx: cfg.shadowRx,
    shadowRy: cfg.shadowRy,
    canopyTopY: cfg.canopyTopY,
    canopySpanX: cfg.canopySpanX,
    ambientFallTarget: cfg.ambientFallTarget,
  };
}

/* ---------------------------------------------------------------------------
   Main Living Tree Renderer Controller Class
   --------------------------------------------------------------------------- */
export interface LivingTreeOptions {
  stage: TreeStageIndex;
  atmosphere: ResolvedAtmosphere;
  compact?: boolean;
  sessionActive?: boolean;
  /**
   * When true, renders a transparent 60fps atmospheric overlay (volumetric golden sunbeams,
   * slow drifting mist wisps, 3D tumbling oak leaves, dust motes/fireflies & interactive wind)
   * meant to composite cleanly on top of an 8K cinematic AI background photograph.
   */
  overlayOnly?: boolean;
}

interface SeaCloudBank {
  u: number;
  y: number;
  rx: number;
  ry: number;
  speed: number;
  layer: 0 | 1 | 2;
  puffs: Array<{ dx: number; dy: number; rx: number; ry: number }>;
}

export class LivingTreeController {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private stage: TreeStageIndex;
  private atmosphere: ResolvedAtmosphere;
  private compact: boolean;
  private sessionActive: boolean;
  private overlayOnly: boolean;

  private blueprint: TreeBlueprint;
  private atlas: SpriteAtlas;
  private grassClumps: GrassClump[] = [];
  private stones: StoneItem[] = [];
  private wildflowers: WildflowerItem[] = [];
  private groundLitter: GroundLitterItem[] = [];
  private butterflies: ButterflyItem[] = [];
  private stars: StarItem[] = [];
  private clouds: CloudItem[] = [];
  private seaClouds: SeaCloudBank[] = [];
  private motes: AmbientMote[] = [];
  private falling: FallingParticle[] = [];
  private windRibbons: WindRibbon[] = [];

  private cssWidth = 480;
  private cssHeight = 340;
  private dpr = 1;

  private rafId: number | null = null;
  private lastTimestamp = 0;
  private elapsed = 0;
  private paused = false;
  private reducedMotion = false;
  private destroyed = false;

  // Continuous-phase silky wind simulation (zero phase jump!)
  private windPhase = 0;
  private smoothGust = 0;
  private gustWaves: GustWave[] = [];
  private pendingGustFalls: PendingGustFall[] = [];
  private nextNaturalBreezeAt = 6.2;
  private fallSpawnCooldown = 0.7;
  private simRand = mulberry32(99173);

  private resizeObserver: ResizeObserver | null = null;
  private motionMedia: MediaQueryList | null = null;

  private readonly VH = 340;
  private readonly GROUND_BASE_Y = 286;

  constructor(canvas: HTMLCanvasElement, options: LivingTreeOptions) {
    this.canvas = canvas;
    this.overlayOnly = Boolean(options.overlayOnly);
    const ctx = canvas.getContext('2d', { alpha: this.overlayOnly });
    if (!ctx) {
      throw new Error('Could not initialize 2D context for LivingTreeController');
    }
    this.ctx = ctx;
    this.stage = options.stage;
    this.atmosphere = options.atmosphere;
    this.compact = Boolean(options.compact);
    this.sessionActive = Boolean(options.sessionActive);

    this.blueprint = buildTreeBlueprint(this.stage);
    this.atlas = createSpriteAtlas(this.atmosphere);
    this.initScenery();
    this.seedInitialParticles();

    if (typeof window !== 'undefined' && window.matchMedia) {
      this.motionMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
      this.reducedMotion = this.motionMedia.matches;
      this.motionMedia.addEventListener?.('change', this.handleMotionChange);
    }

    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    this.resizeToContainer();
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => {
        this.resizeToContainer();
        if (this.reducedMotion) this.renderFrame(0);
      });
      this.resizeObserver.observe(this.canvas);
    }

    if (this.reducedMotion) {
      this.renderFrame(0);
    } else {
      this.startLoop();
    }
  }

  public updateOptions(next: Partial<LivingTreeOptions>): void {
    if (this.destroyed) return;
    let stageChanged = false;
    let atmoChanged = false;

    if (typeof next.stage === 'number' && next.stage !== this.stage) {
      this.stage = next.stage;
      this.blueprint = buildTreeBlueprint(this.stage);
      stageChanged = true;
    }
    if (next.atmosphere && next.atmosphere !== this.atmosphere) {
      this.atmosphere = next.atmosphere;
      this.atlas = createSpriteAtlas(this.atmosphere);
      atmoChanged = true;
    }
    if (typeof next.compact === 'boolean') {
      this.compact = next.compact;
    }
    if (typeof next.sessionActive === 'boolean') {
      this.sessionActive = next.sessionActive;
    }

    if (stageChanged) {
      this.falling = [];
      this.pendingGustFalls = [];
      this.seedInitialParticles();
    }

    if (this.reducedMotion && (stageChanged || atmoChanged)) {
      this.renderFrame(0);
    }
  }

  /**
   * Trigger a graceful sweeping wind gust across the tree.
   * Eases in over ~0.45s, sweeps as a horizontal wave across canopy & grass,
   * staggers leaf shedding over ~0.9s, and settles smoothly over 3.5-4.5s.
   */
  public triggerGust(normX?: number, normY?: number): void {
    if (this.destroyed) return;
    const { vw, cx } = this.getViewportMetrics();
    const direction: 1 | -1 = typeof normX === 'number' && normX > 0.72 ? -1 : 1;
    const clickY = typeof normY === 'number' ? clamp(normY * this.VH, 70, 240) : 152;

    // Push a traveling gust wave starting just upwind of the canopy
    const startFrontX = direction > 0 ? cx - vw * 0.56 : cx + vw * 0.56;
    if (this.gustWaves.length >= 3) {
      this.gustWaves.shift();
    }
    this.gustWaves.push({
      age: 0,
      riseTime: 0.45,
      holdTime: 0.55,
      decayTime: 3.7 + this.simRand() * 0.6,
      peakStrength: 1.05,
      direction,
      waveFrontX: startFrontX,
      waveSpeed: 162 + this.simRand() * 24,
      waveWidth: 108,
    });

    // Add 2-3 silky translucent wind ribbons synchronized with the wave
    const ribbonCount = this.compact ? 1 : 3;
    for (let i = 0; i < ribbonCount; i++) {
      const startX =
        direction > 0 ? cx - vw * 0.52 - i * 48 : cx + vw * 0.52 + i * 48;
      this.windRibbons.push({
        x: startX,
        y: clamp(clickY + (i - 1) * 32 + (this.simRand() - 0.5) * 14, 58, 255),
        len: 78 + this.simRand() * 52,
        speed: (172 + this.simRand() * 44) * direction,
        amp: 6.5 + this.simRand() * 5.5,
        freq: 0.03 + this.simRand() * 0.014,
        life: 0,
        maxLife: 1.85 + this.simRand() * 0.45,
        width: 1.15 + this.simRand() * 0.65,
      });
    }

    // Schedule 5-8 extra gliding leaves/petals staggered over ~0.9s (never burst in 1 frame!)
    // Strictly 0 at Stages 1-2!
    if (this.stage >= 2 && !this.reducedMotion) {
      const extraCount =
        this.stage === 2 ? 5 : this.stage === 3 ? 6 : this.stage === 4 ? 7 : 8;
      for (let i = 0; i < extraCount; i++) {
        const frac = i / Math.max(1, extraCount - 1);
        const delay = 0.06 + frac * 0.84 + (this.simRand() - 0.5) * 0.07;
        // Release progressively along the sweeping wave from upwind -> downwind
        const normTarget = direction > 0 ? 0.18 + frac * 0.64 : 0.82 - frac * 0.64;
        this.pendingGustFalls.push({
          delay: Math.max(0.02, delay),
          normXTarget: clamp(normTarget, 0.12, 0.88),
          direction,
        });
      }
      // Keep queue bounded if user clicks rapidly
      if (this.pendingGustFalls.length > 18) {
        this.pendingGustFalls.splice(0, this.pendingGustFalls.length - 18);
      }
    }

    if (this.reducedMotion) {
      this.renderFrame(0);
    }
  }

  public destroy(): void {
    this.destroyed = true;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.motionMedia?.removeEventListener?.('change', this.handleMotionChange);
  }

  private handleVisibilityChange = (): void => {
    this.paused = document.hidden;
    if (!this.paused && !this.reducedMotion && !this.destroyed && this.rafId === null) {
      this.lastTimestamp = 0;
      this.startLoop();
    }
  };

  private handleMotionChange = (e: MediaQueryListEvent): void => {
    this.reducedMotion = e.matches;
    if (this.reducedMotion) {
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.renderFrame(0);
    } else if (!this.destroyed && this.rafId === null) {
      this.lastTimestamp = 0;
      this.startLoop();
    }
  };

  private resizeToContainer(): void {
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(60, Math.round(rect.width || this.canvas.clientWidth || 480));
    const h = Math.max(50, Math.round(rect.height || this.canvas.clientHeight || 340));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    if (w === this.cssWidth && h === this.cssHeight && dpr === this.dpr) return;
    this.cssWidth = w;
    this.cssHeight = h;
    this.dpr = dpr;

    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
  }

  private getViewportMetrics(): { scale: number; vw: number; cx: number; treeScale: number } {
    const scale = this.cssHeight / this.VH;
    const vw = this.cssWidth / Math.max(0.01, scale);
    const cx = vw * 0.5;
    const treeScale = clamp(vw / 435, 0.72, 1.02);
    return { scale, vw, cx, treeScale };
  }

  private getGroundY(x: number, cx: number, vw: number): number {
    // Sculpted mountain cliff ledge plateau in center, dropping dramatically at outer precipice flanks
    const dx = (x - cx) / Math.max(170, vw * 0.44);
    const adx = Math.abs(dx);
    const plateau = this.GROUND_BASE_Y + dx * dx * 18 + Math.sin(dx * 4.2) * 2.6;
    const dropoff = adx > 0.62 ? Math.pow(adx - 0.62, 1.85) * 44 : 0;
    return plateau + dropoff;
  }

  private initScenery(): void {
    const rand = mulberry32(424242);

    // 3-Tier Clumped Botanical Grass Tufts (back -> around roots & stones -> foreground)
    this.grassClumps = [];
    const buildClump = (u: number, yOffset: number, tier: 0 | 1 | 2, densityScale = 1) => {
      const bladeCount = this.compact
        ? 3
        : Math.max(3, Math.round((3 + rand() * 3.5) * densityScale));
      const blades: GrassBladeSpec[] = [];
      for (let b = 0; b < bladeCount; b++) {
        const fan = bladeCount > 1 ? (b / (bladeCount - 1) - 0.5) * 2 : 0;
        const heightBase = tier === 0 ? 8.5 : tier === 1 ? 10.5 : 12.5;
        blades.push({
          dx: fan * (3.2 + rand() * 2.8) + (rand() - 0.5) * 1.4,
          height: heightBase + rand() * (tier === 2 ? 9.5 : 7.5),
          lean: fan * (0.34 + rand() * 0.24) + (rand() - 0.5) * 0.16,
          baseWidth: (tier === 2 ? 2.1 : 1.7) + rand() * 0.85,
          shade: (tier === 0 ? (rand() < 0.65 ? 0 : 1) : b % 3) as 0 | 1 | 2,
          sunTip: tier >= 1 && rand() > 0.58,
          phase: rand() * Math.PI * 2,
        });
      }
      this.grassClumps.push({ u, yOffset, tier, blades });
    };

    const tier0Count = this.compact ? 6 : 16;
    for (let i = 0; i < tier0Count; i++) {
      const u = -0.68 + (i / Math.max(1, tier0Count - 1)) * 1.36 + (rand() - 0.5) * 0.05;
      buildClump(u, -2 + rand() * 4.5, 0, 0.85);
    }

    const tier1Count = this.compact ? 8 : 18;
    for (let i = 0; i < tier1Count; i++) {
      const u = -0.66 + (i / Math.max(1, tier1Count - 1)) * 1.32 + (rand() - 0.5) * 0.05;
      buildClump(u, 3 + rand() * 7, 1, 0.95);
    }
    // Highland mountain grass tucked into weathered boulder crevices near the oak roots
    if (!this.compact) {
      const rootPocketUs = [-0.46, -0.34, -0.18, 0.17, 0.35, 0.48];
      for (const ru of rootPocketUs) {
        buildClump(ru + (rand() - 0.5) * 0.04, 7 + rand() * 5, 1, 1.15);
      }
    }

    const tier2Count = this.compact ? 7 : 18;
    for (let i = 0; i < tier2Count; i++) {
      const u = -0.7 + (i / Math.max(1, tier2Count - 1)) * 1.4 + (rand() - 0.5) * 0.05;
      buildClump(u, 12 + rand() * 14, 2, 1.0);
    }

    // Weathered Angular Cliff Boulders Draped in Emerald Moss framing the oak roots
    this.stones = [
      { xOff: -122, yOff: 12, rx: 32, ry: 15.5, rot: -0.12, hasMoss: true, shapeVariant: 0 },
      { xOff: -78, yOff: 18, rx: 22, ry: 11.2, rot: 0.08, hasMoss: true, shapeVariant: 1 },
      { xOff: -32, yOff: 22, rx: 16, ry: 8.5, rot: -0.05, hasMoss: true, shapeVariant: 2 },
      { xOff: 34, yOff: 21, rx: 17.5, ry: 8.8, rot: 0.07, hasMoss: true, shapeVariant: 1 },
      { xOff: 84, yOff: 16, rx: 27, ry: 13.5, rot: 0.11, hasMoss: true, shapeVariant: 2 },
      { xOff: 130, yOff: 13, rx: 30, ry: 14.5, rot: -0.09, hasMoss: true, shapeVariant: 0 },
    ];

    // Delicate Wildflowers (white & cream-yellow) scattered across the meadow (Stages 3-6)
    this.wildflowers = [];
    const flowerSpots: Array<{ u: number; yOff: number; tier: 1 | 2; minStage: TreeStageIndex }> = [
      { u: -0.78, yOff: 10, tier: 1, minStage: 2 },
      { u: -0.73, yOff: 13, tier: 2, minStage: 2 },
      { u: -0.52, yOff: 14, tier: 2, minStage: 2 },
      { u: 0.44, yOff: 13, tier: 2, minStage: 2 },
      { u: 0.68, yOff: 11, tier: 1, minStage: 2 },
      { u: 0.74, yOff: 15, tier: 2, minStage: 2 },
      { u: -0.62, yOff: 9, tier: 1, minStage: 3 },
      { u: -0.28, yOff: 19, tier: 2, minStage: 3 },
      { u: 0.27, yOff: 18, tier: 2, minStage: 3 },
      { u: 0.56, yOff: 17, tier: 2, minStage: 3 },
      { u: -0.84, yOff: 17, tier: 2, minStage: 4 },
      { u: -0.39, yOff: 16, tier: 2, minStage: 4 },
      { u: 0.12, yOff: 21, tier: 2, minStage: 4 },
      { u: 0.82, yOff: 16, tier: 2, minStage: 4 },
      { u: -0.16, yOff: 22, tier: 2, minStage: 5 },
      { u: 0.36, yOff: 20, tier: 2, minStage: 5 },
    ];
    for (let i = 0; i < flowerSpots.length; i++) {
      const f = flowerSpots[i];
      this.wildflowers.push({
        u: f.u,
        yOffset: f.yOff,
        stemH: 7.5 + rand() * 5.5,
        lean: (rand() - 0.5) * 0.35,
        radius: 2.0 + rand() * 1.15,
        variant: i % 3 === 0 ? 'cream' : 'white',
        phase: rand() * Math.PI * 2,
        tier: f.tier,
        minStage: f.minStage,
      });
    }

    // Resting Fallen Leaves & Petals scattered softly on the mossy grass under the canopy (Stages 4-6)
    this.groundLitter = [];
    const litterCount = this.compact ? 6 : 16;
    for (let i = 0; i < litterCount; i++) {
      const isPetal = i % 2 === 1;
      this.groundLitter.push({
        xOff: (rand() - 0.5) * 235,
        yOff: 9 + rand() * 14,
        rot: (rand() - 0.5) * 0.85,
        scale: isPetal ? 0.25 + rand() * 0.12 : 0.26 + rand() * 0.12,
        kind: isPetal ? 'petal' : 'leaf',
        colorIdx: i % 3,
        minStage: isPetal ? 4 : 3,
      });
    }

    // 2 Graceful Butterflies orbiting the sunlit crown (Day/Dawn/Sunset, Stages 4-6)
    this.butterflies = [
      {
        anchorXOff: 64,
        anchorY: 132,
        orbitRx: 42,
        orbitRy: 22,
        speed: 0.48,
        phase: 0.4,
        wingSpeed: 9.2,
        scale: 0.92,
        windDriftX: 0,
        windDriftY: 0,
        minStage: 3,
      },
      {
        anchorXOff: -72,
        anchorY: 148,
        orbitRx: 36,
        orbitRy: 19,
        speed: 0.41,
        phase: 3.1,
        wingSpeed: 8.4,
        scale: 0.78,
        windDriftX: 0,
        windDriftY: 0,
        minStage: 4,
      },
    ];

    // Twinkling night stars
    this.stars = [];
    for (let i = 0; i < 46; i++) {
      this.stars.push({
        u: rand(),
        y: 12 + rand() * 155,
        r: 0.65 + rand() * 1.25,
        phase: rand() * Math.PI * 2,
        speed: 1.1 + rand() * 2.2,
      });
    }

    // Wispy high-altitude sky clouds
    this.clouds = [
      {
        u: 0.16,
        y: 54,
        scale: 1.0,
        speed: 2.6,
        puffs: [
          { dx: -24, dy: 4, rx: 24, ry: 8.5 },
          { dx: 0, dy: -2, rx: 28, ry: 11.5 },
          { dx: 26, dy: 4, rx: 22, ry: 8 },
        ],
      },
      {
        u: 0.74,
        y: 80,
        scale: 0.85,
        speed: 1.9,
        puffs: [
          { dx: -20, dy: 3, rx: 20, ry: 7.5 },
          { dx: 4, dy: -2, rx: 24, ry: 9.8 },
          { dx: 24, dy: 4, rx: 18, ry: 7 },
        ],
      },
      {
        u: 0.46,
        y: 38,
        scale: 0.68,
        speed: 1.3,
        puffs: [
          { dx: -16, dy: 2, rx: 18, ry: 6.5 },
          { dx: 10, dy: -1, rx: 22, ry: 8 },
        ],
      },
    ];

    // Multi-layered slow-drifting Sea of Clouds across the alpine valley chasm
    this.seaClouds = [];
    const seaLayers: Array<{ layer: 0 | 1 | 2; count: number; yBase: number; speed: number; scale: number }> = [
      { layer: 0, count: 8, yBase: 228, speed: 1.6, scale: 0.85 },
      { layer: 1, count: 9, yBase: 248, speed: 2.8, scale: 1.05 },
      { layer: 2, count: 8, yBase: 268, speed: 4.1, scale: 1.2 },
    ];
    for (const sl of seaLayers) {
      for (let i = 0; i < sl.count; i++) {
        const puffs: Array<{ dx: number; dy: number; rx: number; ry: number }> = [];
        const puffCount = 3 + Math.floor(rand() * 3);
        for (let k = 0; k < puffCount; k++) {
          const frac = puffCount > 1 ? k / (puffCount - 1) - 0.5 : 0;
          puffs.push({
            dx: frac * (56 + rand() * 24) * sl.scale,
            dy: (rand() - 0.5) * 9 * sl.scale - Math.cos(frac * Math.PI) * 5,
            rx: (26 + rand() * 22) * sl.scale,
            ry: (10 + rand() * 7.5) * sl.scale,
          });
        }
        this.seaClouds.push({
          u: -0.15 + (i / sl.count) * 1.3 + (rand() - 0.5) * 0.08,
          y: sl.yBase + (rand() - 0.5) * 10,
          rx: 42 * sl.scale,
          ry: 15 * sl.scale,
          speed: sl.speed * (0.85 + rand() * 0.3),
          layer: sl.layer,
          puffs,
        });
      }
    }

    // Drifting fireflies (night) & sunlit dust motes (day/dawn/sunset)
    this.motes = [];
    const moteCount = this.compact ? 8 : 24;
    for (let i = 0; i < moteCount; i++) {
      this.motes.push({
        xOff: (rand() - 0.5) * 340,
        y: 60 + rand() * 212,
        r: 1.8 + rand() * 2.4,
        phase: rand() * Math.PI * 2,
        speedX: 0.34 + rand() * 0.52,
        speedY: 0.42 + rand() * 0.62,
        driftAmpX: 10 + rand() * 20,
        driftAmpY: 8 + rand() * 14,
        blinkSpeed: 1.15 + rand() * 1.9,
      });
    }
  }

  private seedInitialParticles(): void {
    this.updateSkeleton();
    const target = this.compact
      ? Math.min(3, this.blueprint.ambientFallTarget)
      : this.blueprint.ambientFallTarget;
    if (target <= 0) return;

    const initialCount = Math.max(1, Math.floor(target * 0.5));
    for (let i = 0; i < initialCount; i++) {
      const p = this.spawnFallingParticle(false);
      if (p) {
        p.y += 25 + this.simRand() * 95;
        p.alpha = 0.9;
      }
    }
  }

  private getBranchPoint(b: BranchNode, t: number): { x: number; y: number } {
    const inv = 1 - t;
    return {
      x: inv * inv * b.x0 + 2 * inv * t * b.cx + t * t * b.x1,
      y: inv * inv * b.y0 + 2 * inv * t * b.cy + t * t * b.y1,
    };
  }

  /* -------------------------------------------------------------------------
     Continuous-Phase Traveling Wind Field (Zero Phase Jitter!)
     ------------------------------------------------------------------------- */
  private getWaveEnvelope(w: GustWave): number {
    if (w.age < 0) return 0;
    if (w.age < w.riseTime) {
      // Silky cosine ease-in over ~0.45s (zero derivative at start & peak)
      return 0.5 - 0.5 * Math.cos((w.age / w.riseTime) * Math.PI);
    }
    if (w.age < w.riseTime + w.holdTime) {
      return 1.0;
    }
    const decayAge = w.age - w.riseTime - w.holdTime;
    if (decayAge < w.decayTime) {
      const remain = 1 - decayAge / w.decayTime;
      return remain * remain * Math.sqrt(remain); // gentle C1 settle over 3.5-4.5s
    }
    return 0;
  }

  private getWaveSpatialFactor(w: GustWave, x: number): number {
    const ahead = (x - w.waveFrontX) * w.direction;
    if (ahead > 0) {
      // Smooth wave front approaching from upwind
      const sigma = w.waveWidth * 0.58;
      return Math.exp(-(ahead * ahead) / (2 * sigma * sigma));
    }
    // Broad lush trailing wake behind the wave front so canopy settles fluidly
    const wakeSigma = w.waveWidth * 1.48;
    return 0.34 + 0.66 * Math.exp(-(ahead * ahead) / (2 * wakeSigma * wakeSigma));
  }

  private getWindAtX(x: number): number {
    if (this.reducedMotion) return 0;
    const sp = x * 0.0075;
    const wp = this.windPhase;
    const ambient =
      Math.sin(wp * 0.62 - sp) * 0.26 +
      Math.sin(wp * 1.24 - sp * 1.35 + 1.1) * 0.13 +
      Math.sin(wp * 0.26 + 2.4) * 0.17;

    let gustSum = 0;
    for (let i = 0; i < this.gustWaves.length; i++) {
      const w = this.gustWaves[i];
      const env = this.getWaveEnvelope(w);
      if (env <= 0.0005) continue;
      gustSum += w.peakStrength * env * this.getWaveSpatialFactor(w, x) * w.direction * 1.38;
    }
    return ambient + gustSum;
  }

  private getGustIntensityAtX(x: number): number {
    if (this.reducedMotion) return 0;
    let intensity = 0;
    for (let i = 0; i < this.gustWaves.length; i++) {
      const w = this.gustWaves[i];
      const env = this.getWaveEnvelope(w);
      if (env <= 0.0005) continue;
      intensity += w.peakStrength * env * this.getWaveSpatialFactor(w, x);
    }
    return clamp(intensity, 0, 1.45);
  }

  private spawnFallingParticle(
    fromGust: boolean,
    normXTarget?: number,
    gustDir: 1 | -1 = 1
  ): FallingParticle | null {
    if (this.stage <= 1) return null; // Stages 1 & 2 strictly have 0 falling leaves
    const allLeaves = this.blueprint.leavesFront.length
      ? this.blueprint.leavesFront
      : this.blueprint.leavesMid;
    if (allLeaves.length === 0) return null;

    const { vw, cx, treeScale } = this.getViewportMetrics();
    const spawnPetal =
      this.stage >= 4 && this.blueprint.blossoms.length > 0 && this.simRand() < 0.34;

    let spawnX = vw * 0.5;
    let spawnY = 120;

    if (this.overlayOnly) {
      // In 8K AI photo overlay mode, release oak leaves naturally from the upper oak canopy zone
      const span = Math.min(vw * 0.78, (this.blueprint.canopySpanX + 36) * treeScale);
      const targetX = typeof normXTarget === 'number' ? normXTarget * vw : cx + (this.simRand() - 0.5) * span;
      spawnX = clamp(targetX + (this.simRand() - 0.5) * 44, 24, vw - 24);
      spawnY = clamp(this.blueprint.canopyTopY + 12 + this.simRand() * 118, 36, 185);
    } else {
      // Pick a leaf or blossom near the sweeping gust wave front when triggered by a gust!
      const pickBestPoint = (
        items: Array<{ branchId: number; t: number; offsetX: number; offsetY: number }>
      ): { x: number; y: number } | null => {
        if (items.length === 0) return null;
        const targetX = typeof normXTarget === 'number' ? normXTarget * vw : null;
        let best: { x: number; y: number } | null = null;
        let bestDist = Infinity;
        const tries = targetX !== null ? 8 : 1;

        for (let k = 0; k < tries; k++) {
          const item = items[Math.floor(this.simRand() * items.length)];
          const br = this.blueprint.branches[item.branchId];
          if (!br) continue;
          const pt = this.getBranchPoint(br, item.t);
          const px = pt.x + item.offsetX;
          const py = pt.y + item.offsetY;
          if (targetX === null) return { x: px, y: py };
          const d = Math.abs(px - targetX);
          if (d < bestDist) {
            bestDist = d;
            best = { x: px, y: py };
          }
        }
        return best;
      };

      const chosen = spawnPetal
        ? pickBestPoint(this.blueprint.blossoms)
        : pickBestPoint(allLeaves);
      if (!chosen) return null;
      spawnX = chosen.x;
      spawnY = chosen.y;
    }

    const particle: FallingParticle = {
      x: spawnX,
      y: spawnY,
      vx: (fromGust ? 28 + this.simRand() * 34 : 6 + this.simRand() * 12) * gustDir,
      vy: spawnPetal ? 13 + this.simRand() * 9 : 16 + this.simRand() * 11,
      rot: this.simRand() * Math.PI * 2,
      rotSpeed: (this.simRand() - 0.5) * (fromGust ? 2.8 : 1.8),
      flipPhase: this.simRand() * Math.PI * 2,
      flipSpeed: 2.0 + this.simRand() * 2.0,
      swayPhase: this.simRand() * Math.PI * 2,
      swayFreq: 1.25 + this.simRand() * 1.05,
      scale: spawnPetal ? 0.34 + this.simRand() * 0.15 : 0.32 + this.simRand() * 0.15,
      kind: spawnPetal ? 'petal' : 'leaf',
      colorIdx: Math.floor(this.simRand() * 3),
      state: 'falling',
      landedTimer: 0,
      maxLandedTime: 2.8 + this.simRand() * 1.4, // Rests gently on the grass before dissolving
      alpha: 0,
      fromGust,
    };

    if (this.falling.length > 40) {
      this.falling.shift();
    }
    this.falling.push(particle);
    return particle;
  }

  private updateSkeleton(): void {
    const { cx, treeScale } = this.getViewportMetrics();
    const baseY = this.GROUND_BASE_Y + 3;
    const wp = this.windPhase;

    for (let i = 0; i < this.blueprint.branches.length; i++) {
      const b = this.blueprint.branches[i];
      let x0 = cx;
      let y0 = baseY;
      let parentDeltaAngle = 0;

      if (b.parentId >= 0) {
        const p = this.blueprint.branches[b.parentId];
        const anchor = this.getBranchPoint(p, b.parentT);
        x0 = anchor.x;
        y0 = anchor.y;
        parentDeltaAngle = p.liveAngle - p.baseAngle;
      }

      const len = b.length * treeScale;
      const sampleX = x0 + Math.cos(b.baseAngle) * len * 0.55;
      const localWind = this.getWindAtX(sampleX);
      const localGust = this.getGustIntensityAtX(sampleX);

      // Strictly uses continuous windPhase * constant frequency (zero jitter!)
      const localWave = this.reducedMotion
        ? 0
        : Math.sin(wp * (0.95 + b.depth * 0.28) + b.phase) * (0.2 + localGust * 0.26);
      const sway = (localWind + localWave) * b.swayFactor;
      const liveAngle = b.baseAngle + parentDeltaAngle * 0.72 + sway;

      const x1 = x0 + Math.cos(liveAngle) * len;
      const y1 = y0 + Math.sin(liveAngle) * len;

      const midX = (x0 + x1) * 0.5;
      const midY = (y0 + y1) * 0.5;
      const perpX = -Math.sin(liveAngle);
      const perpY = Math.cos(liveAngle);
      const bend = b.curveBias * len;

      b.x0 = x0;
      b.y0 = y0;
      b.cx = midX + perpX * bend;
      b.cy = midY + perpY * bend;
      b.x1 = x1;
      b.y1 = y1;
      b.liveAngle = liveAngle;
    }
  }

  private updatePhysics(dt: number): void {
    this.elapsed += dt;
    const { vw, cx } = this.getViewportMetrics();

    // Update active traveling gust waves and compute smooth global gust energy
    let targetGust = 0;
    for (let i = this.gustWaves.length - 1; i >= 0; i--) {
      const w = this.gustWaves[i];
      w.age += dt;
      w.waveFrontX += w.waveSpeed * w.direction * dt;
      const env = this.getWaveEnvelope(w);
      targetGust += env * w.peakStrength;
      if (w.age >= w.riseTime + w.holdTime + w.decayTime) {
        this.gustWaves.splice(i, 1);
      }
    }
    targetGust = clamp(targetGust, 0, 1.45);

    // Silky exponential smoothing + continuous phase accumulation (guaranteed C1 smooth!)
    this.smoothGust += (targetGust - this.smoothGust) * (1 - Math.exp(-dt * 4.5));
    this.windPhase += dt * (1.0 + this.smoothGust * 1.15);

    // Periodic gentle spontaneous natural breeze swells
    if (this.elapsed >= this.nextNaturalBreezeAt) {
      const dir: 1 | -1 = this.simRand() > 0.25 ? 1 : -1;
      if (this.gustWaves.length < 2) {
        this.gustWaves.push({
          age: 0,
          riseTime: 0.85,
          holdTime: 0.65,
          decayTime: 3.6 + this.simRand() * 0.8,
          peakStrength: 0.34 + this.simRand() * 0.22,
          direction: dir,
          waveFrontX: dir > 0 ? cx - vw * 0.56 : cx + vw * 0.56,
          waveSpeed: 125 + this.simRand() * 25,
          waveWidth: 125,
        });
      }
      this.nextNaturalBreezeAt = this.elapsed + 8.0 + this.simRand() * 6.5;
    }

    this.updateSkeleton();

    const centerWind = this.getWindAtX(cx);

    // Process staggered gust-shed leaves/petals over ~0.9s
    for (let i = this.pendingGustFalls.length - 1; i >= 0; i--) {
      const item = this.pendingGustFalls[i];
      item.delay -= dt;
      if (item.delay <= 0) {
        this.spawnFallingParticle(true, item.normXTarget, item.direction);
        this.pendingGustFalls.splice(i, 1);
      }
    }

    // Update drifting sky clouds
    for (const c of this.clouds) {
      c.u += ((c.speed + centerWind * 1.6) * dt) / Math.max(420, vw);
      if (c.u > 1.24) c.u = -0.24;
      if (c.u < -0.26) c.u = 1.22;
    }

    // Update slow-drifting Sea of Clouds across the alpine valley
    for (const sc of this.seaClouds) {
      sc.u += ((sc.speed + centerWind * 1.1) * dt) / Math.max(460, vw);
      if (sc.u > 1.28) sc.u = -0.28;
      if (sc.u < -0.3) sc.u = 1.26;
    }

    // Update interactive wind ribbons
    for (let i = this.windRibbons.length - 1; i >= 0; i--) {
      const r = this.windRibbons[i];
      r.life += dt;
      r.x += r.speed * dt;
      if (r.life >= r.maxLife) {
        this.windRibbons.splice(i, 1);
      }
    }

    // Gentle wind drift on butterflies (smooth spring back to orbit)
    if (this.stage >= 3 && this.atmosphere !== 'night') {
      for (const bf of this.butterflies) {
        const bx = cx + bf.anchorXOff;
        const localWind = this.getWindAtX(bx);
        const targetDriftX = localWind * 14;
        const targetDriftY = -Math.abs(localWind) * 4.5;
        const k = 1 - Math.exp(-dt * 2.2);
        bf.windDriftX += (targetDriftX - bf.windDriftX) * k;
        bf.windDriftY += (targetDriftY - bf.windDriftY) * k;
      }
    }

    // Spawn ambient falling leaves/petals according to stage biological quota
    const targetFall = this.compact
      ? Math.min(3, this.blueprint.ambientFallTarget)
      : this.blueprint.ambientFallTarget;

    if (targetFall > 0) {
      const activeAmbient = this.falling.filter((f) => !f.fromGust).length;
      this.fallSpawnCooldown -= dt;
      if (activeAmbient < targetFall && this.fallSpawnCooldown <= 0) {
        this.spawnFallingParticle(false, undefined, centerWind >= 0 ? 1 : -1);
        this.fallSpawnCooldown =
          this.stage === 2 ? 2.5 + this.simRand() * 2.2 : 0.85 + this.simRand() * 1.15;
      }
    }

    // Update 3D tumbling falling leaves & petals
    for (let i = this.falling.length - 1; i >= 0; i--) {
      const p = this.falling[i];
      if (p.state === 'falling') {
        p.alpha = Math.min(1, p.alpha + dt * 2.8);
        const localWind = this.getWindAtX(p.x);
        p.swayPhase += p.swayFreq * dt;
        p.flipPhase += p.flipSpeed * dt;
        p.rot += (p.rotSpeed + localWind * 0.32) * dt;

        const glideOsc = Math.sin(p.swayPhase) * (p.kind === 'petal' ? 24 : 19);
        const targetVx = localWind * 25 + glideOsc;
        p.vx = lerp(p.vx, targetVx, Math.min(1, dt * 2.2));

        const lift = Math.abs(Math.cos(p.flipPhase)) * 5.2;
        p.x += p.vx * dt;
        p.y += Math.max(6.5, p.vy - lift) * dt;

        const groundY = this.overlayOnly
          ? this.VH + 16
          : this.getGroundY(p.x, cx, vw) + 5 + (p.colorIdx - 1) * 3.8;
        if (p.y >= groundY) {
          if (this.overlayOnly || Math.abs(p.x - cx) > vw * 0.38) {
            // Leaves drifting out over the cliff precipice glide into the valley abyss
            this.falling.splice(i, 1);
          } else {
            p.y = groundY;
            p.state = 'landed';
            p.landedTimer = 0;
            p.rot = (this.simRand() - 0.5) * 0.42;
          }
        } else if (p.x < -44 || p.x > vw + 44) {
          this.falling.splice(i, 1);
        }
      } else {
        p.landedTimer += dt;
        if (p.landedTimer > p.maxLandedTime * 0.68) {
          const fadeT =
            (p.landedTimer - p.maxLandedTime * 0.68) / (p.maxLandedTime * 0.32);
          p.alpha = clamp(1 - fadeT, 0, 1);
        }
        if (p.landedTimer >= p.maxLandedTime) {
          this.falling.splice(i, 1);
        }
      }
    }
  }

  private startLoop(): void {
    const tick = (now: number) => {
      if (this.destroyed || this.reducedMotion || this.paused) {
        this.rafId = null;
        return;
      }
      // Strictly cap dt <= 0.033s for silky frame stability
      const rawDt = this.lastTimestamp === 0 ? 0.016 : (now - this.lastTimestamp) / 1000;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.033);
      this.lastTimestamp = now;

      this.updatePhysics(dt);
      this.renderFrame(dt);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  /* -------------------------------------------------------------------------
     Drawing Passes (Multi-Layer Botanical Compositing)
     ------------------------------------------------------------------------- */
  private renderFrame(_dt: number): void {
    const ctx = this.ctx;
    const p = PALETTES[this.atmosphere];
    const { scale, vw, cx, treeScale } = this.getViewportMetrics();
    const t = this.elapsed;

    if (this.reducedMotion) {
      this.updateSkeleton();
    }

    ctx.save();
    if (this.overlayOnly) {
      ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
    ctx.scale(this.dpr * scale, this.dpr * scale);

    // Transparent 60fps overlay mode for 8K AI Photo: beams, faint mist wisps, motes, wind & 3D tumbling oak leaves!
    if (this.overlayOnly) {
      if (!this.compact) {
        this.drawVolumetricBeams(ctx, p, vw, cx, t, true);
      }
      this.drawOverlayMistWisps(ctx, p, vw, t);
      this.drawAmbientMotes(ctx, p, cx, t);
      if (this.windRibbons.length > 0) {
        this.drawWindRibbons(ctx, p);
      }
      if (this.falling.length > 0) {
        this.drawFallingParticles(ctx);
      }
      if (this.sessionActive) {
        ctx.strokeStyle = p.leafShades[4];
        ctx.globalAlpha = 0.42 + Math.sin(t * 2.2) * 0.14;
        ctx.lineWidth = 2.4;
        ctx.strokeRect(2, 2, vw - 4, this.VH - 4);
        ctx.globalAlpha = 1;
      }
      ctx.restore();
      return;
    }

    // 1. Sky Gradient & Celestial Atmosphere (transparent offscreen crescent moon!)
    this.drawSkyAndCelestial(ctx, p, vw, cx, t);

    // 2. Epic Snow-Capped Alpine Peaks, Vast Winding-River Valley & Multi-Layered Sea of Clouds
    this.drawHillsAndMist(ctx, p, vw, t);

    // 3. Back Volumetric Sunbeams / Moonbeams
    if (!this.compact) {
      this.drawVolumetricBeams(ctx, p, vw, cx, t, false);
    }

    // 4. Dramatic Low-Angle Weathered Cliff Ledge, Emerald Moss Boulders & Back Highland Grass
    this.drawGroundAndBackEcology(ctx, p, vw, cx, treeScale, t);

    // 5. Stage 0 (Sprout) OR Stages 1..5 (3-Layer Botanical Tree)
    if (this.stage === 0) {
      this.drawStage0Sprout(ctx, p, cx, treeScale, t);
    } else {
      // Layer 1: Deep Back Foliage (behind woody trunk & branches — extra lush on Stages 5-6)
      this.drawLeafLayer(ctx, this.blueprint.leavesBack, treeScale, 1.0);

      // Layer 2: Sculpted Buttress Roots + Tapered Bark Trunk & Branches + Weeping Moss Vines
      this.drawRoots(ctx, p, vw, cx, treeScale);
      this.drawBranches(ctx, p, treeScale);
      if (this.blueprint.vines.length > 0) {
        this.drawHangingVines(ctx, p, treeScale);
      }

      // Layer 3: Mid & Sunlit Front Foliage
      this.drawLeafLayer(ctx, this.blueprint.leavesMid, treeScale, 1.0);
      this.drawLeafLayer(ctx, this.blueprint.leavesFront, treeScale, 1.0);

      // Botanical Jewels: Flower Buds (Stage 4), Blossoms (Stage 5-6), Golden Lantern Fruits (Stage 6)
      if (this.blueprint.buds.length > 0) {
        this.drawBuds(ctx, treeScale);
      }
      if (this.blueprint.blossoms.length > 0) {
        this.drawBlossoms(ctx, treeScale);
      }
      if (this.blueprint.fruits.length > 0) {
        this.drawGoldenFruits(ctx, p, treeScale, t);
      }
    }

    // 6. Tier 1 Mid-Ground Grass, Wildflowers & Resting Fallen Leaves (interweaving around roots & stones!)
    this.drawGrassTier(ctx, p, vw, cx, 1);
    if (this.stage >= 2) {
      this.drawWildflowers(ctx, p, vw, cx, 1);
    }
    if (this.stage >= 3) {
      this.drawGroundLitter(ctx, vw, cx, treeScale);
    }

    // 7. Foreground Volumetric Light Rays Piercing Foliage Gaps
    if (!this.compact && this.stage >= 2) {
      this.drawVolumetricBeams(ctx, p, vw, cx, t, true);
    }

    // 8. Ambient Sunlit Motes / Nighttime Fireflies + Daytime Butterflies (Stages 4-6)
    this.drawAmbientMotes(ctx, p, cx, t);
    if (!this.compact && this.stage >= 3 && this.atmosphere !== 'night') {
      this.drawButterflies(ctx, p, cx, treeScale, t);
    }

    // 9. Interactive Wind Ribbons
    if (this.windRibbons.length > 0) {
      this.drawWindRibbons(ctx, p);
    }

    // 10. 3D Tumbling Falling Leaves & Petals
    if (this.falling.length > 0) {
      this.drawFallingParticles(ctx);
    }

    // 11. Tier 2 Foreground Clumped Grass & Wildflowers (overlapping root tips, stones & fallen leaves)
    this.drawGrassTier(ctx, p, vw, cx, 2);
    if (this.stage >= 2) {
      this.drawWildflowers(ctx, p, vw, cx, 2);
    }

    // 12. Subtle Active Focus Session Aura Border
    if (this.sessionActive) {
      ctx.strokeStyle = p.leafShades[4];
      ctx.globalAlpha = 0.42 + Math.sin(t * 2.2) * 0.14;
      ctx.lineWidth = 2.4;
      ctx.strokeRect(2, 2, vw - 4, this.VH - 4);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  private drawSkyAndCelestial(
    ctx: CanvasRenderingContext2D,
    p: ScenePalette,
    vw: number,
    cx: number,
    t: number
  ): void {
    const sky = ctx.createLinearGradient(0, 0, 0, this.VH * 0.9);
    sky.addColorStop(0, p.skyTop);
    sky.addColorStop(0.55, p.skyMid);
    sky.addColorStop(1, p.skyHorizon);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, vw, this.VH);

    // Night stars
    if (this.atmosphere === 'night') {
      for (const s of this.stars) {
        const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
        ctx.fillStyle = `rgba(248, 243, 218, ${twinkle.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.u * vw, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Celestial Body (Sun / Dawn Glow / Sunset Orb / Crystal-Clear Crescent Moon)
    if (this.atmosphere === 'day') {
      const sx = vw * 0.8;
      const sy = 62;
      const halo = ctx.createRadialGradient(sx, sy, 8, sx, sy, 128);
      halo.addColorStop(0, p.celestialGlow);
      halo.addColorStop(0.35, 'rgba(252, 226, 155, 0.32)');
      halo.addColorStop(1, 'rgba(252, 226, 155, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(sx, sy, 128, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = p.celestialCore;
      ctx.globalAlpha = 0.92;
      ctx.beginPath();
      ctx.arc(sx, sy, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (this.atmosphere === 'dawn') {
      const sx = vw * 0.76;
      const sy = 212;
      const halo = ctx.createRadialGradient(sx, sy, 10, sx, sy, 175);
      halo.addColorStop(0, 'rgba(255, 226, 194, 0.72)');
      halo.addColorStop(0.45, 'rgba(247, 178, 140, 0.28)');
      halo.addColorStop(1, 'rgba(247, 178, 140, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(sx, sy, 175, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.atmosphere === 'sunset') {
      const sx = cx + vw * 0.22;
      const sy = 216;
      const halo = ctx.createRadialGradient(sx, sy, 12, sx, sy, 190);
      halo.addColorStop(0, 'rgba(255, 220, 145, 0.76)');
      halo.addColorStop(0.42, 'rgba(245, 144, 70, 0.34)');
      halo.addColorStop(1, 'rgba(245, 144, 70, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(sx, sy, 190, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = p.celestialCore;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.arc(sx, sy, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else {
      // Crystal-clear Crescent Moon rendered from transparent destination-out sprite!
      const mx = vw * 0.8;
      const my = 66;
      const halo = ctx.createRadialGradient(mx - 4, my + 2, 4, mx, my, 96);
      halo.addColorStop(0, 'rgba(205, 230, 248, 0.36)');
      halo.addColorStop(0.38, 'rgba(143, 183, 214, 0.16)');
      halo.addColorStop(1, 'rgba(143, 183, 214, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(mx, my, 96, 0, Math.PI * 2);
      ctx.fill();

      const moonDrawSize = 48;
      ctx.drawImage(
        this.atlas.crescentMoon,
        mx - moonDrawSize * 0.5,
        my - moonDrawSize * 0.5,
        moonDrawSize,
        moonDrawSize
      );
    }

    // Soft drifting clouds
    ctx.save();
    ctx.fillStyle = p.cloudFill;
    ctx.globalAlpha = p.cloudAlpha;
    for (const cloud of this.clouds) {
      const x = cloud.u * vw;
      ctx.beginPath();
      for (const pf of cloud.puffs) {
        ctx.moveTo(x + (pf.dx + pf.rx) * cloud.scale, cloud.y + pf.dy * cloud.scale);
        ctx.ellipse(
          x + pf.dx * cloud.scale,
          cloud.y + pf.dy * cloud.scale,
          pf.rx * cloud.scale,
          pf.ry * cloud.scale,
          0,
          0,
          Math.PI * 2
        );
      }
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Subtle translucent mountain mist wisps for the 8K AI Photo 60fps overlay mode.
   */
  private drawOverlayMistWisps(
    ctx: CanvasRenderingContext2D,
    p: ScenePalette,
    vw: number,
    t: number
  ): void {
    ctx.save();
    ctx.fillStyle = p.seaCloudTop;
    for (const sc of this.seaClouds) {
      if (sc.layer !== 1) continue;
      const x = sc.u * vw;
      const y = sc.y + 8 + Math.sin(t * 0.35 + sc.u * 5) * 2.5;
      ctx.globalAlpha = this.atmosphere === 'night' ? 0.08 : 0.13;
      ctx.beginPath();
      for (const pf of sc.puffs) {
        ctx.moveTo(x + pf.dx + pf.rx, y + pf.dy);
        ctx.ellipse(x + pf.dx, y + pf.dy, pf.rx * 1.1, pf.ry * 0.72, 0, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Epic Alpine Panorama:
   * 1. Far towering snow-capped mountain peaks catching golden-hour sunset / silver moonlight
   * 2. Atmospheric-perspective plunging valley walls
   * 3. Sunlit/moonlit winding rivers snaking through the valley floor
   * 4. Slow-drifting 3-tier billowing Sea of Clouds across the valley chasm
   */
  private drawHillsAndMist(
    ctx: CanvasRenderingContext2D,
    p: ScenePalette,
    vw: number,
    t: number
  ): void {
    ctx.save();

    // 1. Far Towering Snow-Capped Alpine Mountain Range
    const peaks: Array<{
      xFrac: number;
      peakY: number;
      leftSpan: number;
      rightSpan: number;
      baseY: number;
    }> = [
      { xFrac: 0.08, peakY: 162, leftSpan: 0.18, rightSpan: 0.17, baseY: 244 },
      { xFrac: 0.24, peakY: 146, leftSpan: 0.16, rightSpan: 0.16, baseY: 242 },
      { xFrac: 0.41, peakY: 170, leftSpan: 0.15, rightSpan: 0.14, baseY: 246 },
      { xFrac: 0.62, peakY: 164, leftSpan: 0.15, rightSpan: 0.16, baseY: 246 },
      { xFrac: 0.79, peakY: 142, leftSpan: 0.17, rightSpan: 0.16, baseY: 242 },
      { xFrac: 0.94, peakY: 158, leftSpan: 0.15, rightSpan: 0.16, baseY: 246 },
    ];

    for (let i = 0; i < peaks.length; i++) {
      const pk = peaks[i];
      const px = pk.xFrac * vw;
      const lx = (pk.xFrac - pk.leftSpan) * vw;
      const rx = (pk.xFrac + pk.rightSpan) * vw;
      const py = pk.peakY;
      const by = pk.baseY;

      // Shadowed left mountain face
      const shadowFace = ctx.createLinearGradient(px, py, lx, by);
      shadowFace.addColorStop(0, p.peakDark);
      shadowFace.addColorStop(1, p.valleyFar);
      ctx.fillStyle = shadowFace;
      ctx.beginPath();
      ctx.moveTo(lx, by);
      ctx.lineTo(lerp(lx, px, 0.48), lerp(by, py, 0.52) - 5);
      ctx.lineTo(px, py);
      ctx.lineTo(px - (px - lx) * 0.12, by);
      ctx.closePath();
      ctx.fill();

      // Sunlit right mountain ridge face
      const litFace = ctx.createLinearGradient(px, py, rx, by);
      litFace.addColorStop(0, p.peakMid);
      litFace.addColorStop(1, p.valleyFar);
      ctx.fillStyle = litFace;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(lerp(px, rx, 0.52), lerp(py, by, 0.48) - 4);
      ctx.lineTo(rx, by);
      ctx.lineTo(px - (px - lx) * 0.12, by);
      ctx.closePath();
      ctx.fill();

      // Snow-capped alpine crest (lit right snowfield + cool shadowed left snowfield)
      const snowDepth = (by - py) * 0.42;
      ctx.fillStyle = p.snowLit;
      ctx.globalAlpha = this.atmosphere === 'night' ? 0.72 : 0.9;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + (rx - px) * 0.34, py + snowDepth * 0.85);
      ctx.lineTo(px + (rx - px) * 0.16, py + snowDepth * 0.68);
      ctx.lineTo(px + (rx - px) * 0.04, py + snowDepth * 0.92);
      ctx.lineTo(px - (px - lx) * 0.04, py + snowDepth * 0.55);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = p.snowShadow;
      ctx.globalAlpha = this.atmosphere === 'night' ? 0.55 : 0.72;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - (px - lx) * 0.04, py + snowDepth * 0.55);
      ctx.lineTo(px - (px - lx) * 0.22, py + snowDepth * 0.74);
      ctx.lineTo(px - (px - lx) * 0.32, py + snowDepth * 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Soft atmospheric mountain haze band behind mid-valley
    const farHaze = ctx.createLinearGradient(0, 185, 0, 250);
    farHaze.addColorStop(0, 'rgba(255,255,255,0)');
    farHaze.addColorStop(0.65, p.mistColor);
    farHaze.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.globalAlpha = p.mistOpacity * 0.78;
    ctx.fillStyle = farHaze;
    ctx.fillRect(0, 185, vw, 66);
    ctx.globalAlpha = 1;

    // 2. Vast Sweeping Valley Ridges (left & right canyon walls framing the river gorge)
    const valleyGrad = ctx.createLinearGradient(0, 212, 0, this.VH);
    valleyGrad.addColorStop(0, p.valleyFar);
    valleyGrad.addColorStop(0.5, p.valleyMid);
    valleyGrad.addColorStop(1, p.valleyDeep);
    ctx.fillStyle = valleyGrad;
    ctx.beginPath();
    ctx.moveTo(0, 216);
    ctx.bezierCurveTo(vw * 0.18, 226, vw * 0.34, 242, vw * 0.5, 244);
    ctx.bezierCurveTo(vw * 0.66, 246, vw * 0.82, 224, vw, 212);
    ctx.lineTo(vw, this.VH);
    ctx.lineTo(0, this.VH);
    ctx.closePath();
    ctx.fill();

    // Closer layered dark mountain shoulders framing left and right abyss
    const nearShoulderGrad = ctx.createLinearGradient(0, 232, 0, this.VH);
    nearShoulderGrad.addColorStop(0, p.valleyMid);
    nearShoulderGrad.addColorStop(1, p.valleyDeep);
    ctx.fillStyle = nearShoulderGrad;
    ctx.globalAlpha = 0.88;
    ctx.beginPath();
    ctx.moveTo(0, 236);
    ctx.bezierCurveTo(vw * 0.14, 248, vw * 0.25, 266, vw * 0.42, 274);
    ctx.lineTo(0, this.VH);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(vw, 232);
    ctx.bezierCurveTo(vw * 0.86, 246, vw * 0.74, 264, vw * 0.58, 274);
    ctx.lineTo(vw, this.VH);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;

    // 3. Winding Sunlit / Moonlit Valley Rivers snaking across the distant valley floor
    const drawWindingRiver = (
      pts: Array<[number, number]>,
      startW: number,
      endW: number,
      shimmerPhase: number
    ) => {
      const steps = 22;
      const evalPt = (u: number): [number, number] => {
        const idxF = u * (pts.length - 1);
        const idx = Math.min(pts.length - 2, Math.floor(idxF));
        const local = idxF - idx;
        return [
          lerp(pts[idx][0], pts[idx + 1][0], local),
          lerp(pts[idx][1], pts[idx + 1][1], local),
        ];
      };

      // Soft warm glow halo along river surface
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let s = 0; s < steps; s++) {
        const u0 = s / steps;
        const u1 = (s + 1) / steps;
        const [x0, y0] = evalPt(u0);
        const [x1, y1] = evalPt(u1);
        const w = lerp(startW, endW, u0);

        // Water glow
        ctx.strokeStyle = p.riverGlint;
        ctx.globalAlpha = this.atmosphere === 'night' ? 0.18 : 0.28;
        ctx.lineWidth = w * 2.1;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();

        // Main winding water body
        ctx.strokeStyle = p.riverBody;
        ctx.globalAlpha = 0.85;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();

        // Sunlit / Moonlit specular water shimmer ribbon
        const pulse = 0.55 + 0.45 * Math.sin(t * 1.4 + s * 0.9 + shimmerPhase);
        ctx.strokeStyle = p.riverGlint;
        ctx.globalAlpha = (this.atmosphere === 'sunset' ? 0.72 : 0.56) * pulse;
        ctx.lineWidth = Math.max(0.7, w * 0.42);
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
      ctx.restore();
    };

    // Left valley winding river curving gracefully toward the lower-left precipice
    drawWindingRiver(
      [
        [vw * 0.34, 240],
        [vw * 0.26, 248],
        [vw * 0.31, 258],
        [vw * 0.19, 268],
        [vw * 0.23, 282],
        [vw * 0.08, 298],
        [vw * 0.02, 316],
      ],
      1.3,
      6.2,
      0.2
    );

    // Right valley winding river catching bright golden-hour reflections
    drawWindingRiver(
      [
        [vw * 0.67, 238],
        [vw * 0.75, 247],
        [vw * 0.69, 257],
        [vw * 0.82, 268],
        [vw * 0.76, 281],
        [vw * 0.91, 297],
        [vw * 0.99, 314],
      ],
      1.2,
      5.8,
      2.1
    );

    // 4. Multi-Layered Slow-Drifting Sea of Clouds across the mid-valley chasm
    for (let layer = 0; layer <= 2; layer++) {
      const layerAlpha =
        p.seaCloudAlpha * (layer === 0 ? 0.48 : layer === 1 ? 0.66 : 0.78);
      for (const sc of this.seaClouds) {
        if (sc.layer !== layer) continue;
        const x = sc.u * vw;
        const bob = Math.sin(t * 0.32 + sc.u * 6 + layer) * 1.6;
        const y = sc.y + bob;

        // Soft shaded underside
        ctx.fillStyle = p.seaCloudShadow;
        ctx.globalAlpha = layerAlpha * 0.58;
        ctx.beginPath();
        for (const pf of sc.puffs) {
          ctx.moveTo(x + pf.dx + pf.rx, y + pf.dy + 3.5);
          ctx.ellipse(x + pf.dx, y + pf.dy + 3.5, pf.rx * 1.04, pf.ry * 0.92, 0, 0, Math.PI * 2);
        }
        ctx.fill();

        // Sunlit billowing cloud crest
        ctx.fillStyle = p.seaCloudTop;
        ctx.globalAlpha = layerAlpha;
        ctx.beginPath();
        for (const pf of sc.puffs) {
          ctx.moveTo(x + pf.dx + pf.rx, y + pf.dy);
          ctx.ellipse(x + pf.dx, y + pf.dy, pf.rx, pf.ry, 0, 0, Math.PI * 2);
        }
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // Gentle luminous sea-of-clouds horizon mist blending valley into foreground cliff
    if (p.mistOpacity > 0) {
      const drift = Math.sin(t * 0.18) * 12;
      const mist = ctx.createLinearGradient(0, 232, 0, 294);
      mist.addColorStop(0, 'rgba(255,255,255,0)');
      mist.addColorStop(0.55, p.mistColor);
      mist.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalAlpha = p.mistOpacity * 0.52;
      ctx.fillStyle = mist;
      ctx.fillRect(drift - 20, 232, vw + 40, 62);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  private drawVolumetricBeams(
    ctx: CanvasRenderingContext2D,
    p: ScenePalette,
    vw: number,
    cx: number,
    t: number,
    foreground: boolean
  ): void {
    if (this.atmosphere === 'night' && foreground) return;

    const pulse = 0.84 + 0.16 * Math.sin(t * 0.65);
    const stageBoost = this.stage >= 4 ? 1.18 : 1.0;
    const baseAlpha =
      p.beamAlpha * pulse * stageBoost * (foreground ? (this.overlayOnly ? 0.56 : 0.74) : 0.82);

    const beams = foreground
      ? [
          { topX: cx + 92, topW: 28, botX: cx - 64, botW: 66 },
          { topX: cx + 148, topW: 22, botX: cx + 16, botW: 52 },
          { topX: cx + 32, topW: 18, botX: cx - 126, botW: 44 },
          { topX: cx - 18, topW: 14, botX: cx - 178, botW: 36 },
        ]
      : [
          { topX: vw * 0.8, topW: 64, botX: cx - 82, botW: 142 },
          { topX: vw * 0.9, topW: 42, botX: cx + 44, botW: 96 },
        ];

    ctx.save();
    ctx.globalCompositeOperation = this.atmosphere === 'night' ? 'lighter' : 'screen';
    for (let i = 0; i < beams.length; i++) {
      const b = beams[i];
      const sway = Math.sin(t * 0.42 + i * 1.4) * 6.5;
      const grad = ctx.createLinearGradient(b.topX, 10, b.botX, this.GROUND_BASE_Y + 26);
      grad.addColorStop(0, p.beamColor);
      grad.addColorStop(0.58, p.beamColor);
      grad.addColorStop(1, 'rgba(255, 248, 220, 0)');

      ctx.globalAlpha = baseAlpha * (i === 0 ? 1 : i === 1 ? 0.82 : 0.62);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(b.topX - b.topW * 0.5 + sway, 0);
      ctx.lineTo(b.topX + b.topW * 0.5 + sway, 0);
      ctx.lineTo(b.botX + b.botW * 0.5, this.GROUND_BASE_Y + 28);
      ctx.lineTo(b.botX - b.botW * 0.5, this.GROUND_BASE_Y + 28);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Dramatic Wide Low-Angle Mountain Cliff Promontory:
   * Layered angular weathered granite cliff rock jutting over the valley abyss,
   * deep rock fissures, sunlit bevels, lush emerald-green moss blankets,
   * canopy dappled shadow, highland grass & cliff boulders.
   */
  private drawGroundAndBackEcology(
    ctx: CanvasRenderingContext2D,
    p: ScenePalette,
    vw: number,
    cx: number,
    treeScale: number,
    _t: number
  ): void {
    const baseY = this.GROUND_BASE_Y;
    const span = Math.max(210, vw * 0.46);

    // 1. Main Layered Rocky Cliff Crag jutting out over the chasm (steep drop on far left & right)
    ctx.save();
    const cliffBodyGrad = ctx.createLinearGradient(cx + 80, baseY - 12, cx - 60, this.VH + 10);
    cliffBodyGrad.addColorStop(0, p.cliffLight);
    cliffBodyGrad.addColorStop(0.38, p.cliffMid);
    cliffBodyGrad.addColorStop(1, p.cliffDark);

    const traceCliffPoly = () => {
      ctx.beginPath();
      ctx.moveTo(cx - span * 1.12, this.VH + 6);
      ctx.lineTo(cx - span * 0.94, baseY + 26);
      ctx.lineTo(cx - span * 0.74, baseY + 11);
      ctx.lineTo(cx - span * 0.52, baseY + 5);
      ctx.lineTo(cx - span * 0.28, baseY - 3);
      ctx.lineTo(cx, baseY - 5);
      ctx.lineTo(cx + span * 0.3, baseY - 2);
      ctx.lineTo(cx + span * 0.56, baseY + 6);
      ctx.lineTo(cx + span * 0.78, baseY + 14);
      ctx.lineTo(cx + span * 0.96, baseY + 28);
      ctx.lineTo(cx + span * 1.12, this.VH + 6);
      ctx.closePath();
    };

    traceCliffPoly();
    ctx.fillStyle = cliffBodyGrad;
    ctx.fill();

    // Sculpted angular cliff rock facets, sunlit strata & deep dark fissures clipped inside cliff
    ctx.save();
    traceCliffPoly();
    ctx.clip();

    // Left shadowed crag face
    ctx.fillStyle = p.cliffDark;
    ctx.globalAlpha = 0.62;
    ctx.beginPath();
    ctx.moveTo(cx - span * 1.05, this.VH + 4);
    ctx.lineTo(cx - span * 0.74, baseY + 11);
    ctx.lineTo(cx - span * 0.38, baseY + 18);
    ctx.lineTo(cx - span * 0.22, this.VH + 4);
    ctx.closePath();
    ctx.fill();

    // Central dark rock strata undercut
    ctx.fillStyle = p.cliffDark;
    ctx.globalAlpha = 0.45;
    ctx.beginPath();
    ctx.moveTo(cx - span * 0.44, this.VH + 4);
    ctx.lineTo(cx - span * 0.14, baseY + 24);
    ctx.lineTo(cx + span * 0.28, baseY + 20);
    ctx.lineTo(cx + span * 0.64, this.VH + 4);
    ctx.closePath();
    ctx.fill();

    // Sunlit right mineral rock bevel catching golden sunset / dawn light
    ctx.fillStyle = p.cliffRim;
    ctx.globalAlpha = this.atmosphere === 'night' ? 0.18 : 0.34;
    ctx.beginPath();
    ctx.moveTo(cx + span * 0.08, baseY - 3);
    ctx.lineTo(cx + span * 0.56, baseY + 6);
    ctx.lineTo(cx + span * 0.78, baseY + 14);
    ctx.lineTo(cx + span * 0.42, baseY + 24);
    ctx.lineTo(cx + span * 0.02, baseY + 14);
    ctx.closePath();
    ctx.fill();

    // Sharp weathered geological cracks across cliff face
    ctx.strokeStyle = p.cliffCrack;
    ctx.globalAlpha = 0.68;
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    const cracks: Array<Array<[number, number]>> = [
      [
        [cx - span * 0.54, baseY + 7],
        [cx - span * 0.46, baseY + 22],
        [cx - span * 0.52, baseY + 42],
      ],
      [
        [cx - span * 0.18, baseY + 14],
        [cx - span * 0.1, baseY + 29],
        [cx - span * 0.16, baseY + 48],
      ],
      [
        [cx + span * 0.26, baseY + 10],
        [cx + span * 0.34, baseY + 26],
        [cx + span * 0.28, baseY + 46],
      ],
      [
        [cx + span * 0.64, baseY + 13],
        [cx + span * 0.71, baseY + 30],
        [cx + span * 0.66, baseY + 48],
      ],
    ];
    for (const cr of cracks) {
      ctx.beginPath();
      ctx.moveTo(cr[0][0], cr[0][1]);
      for (let k = 1; k < cr.length; k++) ctx.lineTo(cr[k][0], cr[k][1]);
      ctx.stroke();
    }

    // Lush emerald-green moss blanket draping over the top ledge of the cliff
    const mossCapGrad = ctx.createLinearGradient(0, baseY - 8, 0, baseY + 22);
    mossCapGrad.addColorStop(0, p.mossLight);
    mossCapGrad.addColorStop(0.5, p.mossMid);
    mossCapGrad.addColorStop(1, p.mossDeep);
    ctx.globalAlpha = 0.94;
    ctx.fillStyle = mossCapGrad;
    ctx.beginPath();
    ctx.moveTo(cx - span * 0.72, baseY + 13);
    ctx.bezierCurveTo(cx - span * 0.42, baseY - 6, cx + span * 0.42, baseY - 6, cx + span * 0.74, baseY + 14);
    ctx.bezierCurveTo(cx + span * 0.54, baseY + 22, cx + span * 0.26, baseY + 17, cx, baseY + 22);
    ctx.bezierCurveTo(cx - span * 0.28, baseY + 17, cx - span * 0.56, baseY + 24, cx - span * 0.72, baseY + 13);
    ctx.closePath();
    ctx.fill();

    // Sunlit emerald crest sheen along the mossy cliff rim
    ctx.fillStyle = p.mossLight;
    ctx.globalAlpha = 0.46;
    ctx.beginPath();
    ctx.ellipse(cx + 18, baseY + 2, 138 * treeScale, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    ctx.restore();

    // 2. Living Dappled Canopy Shadow resting across the mossy cliff plateau
    const centerWind = this.getWindAtX(cx);
    const shadowShiftX = centerWind * 5.2 * treeScale;
    const shX = cx - 8 * treeScale + shadowShiftX;
    const shY = baseY + 7;
    const shRx = Math.min(span * 0.68, this.blueprint.shadowRx * treeScale);
    const shRy = this.blueprint.shadowRy * treeScale;

    const shadowGrad = ctx.createRadialGradient(shX, shY, 4, shX, shY, shRx);
    shadowGrad.addColorStop(0, p.shadowColor);
    shadowGrad.addColorStop(0.66, p.shadowColor);
    shadowGrad.addColorStop(1, 'rgba(0,0,0,0)');

    ctx.save();
    ctx.globalAlpha = p.shadowAlpha;
    ctx.translate(shX, shY);
    ctx.scale(1, shRy / Math.max(1, shRx));
    ctx.fillStyle = shadowGrad;
    ctx.beginPath();
    ctx.arc(0, 0, shRx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    if (this.stage >= 2 && this.atmosphere !== 'night') {
      ctx.save();
      ctx.fillStyle = p.dappleLight;
      ctx.globalAlpha = this.atmosphere === 'sunset' ? 0.28 : 0.24;
      const flecks = [
        [-0.42, -0.04, 10, 3.0],
        [-0.18, 0.2, 8.5, 2.6],
        [0.14, -0.06, 11, 3.2],
        [0.36, 0.16, 9, 2.7],
      ];
      for (let i = 0; i < flecks.length; i++) {
        const [fx, fy, frx, fry] = flecks[i];
        const dance = Math.sin(this.windPhase * 1.35 + i * 2.1) * (2.4 + this.smoothGust * 2.2);
        ctx.beginPath();
        ctx.ellipse(
          shX + fx * shRx + dance,
          shY + fy * shRy,
          frx * treeScale,
          fry * treeScale,
          0.08,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      ctx.restore();
    }

    // 3. Tier 0 Back Highland Grass
    this.drawGrassTier(ctx, p, vw, cx, 0);

    // 4. Sculpted Angular Weathered Cliff Boulders Draped in Emerald Moss
    this.drawMossyStones(ctx, p, vw, cx, treeScale);
  }

  private drawMossyStones(
    ctx: CanvasRenderingContext2D,
    p: ScenePalette,
    vw: number,
    cx: number,
    treeScale: number
  ): void {
    for (const st of this.stones) {
      const sx = cx + st.xOff * treeScale;
      const sy = this.getGroundY(sx, cx, vw) + st.yOff * 0.5;
      const rx = st.rx * treeScale;
      const ry = st.ry * treeScale;

      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(st.rot);

      // Deep anchored boulder contact shadow
      ctx.fillStyle = p.shadowColor;
      ctx.globalAlpha = p.shadowAlpha * 1.25;
      ctx.beginPath();
      ctx.ellipse(-rx * 0.06, ry * 0.65, rx * 1.08, ry * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Angular chiseled mountain boulder silhouette (rugged granite crag, not smooth pebble)
      const traceBoulder = () => {
        ctx.beginPath();
        if (st.shapeVariant === 0) {
          ctx.moveTo(-rx, ry * 0.36);
          ctx.lineTo(-rx * 0.78, -ry * 0.52);
          ctx.lineTo(-rx * 0.18, -ry * 1.02);
          ctx.lineTo(rx * 0.44, -ry * 0.84);
          ctx.lineTo(rx * 0.96, -ry * 0.14);
          ctx.lineTo(rx * 0.84, ry * 0.62);
          ctx.lineTo(-rx * 0.72, ry * 0.78);
        } else if (st.shapeVariant === 1) {
          ctx.moveTo(-rx * 0.94, ry * 0.4);
          ctx.lineTo(-rx * 0.66, -ry * 0.74);
          ctx.lineTo(rx * 0.12, -ry * 0.98);
          ctx.lineTo(rx * 0.82, -ry * 0.46);
          ctx.lineTo(rx * 0.98, ry * 0.38);
          ctx.lineTo(rx * 0.32, ry * 0.8);
          ctx.lineTo(-rx * 0.64, ry * 0.76);
        } else {
          ctx.moveTo(-rx * 0.96, ry * 0.28);
          ctx.lineTo(-rx * 0.54, -ry * 0.86);
          ctx.lineTo(rx * 0.26, -ry * 0.94);
          ctx.lineTo(rx * 0.88, -ry * 0.32);
          ctx.lineTo(rx * 0.94, ry * 0.52);
          ctx.lineTo(rx * 0.1, ry * 0.82);
          ctx.lineTo(-rx * 0.78, ry * 0.72);
        }
        ctx.closePath();
      };

      const stGrad = ctx.createLinearGradient(rx * 0.55, -ry, -rx * 0.55, ry);
      stGrad.addColorStop(0, p.cliffLight);
      stGrad.addColorStop(0.5, p.cliffMid);
      stGrad.addColorStop(1, p.cliffDark);
      traceBoulder();
      ctx.fillStyle = stGrad;
      ctx.fill();

      ctx.save();
      traceBoulder();
      ctx.clip();

      // Sunlit chiseled mineral top-right facet
      ctx.fillStyle = p.cliffRim;
      ctx.globalAlpha = this.atmosphere === 'night' ? 0.18 : 0.34;
      ctx.beginPath();
      ctx.moveTo(-rx * 0.12, -ry * 1.0);
      ctx.lineTo(rx * 0.95, -ry * 0.32);
      ctx.lineTo(rx * 0.48, ry * 0.1);
      ctx.lineTo(-rx * 0.22, -ry * 0.18);
      ctx.closePath();
      ctx.fill();

      // Weathered dark rock fracture line
      ctx.strokeStyle = p.cliffCrack;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 1.05;
      ctx.beginPath();
      ctx.moveTo(-rx * 0.52, -ry * 0.08);
      ctx.lineTo(-rx * 0.06, ry * 0.24);
      ctx.lineTo(rx * 0.48, ry * 0.02);
      ctx.stroke();

      // Thick emerald moss blanket clinging over upper boulder ledge
      if (st.hasMoss) {
        ctx.globalAlpha = 0.92;
        ctx.fillStyle = p.mossDeep;
        ctx.beginPath();
        ctx.ellipse(-rx * 0.08, -ry * 0.52, rx * 0.74, ry * 0.48, -0.08, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = p.mossMid;
        ctx.beginPath();
        ctx.ellipse(-rx * 0.04, -ry * 0.62, rx * 0.64, ry * 0.38, -0.06, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = p.mossLight;
        ctx.globalAlpha = 0.88;
        ctx.beginPath();
        ctx.ellipse(rx * 0.06, -ry * 0.7, rx * 0.44, ry * 0.25, 0.04, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.restore();
    }
  }

  /**
   * 3-Tier Tapered Curved Grass Tufts swaying smoothly with the horizontal wind wave!
   */
  private drawGrassTier(
    ctx: CanvasRenderingContext2D,
    p: ScenePalette,
    vw: number,
    cx: number,
    tier: 0 | 1 | 2
  ): void {
    const colors = [p.grassDark, p.grassMid, p.grassLight];
    ctx.save();

    for (let i = 0; i < this.grassClumps.length; i++) {
      const clump = this.grassClumps[i];
      if (clump.tier !== tier) continue;

      const baseX = cx + clump.u * (vw * 0.5);
      const baseY = this.getGroundY(baseX, cx, vw) + clump.yOffset;
      const localWind = this.getWindAtX(baseX);
      const localGust = this.getGustIntensityAtX(baseX);

      for (let b = 0; b < clump.blades.length; b++) {
        const bl = clump.blades[b];
        const bx = baseX + bl.dx;
        const by = baseY + (b % 2) * 0.8;

        // Smooth wave-synchronized bend using continuous windPhase!
        const microOsc = this.reducedMotion
          ? 0
          : Math.sin(this.windPhase * 2.05 + bl.phase) * (1.7 + localGust * 1.9);
        const bend = bl.lean * bl.height + (localWind * 5.8 + microOsc) * (bl.height / 14);
        const tipX = bx + bend;
        const tipY = by - bl.height;
        const ctrlX = bx + bend * 0.36;
        const ctrlY = by - bl.height * 0.56;
        const halfW = bl.baseWidth * 0.5;

        // Filled tapered pointed grass blade polygon
        ctx.fillStyle = colors[bl.shade];
        ctx.beginPath();
        ctx.moveTo(bx - halfW, by + 0.6);
        ctx.quadraticCurveTo(ctrlX - halfW * 0.38, ctrlY, tipX, tipY);
        ctx.quadraticCurveTo(ctrlX + halfW * 0.45, ctrlY + 0.4, bx + halfW, by + 0.6);
        ctx.closePath();
        ctx.fill();

        // Subtle sunlit tip highlight on upper grass blades
        if (bl.sunTip && tier >= 1 && bl.height >= 12) {
          ctx.strokeStyle = p.grassSunTip;
          ctx.globalAlpha = this.atmosphere === 'night' ? 0.25 : 0.48;
          ctx.lineWidth = 0.75;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(lerp(ctrlX, tipX, 0.32), lerp(ctrlY, tipY, 0.32));
          ctx.lineTo(tipX, tipY);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
    }
    ctx.restore();
  }

  private drawWildflowers(
    ctx: CanvasRenderingContext2D,
    p: ScenePalette,
    vw: number,
    cx: number,
    tier: 1 | 2
  ): void {
    ctx.save();
    for (let i = 0; i < this.wildflowers.length; i++) {
      const fl = this.wildflowers[i];
      if (fl.tier !== tier || this.stage < fl.minStage) continue;

      const bx = cx + fl.u * (vw * 0.5);
      const by = this.getGroundY(bx, cx, vw) + fl.yOffset;
      const localWind = this.getWindAtX(bx);
      const micro = this.reducedMotion ? 0 : Math.sin(this.windPhase * 2.1 + fl.phase) * 1.4;
      const bend = fl.lean * fl.stemH + (localWind * 4.4 + micro) * (fl.stemH / 12);
      const fx = bx + bend;
      const fy = by - fl.stemH;

      // Slender swaying flower stem
      ctx.strokeStyle = p.grassMid;
      ctx.lineWidth = 0.9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + bend * 0.38, by - fl.stemH * 0.55, fx, fy);
      ctx.stroke();

      // Delicate 5-petal wildflower bloom
      const petalColor = fl.variant === 'cream' ? p.wildflowerCream : p.wildflowerWhite;
      ctx.fillStyle = petalColor;
      const r = fl.radius;
      for (let k = 0; k < 5; k++) {
        const a = (k * Math.PI * 2) / 5 + fl.phase;
        ctx.beginPath();
        ctx.arc(fx + Math.cos(a) * r * 0.72, fy + Math.sin(a) * r * 0.56, r * 0.56, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = p.wildflowerCore;
      ctx.beginPath();
      ctx.arc(fx, fy, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawGroundLitter(
    ctx: CanvasRenderingContext2D,
    vw: number,
    cx: number,
    treeScale: number
  ): void {
    ctx.save();
    for (let i = 0; i < this.groundLitter.length; i++) {
      const item = this.groundLitter[i];
      if (this.stage < item.minStage) continue;
      const x = cx + item.xOff * treeScale;
      const y = this.getGroundY(x, cx, vw) + item.yOff * 0.65;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(item.rot);
      ctx.scale(item.scale * treeScale, item.scale * treeScale * 0.46);
      ctx.globalAlpha = 0.86;
      if (item.kind === 'petal') {
        const sp = this.atlas.petal;
        ctx.drawImage(sp, -sp.width * 0.5, -sp.height * 0.5);
      } else {
        const sp = this.atlas.fallingLeaves[item.colorIdx % this.atlas.fallingLeaves.length];
        ctx.drawImage(sp, -sp.width * 0.5, -sp.height * 0.5);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  /* -------------------------------------------------------------------------
     Stage 0: Hạt mầm tỉnh thức (Sculpted Seed, Veined Cotyledons & Dewdrop)
     ------------------------------------------------------------------------- */
  private drawStage0Sprout(
    ctx: CanvasRenderingContext2D,
    p: ScenePalette,
    cx: number,
    treeScale: number,
    t: number
  ): void {
    const baseY = this.GROUND_BASE_Y + 4;
    const wind = this.getWindAtX(cx);
    const sway = this.reducedMotion
      ? 0
      : wind * 0.14 + Math.sin(this.windPhase * 1.85) * 0.04;

    ctx.save();
    ctx.translate(cx, baseY);
    ctx.scale(treeScale, treeScale);

    // Rich moist soil cradle + tiny pebbles
    const soilGrad = ctx.createRadialGradient(0, -2, 4, 0, 2, 46);
    soilGrad.addColorStop(0, p.soilTop);
    soilGrad.addColorStop(1, p.soilDeep);
    ctx.fillStyle = soilGrad;
    ctx.beginPath();
    ctx.ellipse(0, 2, 44, 12.5, 0, 0, Math.PI * 2);
    ctx.fill();

    const pebbles = [
      [-26, 4, 3.6, 2.0],
      [-14, 7, 2.5, 1.5],
      [20, 5, 3.4, 1.9],
      [31, 2, 2.3, 1.4],
      [-5, 8, 2.2, 1.2],
      [11, 8, 2.0, 1.2],
    ];
    ctx.fillStyle = p.stoneLight;
    ctx.globalAlpha = 0.65;
    for (const [px, py, rx, ry] of pebbles) {
      ctx.beginPath();
      ctx.ellipse(px, py, rx, ry, 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Glossy oak acorn with cross-hatched cupule cap nestled in the mossy rock crevice
    const acornGrad = ctx.createLinearGradient(-15, -16, 15, 5);
    acornGrad.addColorStop(0, '#C48A5A');
    acornGrad.addColorStop(0.55, '#855332');
    acornGrad.addColorStop(1, '#4C2D1A');
    ctx.fillStyle = acornGrad;
    ctx.beginPath();
    ctx.moveTo(-17, 2);
    ctx.bezierCurveTo(-18, -12, -8, -19, 3, -17);
    ctx.bezierCurveTo(14, -15, 19, -5, 16, 3);
    ctx.bezierCurveTo(8, 7, -9, 7, -17, 2);
    ctx.closePath();
    ctx.fill();

    // Sculpted woody oak acorn cap (cupule) resting on left side of the cracked acorn
    ctx.fillStyle = '#573926';
    ctx.beginPath();
    ctx.ellipse(-11.5, -5.5, 8.2, 10.6, -0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(30, 18, 12, 0.55)';
    ctx.lineWidth = 0.85;
    for (let k = -6; k <= 6; k += 3.5) {
      ctx.beginPath();
      ctx.moveTo(-17, -5 + k);
      ctx.lineTo(-6, -9 + k);
      ctx.stroke();
    }

    // Inner cream split opening where the oak sprout breaks free
    ctx.fillStyle = '#F2E3C6';
    ctx.beginPath();
    ctx.moveTo(-3.5, -16.5);
    ctx.bezierCurveTo(0, -11, 1.5, -5, 0, 2);
    ctx.bezierCurveTo(4, -4, 5.5, -11, 3, -16.5);
    ctx.closePath();
    ctx.fill();

    // Soft glossy acorn shell specular highlight
    ctx.strokeStyle = 'rgba(255, 232, 206, 0.52)';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(6, -12);
    ctx.quadraticCurveTo(11, -7, 11.5, -1);
    ctx.stroke();

    // Tender curved sprout stem & 2 richly veined cotyledon leaves
    ctx.save();
    ctx.translate(0, -10);
    ctx.rotate(sway);

    ctx.strokeStyle = p.leafShades[2];
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-2, -18, -3, -34, 4, -48);
    ctx.stroke();

    ctx.strokeStyle = p.leafShades[4];
    ctx.lineWidth = 1.4;
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.moveTo(0.8, -2);
    ctx.bezierCurveTo(-0.8, -18, -1.6, -34, 4.4, -47);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Left Cotyledon Leaf
    ctx.save();
    ctx.translate(2, -42);
    ctx.rotate(-0.18 + sway * 0.45);
    const leftGrad = ctx.createLinearGradient(0, 0, -34, -22);
    leftGrad.addColorStop(0, p.leafShades[2]);
    leftGrad.addColorStop(0.55, p.leafShades[3]);
    leftGrad.addColorStop(1, p.leafShades[4]);
    ctx.fillStyle = leftGrad;
    ctx.beginPath();
    ctx.moveTo(0, 2);
    ctx.bezierCurveTo(-18, 2, -34, -10, -29, -22);
    ctx.bezierCurveTo(-16, -26, -3, -14, 1, -2);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = p.leafShades[0];
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = 1.05;
    ctx.beginPath();
    ctx.moveTo(-1, -1);
    ctx.quadraticCurveTo(-14, -9, -25, -18);
    ctx.moveTo(-10, -6);
    ctx.lineTo(-15, -14);
    ctx.moveTo(-15, -10);
    ctx.lineTo(-22, -11);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Glistening crystal translucent dewdrop
    const dewPulse = 0.75 + 0.25 * Math.sin(t * 2.8);
    ctx.save();
    ctx.translate(-23, -15);
    const dewGrad = ctx.createRadialGradient(-1.5, -1.5, 0.4, 0, 1.5, 5.2);
    dewGrad.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
    dewGrad.addColorStop(0.45, 'rgba(210, 245, 255, 0.72)');
    dewGrad.addColorStop(1, 'rgba(116, 196, 224, 0.35)');
    ctx.fillStyle = dewGrad;
    ctx.beginPath();
    ctx.moveTo(0, -4.6);
    ctx.bezierCurveTo(3.2, -0.8, 4.2, 2.2, 3.4, 4.4);
    ctx.bezierCurveTo(2.4, 6.4, -2.4, 6.4, -3.4, 4.4);
    ctx.bezierCurveTo(-4.2, 2.2, -3.2, -0.8, 0, -4.6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 0.7;
    ctx.stroke();

    ctx.fillStyle = `rgba(255, 255, 255, ${dewPulse.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(-1.1, 1.4, 1.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.restore();

    // Right Cotyledon Leaf
    ctx.save();
    ctx.translate(4, -46);
    ctx.rotate(0.14 - sway * 0.35);
    const rightGrad = ctx.createLinearGradient(0, 0, 32, -26);
    rightGrad.addColorStop(0, p.leafShades[3]);
    rightGrad.addColorStop(1, p.leafShades[4]);
    ctx.fillStyle = rightGrad;
    ctx.beginPath();
    ctx.moveTo(-1, 2);
    ctx.bezierCurveTo(16, -2, 31, -14, 27, -26);
    ctx.bezierCurveTo(14, -26, 2, -15, -1, -1);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = p.leafShades[1];
    ctx.globalAlpha = 0.42;
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(1, -1);
    ctx.quadraticCurveTo(13, -10, 23, -21);
    ctx.moveTo(9, -7);
    ctx.lineTo(13, -16);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.restore();

    ctx.restore();
    ctx.restore();
  }

  /* -------------------------------------------------------------------------
     Layer 2 Wood: Sculpted Ancient Buttress Roots + Tapered Bark Branches
     ------------------------------------------------------------------------- */
  private drawRoots(
    ctx: CanvasRenderingContext2D,
    p: ScenePalette,
    vw: number,
    cx: number,
    treeScale: number
  ): void {
    const baseY = this.GROUND_BASE_Y + 4;
    ctx.save();
    ctx.lineCap = 'round';

    const drawTaperedCubicRibbon = (
      x0: number,
      y0: number,
      c1x: number,
      c1y: number,
      c2x: number,
      c2y: number,
      ex: number,
      ey: number,
      wStart: number,
      wEnd: number,
      steps: number,
      isSub: boolean
    ): {
      upper: Array<[number, number]>;
      lower: Array<[number, number]>;
      center: Array<[number, number]>;
    } => {
      const upper: Array<[number, number]> = [];
      const lower: Array<[number, number]> = [];
      const center: Array<[number, number]> = [];

      for (let i = 0; i <= steps; i++) {
        const s = i / steps;
        const inv = 1 - s;
        const px =
          inv * inv * inv * x0 +
          3 * inv * inv * s * c1x +
          3 * inv * s * s * c2x +
          s * s * s * ex;
        // Gently conform outer root contour toward natural knoll curve
        const rawPy =
          inv * inv * inv * y0 +
          3 * inv * inv * s * c1y +
          3 * inv * s * s * c2y +
          s * s * s * ey;
        const knollDelta = this.getGroundY(px, cx, vw) - this.GROUND_BASE_Y;
        const py = rawPy + knollDelta * s * 0.42;

        // Exact cubic Bezier tangent for true perpendicular ribbon width
        const tx =
          3 * inv * inv * (c1x - x0) +
          6 * inv * s * (c2x - c1x) +
          3 * s * s * (ex - c2x);
        const ty =
          3 * inv * inv * (c1y - y0) +
          6 * inv * s * (c2y - c1y) +
          3 * s * s * (ey - c2y);
        const tLen = Math.hypot(tx, ty) || 1;
        let nx = -ty / tLen;
        let ny = tx / tLen;
        // Ensure "upper" edge always points upward in screen space (ny < 0)
        if (ny > 0) {
          nx = -nx;
          ny = -ny;
        }

        // Smooth organic flare at trunk collar + graceful taper to tip
        const collarFlare = !isSub ? Math.pow(1 - s, 3) * wStart * 0.22 : 0;
        const halfW = (lerp(wStart, wEnd, Math.pow(s, 0.78)) + collarFlare) * 0.5;
        center.push([px, py]);
        upper.push([px + nx * halfW, py + ny * halfW]);
        lower.push([px - nx * halfW, py - ny * halfW]);
      }

      // 1. Dark contact ground shadow hugging right under the root
      ctx.save();
      ctx.fillStyle = p.shadowColor;
      ctx.globalAlpha = isSub ? 0.32 : 0.48;
      ctx.beginPath();
      ctx.moveTo(center[0][0], center[0][1] + 1.5);
      for (let i = 1; i <= steps; i++) ctx.lineTo(center[i][0], center[i][1] + 1.5);
      for (let i = steps; i >= 0; i--) {
        ctx.lineTo(lower[i][0], lower[i][1] + (isSub ? 2.2 : 3.6) * treeScale);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 2. Sculpted 3D cylindrical root body polygon
      const mid = Math.floor(steps * 0.45);
      const rootGrad = ctx.createLinearGradient(
        upper[mid][0],
        upper[mid][1] - 2,
        lower[mid][0],
        lower[mid][1] + 2
      );
      rootGrad.addColorStop(0, p.barkLight);
      rootGrad.addColorStop(0.45, p.barkMid);
      rootGrad.addColorStop(1, p.barkShadow);

      ctx.fillStyle = rootGrad;
      ctx.beginPath();
      ctx.moveTo(upper[0][0], upper[0][1]);
      for (let i = 1; i <= steps; i++) ctx.lineTo(upper[i][0], upper[i][1]);
      for (let i = steps; i >= 0; i--) ctx.lineTo(lower[i][0], lower[i][1]);
      ctx.closePath();
      ctx.fill();

      // 3. Sunlit upper ridge highlight (3D volume cue)
      ctx.strokeStyle = p.barkRim;
      ctx.globalAlpha = isSub ? 0.24 : 0.4;
      ctx.lineWidth = Math.max(0.75, wStart * 0.14);
      ctx.beginPath();
      ctx.moveTo(
        lerp(upper[1][0], center[1][0], 0.22),
        lerp(upper[1][1], center[1][1], 0.22)
      );
      for (let i = 2; i < steps; i++) {
        ctx.lineTo(
          lerp(upper[i][0], center[i][0], 0.22),
          lerp(upper[i][1], center[i][1], 0.22)
        );
      }
      ctx.stroke();

      // 4. Longitudinal dark bark grain furrow along root spine
      if (!isSub && wStart >= 5.5) {
        ctx.strokeStyle = p.barkGrain;
        ctx.globalAlpha = 0.36;
        ctx.lineWidth = Math.max(0.7, wStart * 0.08);
        ctx.beginPath();
        for (let i = 1; i < steps; i++) {
          const gx = lerp(upper[i][0], lower[i][0], 0.62);
          const gy = lerp(upper[i][1], lower[i][1], 0.62);
          if (i === 1) ctx.moveTo(gx, gy);
          else ctx.lineTo(gx, gy);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      return { upper, lower, center };
    };

    for (const r of this.blueprint.roots) {
      const x0 = cx + r.x0Off * treeScale;
      const y0 = baseY + r.y0Off * treeScale;
      const c1x = cx + r.cp1x * treeScale;
      const c1y = baseY + r.cp1y * treeScale;
      const c2x = cx + r.cp2x * treeScale;
      const c2y = baseY + r.cp2y * treeScale;
      const ex = cx + r.endX * treeScale;
      const ey = baseY + r.endY * treeScale;

      // Draw branching secondary rootlets slightly behind/beside main root
      for (const sub of r.subRoots) {
        const bT = sub.branchT;
        const inv = 1 - bT;
        const bx =
          inv * inv * inv * x0 +
          3 * inv * inv * bT * c1x +
          3 * inv * bT * bT * c2x +
          bT * bT * bT * ex;
        const by =
          inv * inv * inv * y0 +
          3 * inv * inv * bT * c1y +
          3 * inv * bT * bT * c2y +
          bT * bT * bT * ey;
        const scx = cx + sub.cpX * treeScale;
        const scy = baseY + sub.cpY * treeScale;
        const sex = cx + sub.endX * treeScale;
        const sey = baseY + sub.endY * treeScale;
        drawTaperedCubicRibbon(
          bx,
          by,
          lerp(bx, scx, 0.55),
          lerp(by, scy, 0.55),
          scx,
          scy,
          sex,
          sey,
          sub.startW * treeScale,
          sub.endW * treeScale,
          8,
          true
        );
      }

      // Draw primary ancient buttress root
      const geom = drawTaperedCubicRibbon(
        x0,
        y0,
        c1x,
        c1y,
        c2x,
        c2y,
        ex,
        ey,
        r.startWidth * treeScale,
        r.endWidth * treeScale,
        14,
        false
      );

      // Clinging velvet multi-lobe moss cushions along the upper ridge of the root
      for (const mp of r.mossPatches) {
        const idx = clamp(Math.round(mp.t * 14), 1, 12);
        const pt = geom.upper[idx];
        const nextPt = geom.upper[idx + 1];
        const ang = Math.atan2(nextPt[1] - pt[1], nextPt[0] - pt[0]);

        ctx.save();
        ctx.translate(pt[0], pt[1] + 0.9 * treeScale);
        ctx.rotate(ang);
        ctx.fillStyle = p.mossMid;
        ctx.globalAlpha = 0.84;
        ctx.beginPath();
        ctx.ellipse(0, 0, mp.rx * treeScale, mp.ry * treeScale, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = p.mossLight;
        ctx.globalAlpha = 0.82;
        ctx.beginPath();
        ctx.ellipse(-mp.rx * 0.16 * treeScale, -mp.ry * 0.22 * treeScale, mp.rx * 0.62 * treeScale, mp.ry * 0.58 * treeScale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(mp.rx * 0.34 * treeScale, -mp.ry * 0.12 * treeScale, mp.rx * 0.34 * treeScale, mp.ry * 0.48 * treeScale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }

  private drawBranches(
    ctx: CanvasRenderingContext2D,
    p: ScenePalette,
    treeScale: number
  ): void {
    ctx.save();
    for (let i = 0; i < this.blueprint.branches.length; i++) {
      const b = this.blueprint.branches[i];
      const w0 = b.startWidth * treeScale;
      const w1 = b.endWidth * treeScale;

      if (w0 < 2.2) {
        ctx.strokeStyle = p.barkMid;
        ctx.lineWidth = Math.max(0.85, (w0 + w1) * 0.5);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(b.x0, b.y0);
        ctx.quadraticCurveTo(b.cx, b.cy, b.x1, b.y1);
        ctx.stroke();
        continue;
      }

      const steps = b.depth === 0 ? 12 : 7;
      const leftPts: Array<[number, number]> = [];
      const rightPts: Array<[number, number]> = [];

      for (let s = 0; s <= steps; s++) {
        const u = s / steps;
        const inv = 1 - u;
        const px = inv * inv * b.x0 + 2 * inv * u * b.cx + u * u * b.x1;
        const py = inv * inv * b.y0 + 2 * inv * u * b.cy + u * u * b.y1;

        const tx = 2 * inv * (b.cx - b.x0) + 2 * u * (b.x1 - b.cx);
        const ty = 2 * inv * (b.cy - b.y0) + 2 * u * (b.y1 - b.cy);
        const tLen = Math.hypot(tx, ty) || 1;
        const nx = -ty / tLen;
        const ny = tx / tLen;

        // Generous botanical root-collar flare at trunk base
        const baseFlare =
          b.depth === 0 && b.parentId === -1 ? Math.pow(1 - u, 2.8) * w0 * 0.34 : 0;
        const halfW = (lerp(w0, w1, u) + baseFlare) * 0.5;
        leftPts.push([px + nx * halfW, py + ny * halfW]);
        rightPts.push([px - nx * halfW, py - ny * halfW]);
      }

      const midIdx = Math.floor(steps / 2);
      const grad = ctx.createLinearGradient(
        leftPts[midIdx][0],
        leftPts[midIdx][1],
        rightPts[midIdx][0],
        rightPts[midIdx][1]
      );
      grad.addColorStop(0, p.barkShadow);
      grad.addColorStop(0.42, p.barkMid);
      grad.addColorStop(0.84, p.barkLight);
      grad.addColorStop(1, p.barkRim);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(leftPts[0][0], leftPts[0][1]);
      for (let s = 1; s <= steps; s++) ctx.lineTo(leftPts[s][0], leftPts[s][1]);
      for (let s = steps; s >= 0; s--) ctx.lineTo(rightPts[s][0], rightPts[s][1]);
      ctx.closePath();
      ctx.fill();

      // Detailed undulating longitudinal bark furrows + sunlit grain edge highlights
      if (w0 >= 6.8) {
        const furrows = w0 >= 30 ? 5 : w0 >= 18 ? 3 : 2;
        ctx.lineCap = 'round';
        for (let f = 0; f < furrows; f++) {
          const frac = (f + 0.85) / (furrows + 0.7);
          const twist = this.stage >= 4 ? (f % 2 === 0 ? 0.1 : -0.08) : 0.04;

          // Dark bark fissure
          ctx.strokeStyle = p.barkGrain;
          ctx.globalAlpha = this.stage === 5 ? 0.48 : 0.32;
          ctx.lineWidth = Math.max(0.8, w0 * 0.036);
          ctx.beginPath();
          for (let s = 0; s < steps; s++) {
            const u = s / steps;
            const wave = Math.sin(u * Math.PI * 1.4 + f * 1.3) * twist;
            const mix = clamp(frac + wave, 0.12, 0.88);
            const fx = lerp(leftPts[s][0], rightPts[s][0], mix);
            const fy = lerp(leftPts[s][1], rightPts[s][1], mix);
            if (s === 0) ctx.moveTo(fx, fy);
            else ctx.lineTo(fx, fy);
          }
          ctx.stroke();

          // Subtle sunlit bark ridge adjacent to furrow on right-lit side
          if (frac > 0.42 && w0 >= 14) {
            ctx.strokeStyle = p.barkRim;
            ctx.globalAlpha = 0.22;
            ctx.lineWidth = Math.max(0.65, w0 * 0.022);
            ctx.beginPath();
            for (let s = 1; s < steps; s++) {
              const u = s / steps;
              const wave = Math.sin(u * Math.PI * 1.4 + f * 1.3) * twist;
              const mix = clamp(frac + wave + 0.055, 0.16, 0.92);
              const fx = lerp(leftPts[s][0], rightPts[s][0], mix);
              const fy = lerp(leftPts[s][1], rightPts[s][1], mix);
              if (s === 1) ctx.moveTo(fx, fy);
              else ctx.lineTo(fx, fy);
            }
            ctx.stroke();
          }
        }
        ctx.globalAlpha = 1;

        // Lush emerald moss blankets clinging deeply into the fissured oak trunk (Stages 4-6)
        if (this.stage >= 3 && b.depth === 0) {
          const mossSpots =
            b.parentId === -1
              ? [
                  { idx: Math.floor(steps * 0.18), mix: 0.18, rx: 5.8, ry: 10.5 },
                  { idx: Math.floor(steps * 0.4), mix: 0.14, rx: 4.6, ry: 8.2 },
                  { idx: Math.floor(steps * 0.64), mix: 0.24, rx: 4.2, ry: 7.4 },
                  ...(this.stage === 5
                    ? [
                        { idx: Math.floor(steps * 0.28), mix: 0.78, rx: 3.8, ry: 7.0 },
                        { idx: Math.floor(steps * 0.52), mix: 0.68, rx: 3.4, ry: 6.2 },
                      ]
                    : []),
                ]
              : this.stage >= 4
                ? [{ idx: Math.floor(steps * 0.35), mix: 0.2, rx: 3.6, ry: 6.6 }]
                : [];
          for (const ms of mossSpots) {
            const mx = lerp(leftPts[ms.idx][0], rightPts[ms.idx][0], ms.mix);
            const my = lerp(leftPts[ms.idx][1], rightPts[ms.idx][1], ms.mix);
            ctx.fillStyle = p.mossDeep;
            ctx.globalAlpha = 0.82;
            ctx.beginPath();
            ctx.ellipse(mx, my, ms.rx * 1.12 * treeScale, ms.ry * 1.08 * treeScale, 0.12, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = p.mossMid;
            ctx.globalAlpha = 0.84;
            ctx.beginPath();
            ctx.ellipse(mx, my, ms.rx * treeScale, ms.ry * treeScale, 0.12, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = p.mossLight;
            ctx.globalAlpha = 0.78;
            ctx.beginPath();
            ctx.ellipse(
              mx + 1.3 * treeScale,
              my - 1.5 * treeScale,
              ms.rx * 0.58 * treeScale,
              ms.ry * 0.56 * treeScale,
              0.12,
              0,
              Math.PI * 2
            );
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }

        // Sculpted ancient trunk hollow with sunlit outer lip on Stage 6
        if (this.stage === 5 && b.depth === 0 && b.parentId === -1) {
          const m = Math.floor(steps * 0.6);
          const hx = lerp(leftPts[m][0], rightPts[m][0], 0.5);
          const hy = lerp(leftPts[m][1], rightPts[m][1], 0.5);

          ctx.strokeStyle = p.barkRim;
          ctx.globalAlpha = 0.35;
          ctx.lineWidth = 1.4 * treeScale;
          ctx.beginPath();
          ctx.ellipse(hx + 0.8 * treeScale, hy, 4.8 * treeScale, 7.8 * treeScale, -0.08, -1.2, 1.3);
          ctx.stroke();

          ctx.fillStyle = p.barkGrain;
          ctx.globalAlpha = 0.68;
          ctx.beginPath();
          ctx.ellipse(hx, hy, 4.1 * treeScale, 7.2 * treeScale, -0.08, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      }
    }
    ctx.restore();
  }

  private drawHangingVines(
    ctx: CanvasRenderingContext2D,
    p: ScenePalette,
    treeScale: number
  ): void {
    ctx.save();
    ctx.lineCap = 'round';

    for (const v of this.blueprint.vines) {
      const br = this.blueprint.branches[v.branchId];
      if (!br) continue;
      const anchor = this.getBranchPoint(br, v.t);
      let x = anchor.x + v.offsetX * treeScale;
      let y = anchor.y + v.offsetY * treeScale;
      const segLen = (v.length * treeScale) / v.segments;
      const localWind = this.getWindAtX(x);
      const localGust = this.getGustIntensityAtX(x);

      const pts: Array<[number, number]> = [[x, y]];
      for (let s = 1; s <= v.segments; s++) {
        const frac = s / v.segments;
        // Silky wave-lagged pendulum motion using continuous windPhase!
        const swayAngle = this.reducedMotion
          ? 0.04 * frac
          : (localWind * 0.3 +
              Math.sin(this.windPhase * 1.55 + v.phase - frac * 1.45) *
                (0.085 + localGust * 0.14)) *
            (0.32 + frac * 1.02);
        x += Math.sin(swayAngle) * segLen;
        y += Math.cos(swayAngle) * segLen;
        pts.push([x, y]);
      }

      // Soft mossy tendril spine
      ctx.strokeStyle = p.vineColor;
      ctx.globalAlpha = 0.84;
      ctx.lineWidth = Math.max(1.0, 1.65 * treeScale);
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let s = 1; s < pts.length - 1; s++) {
        const mx = (pts[s][0] + pts[s + 1][0]) * 0.5;
        const my = (pts[s][1] + pts[s + 1][1]) * 0.5;
        ctx.quadraticCurveTo(pts[s][0], pts[s][1], mx, my);
      }
      ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
      ctx.stroke();

      // Delicate layered moss leaflets clinging down the strand
      for (let l = 1; l <= v.leafCount; l++) {
        const idx = clamp(
          Math.round((l / (v.leafCount + 0.4)) * v.segments),
          1,
          pts.length - 1
        );
        const [lx, ly] = pts[idx];
        const side = l % 2 === 0 ? 1 : -1;
        ctx.fillStyle = l % 3 === 0 ? p.vineLeafBright : p.vineLeaf;
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.ellipse(
          lx + side * 2.0 * treeScale,
          ly,
          2.5 * treeScale,
          1.25 * treeScale,
          side * 0.58,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
    }
    ctx.restore();
  }

  /* -------------------------------------------------------------------------
     Layer 1 & 3: Individual Crisp Botanical Leaves (Cached Sprites)
     ------------------------------------------------------------------------- */
  private drawLeafLayer(
    ctx: CanvasRenderingContext2D,
    leaves: LeafInstance[],
    treeScale: number,
    alpha: number
  ): void {
    const spriteSize = 48;
    const half = spriteSize * 0.5;
    const wp = this.windPhase;

    ctx.save();
    ctx.globalAlpha = alpha;

    for (let i = 0; i < leaves.length; i++) {
      const lf = leaves[i];
      const br = this.blueprint.branches[lf.branchId];
      if (!br) continue;

      const anchor = this.getBranchPoint(br, lf.t);
      const branchDelta = br.liveAngle - br.baseAngle;
      const cosD = Math.cos(branchDelta);
      const sinD = Math.sin(branchDelta);
      const ox = lf.offsetX * treeScale;
      const oy = lf.offsetY * treeScale;

      const x = anchor.x + ox * cosD - oy * sinD;
      const y = anchor.y + ox * sinD + oy * cosD;

      const localWind = this.getWindAtX(x);
      const localGust = this.getGustIntensityAtX(x);

      // Strictly continuous windPhase * constant flutterSpeed (ZERO phase jump or jitter!)
      const flutter = this.reducedMotion
        ? 0
        : Math.sin(wp * lf.flutterSpeed + lf.flutterPhase) *
            lf.flutterAmp *
            (1 + localGust * 0.95) +
          Math.sin(wp * (lf.flutterSpeed * 0.54) + lf.flutterPhase * 1.7) *
            lf.flutterAmp *
            0.42 *
            localGust +
          localWind * 0.14;

      const rot = lf.baseRot + branchDelta + flutter;
      const sx = lf.scaleX * treeScale;
      const sy = lf.scaleY * treeScale;

      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.scale(sx, sy);
      ctx.drawImage(this.atlas.leaves[lf.shadeIdx], -half, -half);
      ctx.restore();
    }
    ctx.restore();
  }

  private drawBuds(ctx: CanvasRenderingContext2D, treeScale: number): void {
    const sprite = this.atlas.bud;
    const half = sprite.width * 0.5;
    for (const bd of this.blueprint.buds) {
      const br = this.blueprint.branches[bd.branchId];
      if (!br) continue;
      const pt = this.getBranchPoint(br, bd.t);
      const d = br.liveAngle - br.baseAngle;
      const x = pt.x + bd.offsetX * treeScale;
      const y = pt.y + bd.offsetY * treeScale;
      const sway = this.reducedMotion ? 0 : Math.sin(this.windPhase * 1.8 + bd.rot) * 0.06;
      const sc = bd.scale * treeScale;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(bd.rot + d + sway);
      ctx.scale(sc, sc);
      ctx.drawImage(sprite, -half, -half);
      ctx.restore();
    }
  }

  private drawBlossoms(ctx: CanvasRenderingContext2D, treeScale: number): void {
    for (const bl of this.blueprint.blossoms) {
      const br = this.blueprint.branches[bl.branchId];
      if (!br) continue;
      const pt = this.getBranchPoint(br, bl.t);
      const d = br.liveAngle - br.baseAngle;
      const x = pt.x + bl.offsetX * treeScale;
      const y = pt.y + bl.offsetY * treeScale;
      const localGust = this.getGustIntensityAtX(x);
      const sway = this.reducedMotion
        ? 0
        : Math.sin(this.windPhase * 1.65 + bl.phase) * (0.07 + localGust * 0.08);
      const sc = bl.scale * treeScale;
      const sprite = this.atlas.blossoms[bl.variant];
      const half = sprite.width * 0.5;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(bl.rot + d + sway);
      ctx.scale(sc, sc);
      ctx.drawImage(sprite, -half, -half);
      ctx.restore();
    }
  }

  /* -------------------------------------------------------------------------
     Stage 6: Luminous Teardrop/Lantern Golden Fruits of Knowledge
     ------------------------------------------------------------------------- */
  private drawGoldenFruits(
    ctx: CanvasRenderingContext2D,
    p: ScenePalette,
    treeScale: number,
    t: number
  ): void {
    const glowSprite = this.atlas.glowGold;
    const glowHalf = glowSprite.width * 0.5;

    for (const fr of this.blueprint.fruits) {
      const br = this.blueprint.branches[fr.branchId];
      if (!br) continue;
      const pt = this.getBranchPoint(br, fr.t);
      const anchorX = pt.x + fr.offsetX * treeScale;
      const anchorY = pt.y + fr.offsetY * treeScale;

      const localWind = this.getWindAtX(anchorX);
      const localGust = this.getGustIntensityAtX(anchorX);
      const pendulum = this.reducedMotion
        ? 0
        : localWind * 0.16 +
          Math.sin(this.windPhase * 1.65 + fr.glowPhase) * (0.055 + localGust * 0.09);
      const pulse = 0.78 + 0.22 * Math.sin(t * 2.1 + fr.glowPhase);
      const sc = fr.scale * treeScale;
      const stemLen = fr.stemLen * sc;

      const fx = anchorX + Math.sin(pendulum) * stemLen;
      const fy = anchorY + Math.cos(pendulum) * stemLen;

      // 1. Warm lantern radial halo
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.globalAlpha = (this.atmosphere === 'night' ? 0.74 : 0.46) * pulse;
      const haloScale = (0.48 + 0.12 * pulse) * sc;
      ctx.translate(fx, fy + 4.5 * sc);
      ctx.scale(haloScale, haloScale);
      ctx.drawImage(glowSprite, -glowHalf, -glowHalf);
      ctx.restore();

      // 2. Curved pedicel stem + calyx
      ctx.save();
      ctx.strokeStyle = p.barkLight;
      ctx.lineWidth = Math.max(0.9, 1.15 * sc);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(anchorX, anchorY);
      ctx.quadraticCurveTo(
        anchorX + Math.sin(pendulum) * stemLen * 0.3,
        anchorY + stemLen * 0.5,
        fx,
        fy
      );
      ctx.stroke();

      // 3. Sculpted lantern / teardrop golden fruit body
      ctx.translate(fx, fy);
      ctx.rotate(-pendulum * 0.85);

      const bodyGrad = ctx.createRadialGradient(
        -1.8 * sc,
        3.2 * sc,
        0.8 * sc,
        0,
        5.2 * sc,
        7.6 * sc
      );
      bodyGrad.addColorStop(0, p.fruitBodyTop);
      bodyGrad.addColorStop(0.5, p.fruitBodyMid);
      bodyGrad.addColorStop(1, p.fruitBodyBot);

      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(0, -0.5 * sc);
      ctx.bezierCurveTo(4.2 * sc, 1.6 * sc, 5.6 * sc, 6.2 * sc, 3.4 * sc, 9.2 * sc);
      ctx.bezierCurveTo(1.6 * sc, 11.2 * sc, -1.6 * sc, 11.2 * sc, -3.4 * sc, 9.2 * sc);
      ctx.bezierCurveTo(-5.6 * sc, 6.2 * sc, -4.2 * sc, 1.6 * sc, 0, -0.5 * sc);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = p.fruitHighlight;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.ellipse(-1.6 * sc, 4.2 * sc, 1.3 * sc, 2.5 * sc, -0.22, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 1;
      ctx.fillStyle = p.leafShades[1];
      ctx.beginPath();
      ctx.ellipse(0, 0.2 * sc, 2.2 * sc, 1.0 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  /* -------------------------------------------------------------------------
     Graceful Daytime / Dawn / Sunset Butterflies (Stages 4-6)
     ------------------------------------------------------------------------- */
  private drawButterflies(
    ctx: CanvasRenderingContext2D,
    p: ScenePalette,
    cx: number,
    treeScale: number,
    t: number
  ): void {
    ctx.save();
    for (const bf of this.butterflies) {
      if (this.stage < bf.minStage) continue;

      const angle = t * bf.speed + bf.phase;
      // Smooth lemniscate / figure-8 graceful hovering flight near blossoms
      const x =
        cx +
        bf.anchorXOff * treeScale +
        Math.cos(angle) * bf.orbitRx * treeScale +
        bf.windDriftX;
      const y =
        bf.anchorY +
        Math.sin(angle * 2) * bf.orbitRy * 0.55 +
        Math.sin(t * 2.2 + bf.phase) * 3.5 +
        bf.windDriftY;

      // Heading tangent so butterfly faces along its flight curve
      const dx = -Math.sin(angle) * bf.orbitRx;
      const dy = Math.cos(angle * 2) * bf.orbitRy;
      const tilt = clamp(dy / (Math.abs(dx) + 28), -0.45, 0.45) + (dx >= 0 ? 0.14 : -0.14);
      const facing = dx >= 0 ? 1 : -1;

      const wingOpen = this.reducedMotion
        ? 0.72
        : 0.22 + 0.78 * Math.abs(Math.sin(t * bf.wingSpeed + bf.phase));
      const sc = bf.scale * treeScale;

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(facing * sc, sc);
      ctx.rotate(tilt);

      // Far wing (slightly recessed for depth)
      ctx.save();
      ctx.scale(1, wingOpen * 0.85);
      ctx.fillStyle = p.butterflyAccent;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-5.5, -7.2, -9.2, -3.5, -3.5, 0.5);
      ctx.bezierCurveTo(-7.2, 2.5, -4.5, 6.2, 0, 1.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Near forewing & hindwing
      ctx.save();
      ctx.scale(1, wingOpen);
      ctx.fillStyle = p.butterflyPrimary;
      ctx.globalAlpha = 0.94;
      ctx.beginPath();
      ctx.moveTo(0.4, 0);
      ctx.bezierCurveTo(-3.2, -9.2, 5.2, -10.5, 7.2, -3.8);
      ctx.bezierCurveTo(8.2, -0.5, 3.6, 1.2, 0.4, 0.4);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = p.butterflyAccent;
      ctx.globalAlpha = 0.82;
      ctx.beginPath();
      ctx.moveTo(0.2, 0.4);
      ctx.bezierCurveTo(3.8, 0.8, 5.4, 5.2, 1.6, 5.8);
      ctx.bezierCurveTo(-1.8, 6.2, -2.6, 2.2, 0.2, 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Delicate dark thorax body
      ctx.fillStyle = p.barkShadow;
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.ellipse(0, 0.2, 2.6, 0.75, 0.12, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
    ctx.restore();
  }

  private drawAmbientMotes(
    ctx: CanvasRenderingContext2D,
    _p: ScenePalette,
    cx: number,
    t: number
  ): void {
    const isNight = this.atmosphere === 'night';
    if (this.stage < 2) return;

    const activeCount =
      this.stage >= 5
        ? this.motes.length
        : this.stage === 4
          ? Math.floor(this.motes.length * 0.74)
          : Math.floor(this.motes.length * 0.45);

    const sprite = this.atlas.glowMote;
    const half = sprite.width * 0.5;

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < activeCount; i++) {
      const m = this.motes[i];
      const x = cx + m.xOff + Math.sin(t * m.speedX + m.phase) * m.driftAmpX;
      const y = m.y + Math.cos(t * m.speedY + m.phase * 1.3) * m.driftAmpY;
      const blink = 0.24 + 0.76 * (0.5 + 0.5 * Math.sin(t * m.blinkSpeed + m.phase));

      const sc = (isNight ? 0.17 : 0.1) * (m.r / 2.2);
      ctx.globalAlpha = (isNight ? 0.9 : 0.42) * blink;
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sc, sc);
      ctx.drawImage(sprite, -half, -half);
      ctx.restore();

      if (isNight) {
        ctx.globalAlpha = 0.94 * blink;
        ctx.fillStyle = '#FFFCE0';
        ctx.beginPath();
        ctx.arc(x, y, m.r * 0.48, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private drawWindRibbons(ctx: CanvasRenderingContext2D, p: ScenePalette): void {
    ctx.save();
    ctx.strokeStyle = p.windRibbonColor;
    ctx.lineCap = 'round';

    for (const r of this.windRibbons) {
      const prog = r.life / r.maxLife;
      const alpha = Math.sin(prog * Math.PI);
      ctx.globalAlpha = clamp(alpha * 0.72, 0, 1);
      ctx.lineWidth = r.width;

      ctx.beginPath();
      const segs = 18;
      for (let i = 0; i <= segs; i++) {
        const u = i / segs;
        const px = r.x - u * r.len * Math.sign(r.speed);
        const py =
          r.y + Math.sin(px * r.freq + r.life * 3.8) * r.amp * Math.sin(u * Math.PI);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  /* -------------------------------------------------------------------------
     3D Tumbling Falling Leaves & Petals
     ------------------------------------------------------------------------- */
  private drawFallingParticles(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    for (const p of this.falling) {
      if (p.alpha <= 0.01) continue;
      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);

      const flipCos = p.state === 'landed' ? 0.5 : Math.cos(p.flipPhase);
      const scaleY3D =
        Math.abs(flipCos) < 0.15 ? (flipCos >= 0 ? 0.15 : -0.15) : flipCos;

      ctx.scale(p.scale, p.scale * scaleY3D);

      if (p.kind === 'petal') {
        const sp = this.atlas.petal;
        ctx.drawImage(sp, -sp.width * 0.5, -sp.height * 0.5);
      } else {
        const sp = this.atlas.fallingLeaves[p.colorIdx % this.atlas.fallingLeaves.length];
        ctx.drawImage(sp, -sp.width * 0.5, -sp.height * 0.5);
      }
      ctx.restore();
    }
    ctx.restore();
  }
}
