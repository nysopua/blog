/**
 * Design Patterns - Validated combinations (equivalent to smart constructors)
 * Composes tokens to provide reusable styles
 */
import { style, keyframes } from '@vanilla-extract/css';
import { colors, space, fonts, fontSizes, transitions, glows, layout, zIndex } from './tokens.css';

// =============================================================================
// Keyframes
// =============================================================================

export const glitchKeyframes = keyframes({
  '0%, 90%, 100%': { transform: 'translate(0)' },
  '92%': { transform: 'translate(-2px, 1px)' },
  '94%': { transform: 'translate(2px, -1px)' },
  '96%': { transform: 'translate(-1px, 2px)' },
  '98%': { transform: 'translate(1px, -2px)' },
});

export const flickerKeyframes = keyframes({
  '0%, 100%': { opacity: 1 },
  '3%': { opacity: 0.9 },
  '6%': { opacity: 1 },
  '7%': { opacity: 0.85 },
  '9%': { opacity: 1 },
  '10%': { opacity: 0.9 },
  '20%': { opacity: 1 },
  '50%': { opacity: 0.95 },
  '60%': { opacity: 1 },
  '90%': { opacity: 0.9 },
  '92%': { opacity: 1 },
});

export const blinkKeyframes = keyframes({
  '0%, 50%': { opacity: 1 },
  '51%, 100%': { opacity: 0 },
});

export const pulseKeyframes = keyframes({
  '0%, 100%': { opacity: 1 },
  '50%': { opacity: 0.5 },
});

export const slideKeyframes = keyframes({
  '0%': { transform: 'translateX(-100%)' },
  '100%': { transform: 'translateX(100vw)' },
});

export const neonPulseKeyframes = keyframes({
  '0%, 100%': {
    textShadow: glows.cyan,
    filter: 'brightness(1)',
  },
  '50%': {
    textShadow: `0 0 5px ${colors.neonCyan}, 0 0 10px ${colors.neonCyan}`,
    filter: 'brightness(1.2)',
  },
});

// =============================================================================
// Layout Patterns
// =============================================================================

export const container = style({
  width: '100%',
  maxWidth: layout.containerMax,
  margin: '0 auto',
  padding: `0 ${space.lg}`,
});

export const containerNarrow = style({
  maxWidth: layout.containerNarrow,
});

// =============================================================================
// Card Patterns
// =============================================================================

export const card = style({
  background: colors.bgSecondary,
  border: `1px solid ${colors.neonCyan}`,
  boxShadow: `inset 0 0 20px rgba(0, 255, 249, 0.03), 0 0 10px rgba(0, 255, 249, 0.2)`,
  clipPath: 'polygon(0 10px, 10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%)',
  transition: `box-shadow ${transitions.normal}, border-color ${transitions.normal}`,
  ':hover': {
    borderColor: colors.neonMagenta,
    boxShadow: `inset 0 0 30px rgba(255, 0, 255, 0.05), ${glows.magenta}`,
  },
});

// =============================================================================
// Text Patterns
// =============================================================================

export const textNeon = style({
  color: colors.neonCyan,
  textShadow: glows.cyan,
});

export const textGlitch = style({
  position: 'relative',
  animation: `${glitchKeyframes} 3s infinite`,
});

export const textFlicker = style({
  animation: `${flickerKeyframes} 4s infinite`,
});

export const textMono = style({
  fontFamily: fonts.mono,
});

export const textDisplay = style({
  fontFamily: fonts.display,
});

// =============================================================================
// Glow Patterns
// =============================================================================

export const glowCyan = style({
  boxShadow: glows.cyan,
});

export const glowMagenta = style({
  boxShadow: glows.magenta,
});

export const glowPulse = style({
  animation: `${neonPulseKeyframes} 2s ease-in-out infinite`,
});

// =============================================================================
// Interactive Patterns
// =============================================================================

export const btnNeon = style({
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: `${space.sm} ${space.lg}`,
  background: 'transparent',
  border: `1px solid ${colors.neonCyan}`,
  color: colors.neonCyan,
  fontFamily: fonts.mono,
  fontSize: fontSizes.sm,
  textTransform: 'uppercase',
  letterSpacing: '0.1em',
  cursor: 'pointer',
  transition: `all ${transitions.fast}`,
  textDecoration: 'none',
  ':hover': {
    background: 'rgba(0, 255, 249, 0.1)',
    boxShadow: glows.cyan,
  },
  ':active': {
    transform: 'scale(0.98)',
  },
});

export const linkNeon = style({
  color: colors.neonCyan,
  textDecoration: 'none',
  position: 'relative',
  '::after': {
    content: '""',
    position: 'absolute',
    bottom: '-2px',
    left: 0,
    width: 0,
    height: '1px',
    background: colors.neonCyan,
    boxShadow: `0 0 5px ${colors.neonCyan}`,
    transition: `width ${transitions.fast}`,
  },
  selectors: {
    '&:hover::after': {
      width: '100%',
    },
  },
});

export const tag = style({
  display: 'inline-flex',
  alignItems: 'center',
  padding: `${space.xs} ${space.sm}`,
  background: 'rgba(0, 255, 249, 0.1)',
  border: '1px solid rgba(0, 255, 249, 0.3)',
  color: colors.neonCyan,
  fontFamily: fonts.mono,
  fontSize: fontSizes.xs,
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
});

// =============================================================================
// Effect Patterns
// =============================================================================

export const cursor = style({
  display: 'inline-block',
  width: '0.6em',
  height: '1.2em',
  background: colors.neonCyan,
  animation: `${blinkKeyframes} 1s step-end infinite`,
  verticalAlign: 'text-bottom',
});

export const dotOnline = style({
  width: '6px',
  height: '6px',
  background: colors.neonGreen,
  borderRadius: '50%',
  boxShadow: `0 0 6px ${colors.neonGreen}`,
  animation: `${pulseKeyframes} 2s ease-in-out infinite`,
});

export const loading = style({
  position: 'fixed',
  top: layout.headerHeight,
  left: 0,
  width: '30%',
  height: '2px',
  background: `linear-gradient(90deg, transparent, ${colors.neonCyan}, transparent)`,
  boxShadow: `0 0 10px ${colors.neonCyan}, 0 0 20px ${colors.neonCyan}`,
  animation: `${slideKeyframes} 1.2s ease-in-out infinite`,
  zIndex: zIndex.modal,
});

// =============================================================================
// Overlay Patterns
// =============================================================================

export const scanlines = style({
  '::after': {
    content: '""',
    position: 'fixed',
    inset: 0,
    background: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0, 0, 0, 0.1) 2px, rgba(0, 0, 0, 0.1) 4px)',
    pointerEvents: 'none',
    zIndex: zIndex.overlay,
  },
});

export const gridBg = style({
  backgroundImage: `linear-gradient(rgba(0, 255, 249, 0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0, 255, 249, 0.03) 1px, transparent 1px)`,
  backgroundSize: '50px 50px',
});
