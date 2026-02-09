/**
 * Design Tokens - Primitive values (equivalent to branded types)
 * Prevents invalid values at the type level
 */

// =============================================================================
// Utility Functions
// =============================================================================

const BASE_FONT_SIZE = 16;

/**
 * px to rem conversion (smart constructor)
 * @example px(14) => '0.875rem'
 */
export const px = (value: number): string => `${value / BASE_FONT_SIZE}rem`;

/**
 * px to em conversion (relative to parent element)
 * @example em(14) => '0.875em'
 */
export const em = (value: number): string => `${value / BASE_FONT_SIZE}em`;

// Colors
export const colors = {
  // Base
  bgPrimary: '#0a0a0f',
  bgSecondary: '#12121a',
  bgTertiary: '#1a1a25',

  // Neon
  neonCyan: '#00fff9',
  neonMagenta: '#ff00ff',
  neonYellow: '#ffff00',
  neonPink: '#ff2a6d',
  neonGreen: '#05ffa1',

  // Text
  textPrimary: '#e0e0e0',
  textSecondary: '#808080',
  textMuted: '#4a4a4a',
} as const;

// Spacing scale
export const space = {
  xs: '0.25rem',
  sm: '0.5rem',
  md: '1rem',
  lg: '1.5rem',
  xl: '2rem',
  '2xl': '3rem',
  '3xl': '4rem',
} as const;

// Typography (using Fontsource variable fonts for performance)
// Japanese: Zen Kaku Gothic Antique (retro-futuristic gothic)
export const fonts = {
  mono: "'JetBrains Mono Variable', 'JetBrains Mono', 'Fira Code', 'Consolas', monospace",
  display: "'Orbitron', 'Zen Kaku Gothic Antique', 'Inter Variable', 'Inter', sans-serif",
  body: "'Inter Variable', 'Inter', 'Zen Kaku Gothic Antique', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
} as const;

export const fontSizes = {
  xs: px(12),      // 0.75rem
  sm: px(14),      // 0.875rem
  base: px(16),    // 1rem
  lg: px(18),      // 1.125rem
  xl: px(20),      // 1.25rem
  '2xl': px(24),   // 1.5rem
  '3xl': px(32),   // 2rem
  '4xl': px(40),   // 2.5rem
  '5xl': px(48),   // 3rem
} as const;

// Transitions
export const transitions = {
  fast: '150ms ease',
  normal: '300ms ease',
  slow: '500ms ease',
} as const;

// Glow effects (as box-shadow values)
export const glows = {
  cyan: `0 0 10px ${colors.neonCyan}, 0 0 20px ${colors.neonCyan}, 0 0 40px ${colors.neonCyan}`,
  magenta: `0 0 10px ${colors.neonMagenta}, 0 0 20px ${colors.neonMagenta}`,
  pink: `0 0 10px ${colors.neonPink}, 0 0 20px ${colors.neonPink}`,
  green: `0 0 10px ${colors.neonGreen}, 0 0 20px ${colors.neonGreen}`,
} as const;

// Layout
export const layout = {
  containerMax: '1200px',
  containerNarrow: '800px',
  headerHeight: '64px',
} as const;

// Z-index layers
export const zIndex = {
  base: 0,
  dropdown: 100,
  sticky: 200,
  overlay: 300,
  modal: 400,
  toast: 500,
} as const;

// Border radius
export const radii = {
  sm: '2px',
  md: '4px',
  lg: '8px',
} as const;
