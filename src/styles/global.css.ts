/**
 * Global Styles - Base styles and reset
 */
import { globalStyle } from '@vanilla-extract/css';
import { colors, space, fonts, fontSizes, transitions, em } from './tokens.css';

// =============================================================================
// Reset
// =============================================================================

globalStyle('*, *::before, *::after', {
  boxSizing: 'border-box',
  margin: 0,
  padding: 0,
});

globalStyle('html', {
  fontSize: '16px',
  scrollBehavior: 'smooth',
  WebkitFontSmoothing: 'antialiased',
  MozOsxFontSmoothing: 'grayscale',
});

globalStyle('body', {
  minHeight: '100vh',
  fontFamily: fonts.body,
  fontSize: fontSizes.base,
  lineHeight: 1.6,
  color: colors.textPrimary,
  backgroundColor: colors.bgPrimary,
});

// =============================================================================
// Typography
// =============================================================================

globalStyle('h1, h2, h3, h4, h5, h6', {
  fontFamily: fonts.display,
  fontWeight: 700,
  lineHeight: 1.2,
  color: colors.textPrimary,
});

globalStyle('h1', { fontSize: fontSizes['4xl'] });
globalStyle('h2', { fontSize: fontSizes['3xl'] });
globalStyle('h3', { fontSize: fontSizes['2xl'] });
globalStyle('h4', { fontSize: fontSizes.xl });

globalStyle('p', {
  marginBottom: space.md,
});

globalStyle('a', {
  color: colors.neonCyan,
  textDecoration: 'none',
  transition: `color ${transitions.fast}`,
});

globalStyle('a:hover', {
  color: colors.neonMagenta,
});

// =============================================================================
// Code
// =============================================================================

globalStyle('code, pre', {
  fontFamily: fonts.mono,
});

globalStyle('code', {
  padding: '0.2em 0.4em',
  background: colors.bgTertiary,
  borderRadius: '2px',
  fontSize: em(14),
  color: colors.neonGreen,
});

globalStyle('pre', {
  padding: space.lg,
  background: colors.bgSecondary,
  border: `1px solid ${colors.bgTertiary}`,
  borderLeft: `3px solid ${colors.neonCyan}`,
  overflowX: 'auto',
});

globalStyle('pre code', {
  padding: 0,
  background: 'transparent',
  fontSize: fontSizes.sm,
  color: colors.textPrimary,
});

// =============================================================================
// Lists
// =============================================================================

globalStyle('ul, ol', {
  paddingLeft: space.lg,
  marginBottom: space.md,
});

globalStyle('li', {
  marginBottom: space.xs,
});

// =============================================================================
// Blockquote
// =============================================================================

globalStyle('blockquote', {
  padding: `${space.md} ${space.lg}`,
  margin: `${space.lg} 0`,
  background: colors.bgSecondary,
  borderLeft: `3px solid ${colors.neonMagenta}`,
  fontStyle: 'italic',
  color: colors.textSecondary,
});

// =============================================================================
// Images & Media
// =============================================================================

globalStyle('img', {
  maxWidth: '100%',
  height: 'auto',
  display: 'block',
});

// =============================================================================
// Tables
// =============================================================================

globalStyle('table', {
  width: '100%',
  borderCollapse: 'collapse',
  margin: `${space.lg} 0`,
});

globalStyle('th, td', {
  padding: `${space.sm} ${space.md}`,
  textAlign: 'left',
  borderBottom: `1px solid ${colors.bgTertiary}`,
});

globalStyle('th', {
  fontFamily: fonts.mono,
  fontWeight: 600,
  color: colors.neonCyan,
  textTransform: 'uppercase',
  fontSize: fontSizes.xs,
  letterSpacing: '0.05em',
});

// =============================================================================
// Horizontal Rule
// =============================================================================

globalStyle('hr', {
  border: 'none',
  height: '1px',
  background: `linear-gradient(90deg, transparent, ${colors.neonCyan}, transparent)`,
  margin: `${space['2xl']} 0`,
});

// =============================================================================
// Selection
// =============================================================================

globalStyle('::selection', {
  background: colors.neonMagenta,
  color: colors.bgPrimary,
});

// =============================================================================
// Scrollbar
// =============================================================================

globalStyle('::-webkit-scrollbar', {
  width: '8px',
  height: '8px',
});

globalStyle('::-webkit-scrollbar-track', {
  background: colors.bgSecondary,
});

globalStyle('::-webkit-scrollbar-thumb', {
  background: colors.bgTertiary,
  borderRadius: '2px',
});

globalStyle('::-webkit-scrollbar-thumb:hover', {
  background: colors.neonCyan,
});

// =============================================================================
// Focus
// =============================================================================

globalStyle(':focus-visible', {
  outline: `2px solid ${colors.neonCyan}`,
  outlineOffset: '2px',
});
