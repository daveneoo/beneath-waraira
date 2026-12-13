/**
 * Paleta Oficial de Color — Ceniza en el Valle
 * Fiel a docs/03-art-direction-and-palette.md (Sección 2).
 * 7 familias desaturadas y húmedas; fuego/lámpara es la única fuente cálida brillante.
 * Cero colores neón, cero blanco puro #FFFFFF, cero negro absoluto #000000 en superficies iluminadas.
 */

export const PALETTE = {
  // A. Concreto Húmedo y Sombras Abisales
  ABYSS_VOID: '#080A0D',
  TUNNEL_SHADOW: '#11161B',
  WET_CONCRETE_DARK: '#1D242B',
  BRUTAL_SLATE: '#2E373F',
  CONCRETE_MID: '#465159',
  CONCRETE_EDGE: '#6A757C',
  PALE_PLASTER: '#8C979B',

  // B. Agua Fluvial / Corte Transversal
  WATER_ABYSS: '#0C1718',
  WATER_DEPTH: '#162728',
  WATER_MURK: '#243B3A',
  WATER_REFLECT: '#395450',
  WATER_SURFACE: '#5D7A74',
  WATER_FOAM: '#8DA6A0',

  // C. Vegetación / Musgo Apagado
  MOSS_SHADOW: '#17211B',
  LICHEN_DARK: '#26362A',
  TROPIC_DAMP: '#3C4F3D',
  MOSS_HIGHLIGHT: '#586E56',

  // D. Ladrillo y Óxido
  RUST_DEEP: '#2B1815',
  BRICK_SHADOW: '#47241D',
  OXIDE_MID: '#6B3626',
  TERRACOTTA_DULL: '#8C4E38',
  WOOD_DRY: '#6E5846',

  // E. Acentos de Fuego / Brasa / Lámpara (Única fuente cálida brillante)
  EMBER_GLOW: '#7A3214',
  FIRE_DEEP: '#BD4F1C',
  LAMP_AMBER: '#E88B2E',
  FIRE_GOLD: '#F7C65E',
  SPARK_CORE: '#FFF2C2',

  // F. Sangre Seca / UI
  BLOOD_CLOT: '#3D1215',
  BLOOD_DRY: '#7D2124',
  BLOOD_FRESH: '#A63336',
  STAMINA_ASH: '#5F706A',
  STAMINA_DRAIN: '#8C7250',
  UI_FRAME: '#3A434B',

  // G. Ceniza / Niebla
  MIST_DEEP: '#1E2933',
  CALIMA_MID: '#32414D',
  FOG_VEIL: '#4E606B',
  ASH_MOTE: '#7B898E',
  BONE_PALE: '#C4CECA'
} as const;

export type PaletteKey = keyof typeof PALETTE;

export function hexToInt(hex: string): number {
  return Number.parseInt(hex.replace('#', ''), 16);
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  const clamped = Math.max(0, Math.min(1, alpha));
  return `rgba(${r}, ${g}, ${b}, ${clamped.toFixed(3)})`;
}

