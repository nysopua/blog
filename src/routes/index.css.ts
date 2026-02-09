import { style, keyframes } from '@vanilla-extract/css';
import { colors, space, fonts, layout, glows, px } from '~/styles/tokens.css';

const hexPulse = keyframes({
  '0%, 100%': { opacity: 0.05 },
  '50%': { opacity: 0.15 },
});

export const hero = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: `calc(100vh - ${layout.headerHeight} - 6rem)`,
  position: 'relative',
  width: '100%',
  maxWidth: layout.containerMax,
  margin: '0 auto',
  padding: `0 ${space.lg}`,
});

export const heroContent = style({
  textAlign: 'center',
  zIndex: 1,
});

export const title = style({
  marginBottom: space.lg,
});

export const titleMain = style({
  display: 'block',
  fontFamily: fonts.display,
  fontSize: 'clamp(4rem, 15vw, 8rem)',
  fontWeight: 900,
  color: colors.neonCyan,
  textShadow: glows.cyan,
  letterSpacing: '0.2em',
  lineHeight: 1,
});

export const titleSub = style({
  display: 'block',
  fontFamily: fonts.display,
  fontSize: 'clamp(2rem, 8vw, 4rem)',
  fontWeight: 500,
  color: colors.neonMagenta,
  textShadow: glows.magenta,
  letterSpacing: '0.3em',
  marginTop: space.sm,
});

export const tagline = style({
  fontFamily: fonts.mono,
  fontSize: px(20),
  color: colors.textSecondary,
  marginBottom: space.xl,
});

export const prompt = style({
  color: colors.neonGreen,
});

export const actions = style({
  display: 'flex',
  justifyContent: 'center',
  gap: space.md,
});

export const decoration = style({
  position: 'absolute',
  inset: 0,
  overflow: 'hidden',
  pointerEvents: 'none',
});

export const hexGrid = style({
  position: 'absolute',
  top: '50%',
  left: '50%',
  transform: 'translate(-50%, -50%)',
  display: 'grid',
  gridTemplateColumns: 'repeat(3, 1fr)',
  gap: space.lg,
  opacity: 0.1,
});

export const hex = style({
  width: '100px',
  height: '100px',
  background: colors.neonCyan,
  clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)',
  animation: `${hexPulse} 4s ease-in-out infinite`,
  selectors: {
    '&:nth-child(2n)': {
      animationDelay: '-2s',
    },
    '&:nth-child(3n)': {
      animationDelay: '-1s',
    },
  },
});
