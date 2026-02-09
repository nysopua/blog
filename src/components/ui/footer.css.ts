import { style } from '@vanilla-extract/css';
import { colors, space, fonts, fontSizes, layout } from '~/styles/tokens.css';

export const footer = style({
  marginTop: 'auto',
  padding: `${space.lg} 0`,
  borderTop: '1px solid rgba(0, 255, 249, 0.1)',
  background: colors.bgSecondary,
});

export const footerInner = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  width: '100%',
  maxWidth: layout.containerMax,
  margin: '0 auto',
  padding: `0 ${space.lg}`,
});

export const copyright = style({
  fontFamily: fonts.mono,
  fontSize: fontSizes.xs,
  color: colors.textMuted,
  textTransform: 'uppercase',
  letterSpacing: '0.1em',
});

export const symbol = style({
  color: colors.neonCyan,
});

export const status = style({
  display: 'flex',
  alignItems: 'center',
  gap: space.sm,
  fontFamily: fonts.mono,
  fontSize: fontSizes.xs,
  color: colors.textMuted,
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
});
