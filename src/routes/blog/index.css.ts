import { style, keyframes } from '@vanilla-extract/css';
import { colors, space, fonts, fontSizes, layout, glows } from '~/styles/tokens.css';

const blink = keyframes({
  '0%, 50%': { opacity: 1 },
  '51%, 100%': { opacity: 0 },
});

export const header = style({
  marginBottom: space['3xl'],
  textAlign: 'center',
});

export const title = style({
  fontFamily: fonts.display,
  fontSize: fontSizes['5xl'],
  fontWeight: 700,
  color: colors.neonCyan,
  textShadow: glows.cyan,
  letterSpacing: '0.2em',
  marginBottom: space.md,
});

export const prompt = style({
  color: colors.neonMagenta,
});

export const subtitle = style({
  fontFamily: fonts.mono,
  fontSize: fontSizes.sm,
  color: colors.textSecondary,
  maxWidth: '500px',
  margin: '0 auto',
});

export const grid = style({
  display: 'grid',
  gap: space.xl,
  maxWidth: layout.containerNarrow,
  margin: '0 auto',
});

export const empty = style({
  textAlign: 'center',
  padding: `${space['3xl']} ${space.lg}`,
});

export const emptyText = style({
  fontFamily: fonts.mono,
  fontSize: fontSizes.xl,
  color: colors.textMuted,
  marginBottom: space.md,
});

export const emptyHint = style({
  fontFamily: fonts.mono,
  fontSize: fontSizes.sm,
  color: colors.textMuted,
});

export const emptyBlinkingCursor = style({
  display: 'inline-block',
  width: '0.6em',
  height: '1em',
  background: colors.neonCyan,
  animation: `${blink} 1s step-end infinite`,
  verticalAlign: 'text-bottom',
});