export const PALETTE_INT: Readonly<Record<PaletteKey, number>> = {
  ABYSS_VOID: hexToInt(PALETTE.ABYSS_VOID),
  TUNNEL_SHADOW: hexToInt(PALETTE.TUNNEL_SHADOW),
  WET_CONCRETE_DARK: hexToInt(PALETTE.WET_CONCRETE_DARK),
  BRUTAL_SLATE: hexToInt(PALETTE.BRUTAL_SLATE),
  CONCRETE_MID: hexToInt(PALETTE.CONCRETE_MID),
  CONCRETE_EDGE: hexToInt(PALETTE.CONCRETE_EDGE),
  PALE_PLASTER: hexToInt(PALETTE.PALE_PLASTER),

  WATER_ABYSS: hexToInt(PALETTE.WATER_ABYSS),
  WATER_DEPTH: hexToInt(PALETTE.WATER_DEPTH),
  WATER_MURK: hexToInt(PALETTE.WATER_MURK),
  WATER_REFLECT: hexToInt(PALETTE.WATER_REFLECT),
  WATER_SURFACE: hexToInt(PALETTE.WATER_SURFACE),
  WATER_FOAM: hexToInt(PALETTE.WATER_FOAM),

  MOSS_SHADOW: hexToInt(PALETTE.MOSS_SHADOW),
  LICHEN_DARK: hexToInt(PALETTE.LICHEN_DARK),
  TROPIC_DAMP: hexToInt(PALETTE.TROPIC_DAMP),
  MOSS_HIGHLIGHT: hexToInt(PALETTE.MOSS_HIGHLIGHT),

  RUST_DEEP: hexToInt(PALETTE.RUST_DEEP),
  BRICK_SHADOW: hexToInt(PALETTE.BRICK_SHADOW),
  OXIDE_MID: hexToInt(PALETTE.OXIDE_MID),
  TERRACOTTA_DULL: hexToInt(PALETTE.TERRACOTTA_DULL),
  WOOD_DRY: hexToInt(PALETTE.WOOD_DRY),

  EMBER_GLOW: hexToInt(PALETTE.EMBER_GLOW),
  FIRE_DEEP: hexToInt(PALETTE.FIRE_DEEP),
  LAMP_AMBER: hexToInt(PALETTE.LAMP_AMBER),
  FIRE_GOLD: hexToInt(PALETTE.FIRE_GOLD),
  SPARK_CORE: hexToInt(PALETTE.SPARK_CORE),

  BLOOD_CLOT: hexToInt(PALETTE.BLOOD_CLOT),
  BLOOD_DRY: hexToInt(PALETTE.BLOOD_DRY),
  BLOOD_FRESH: hexToInt(PALETTE.BLOOD_FRESH),
  STAMINA_ASH: hexToInt(PALETTE.STAMINA_ASH),
  STAMINA_DRAIN: hexToInt(PALETTE.STAMINA_DRAIN),
  UI_FRAME: hexToInt(PALETTE.UI_FRAME),

  MIST_DEEP: hexToInt(PALETTE.MIST_DEEP),
  CALIMA_MID: hexToInt(PALETTE.CALIMA_MID),
  FOG_VEIL: hexToInt(PALETTE.FOG_VEIL),
  ASH_MOTE: hexToInt(PALETTE.ASH_MOTE),
  BONE_PALE: hexToInt(PALETTE.BONE_PALE)
};

/**
 * Constantes de profundidad (Z-order) compartidas por todo el pipeline visual.
 * Garantiza que la fauna fluvial sumergida sea visible bajo el velo del agua
 * y que la iluminación 2D cubra el mundo pero no tape el HUD.
 */
export const RENDER_DEPTHS = {
  PARALLAX_SKY: 0,
  PARALLAX_DISTANT: 2,
  PARALLAX_MID: 4,
  PARALLAX_MIST: 6,
  ROOM_BACKDROP: 10,
  PROPS_BACK: 14,
  WATER_BED: 18,
  TILES_SOLID: 20,
  PLATFORMS_LADDERS: 22,
  WATER_FAUNA: 24,
  WATER_VEIL_REFLECTIONS: 26,
  WATER_SURFACE: 28,
  WORLD_INTERACTABLES: 30,
  ENEMIES: 35,
  PLAYER: 40,
  COMBAT_VFX: 45,
  FOREGROUND_SILHOUETTES: 55,
  ASH_PARTICLES_BACK: 16,
  ASH_PARTICLES_FRONT: 60,
  LIGHTING_DARKNESS: 75,
  LIGHTING_WARM_GLOW: 78,
  LIGHTING_REVEAL_HINT: 80,
  HUD_BASE: 100,
  HUD_BANNERS: 110
} as const;
