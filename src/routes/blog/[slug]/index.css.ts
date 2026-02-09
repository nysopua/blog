import { style, globalStyle } from '@vanilla-extract/css';
import { colors, space, fonts, fontSizes, transitions, glows, px } from '~/styles/tokens.css';

export const article = style({
  paddingTop: space.xl,
});

export const header = style({
  marginBottom: space['3xl'],
  textAlign: 'center',
});

export const meta = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: space.md,
  marginBottom: space.lg,
  flexWrap: 'wrap',
});

export const date = style({
  fontFamily: fonts.mono,
  fontSize: fontSizes.xs,
  color: colors.textMuted,
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
});

export const tags = style({
  display: 'flex',
  gap: space.xs,
});

export const title = style({
  fontFamily: fonts.display,
  fontSize: 'clamp(2rem, 5vw, 3rem)',
  fontWeight: 700,
  color: colors.textPrimary,
  lineHeight: 1.2,
});

export const content = style({
  lineHeight: 1.8,
});

// Content heading styles
globalStyle(`${content} h1, ${content} h2, ${content} h3, ${content} h4`, {
  marginTop: space['2xl'],
  marginBottom: space.md,
  color: colors.neonCyan,
});

globalStyle(`${content} h1`, { fontSize: fontSizes['3xl'] });
globalStyle(`${content} h2`, { fontSize: fontSizes['2xl'] });
globalStyle(`${content} h3`, { fontSize: fontSizes.xl });

globalStyle(`${content} p`, { marginBottom: space.lg });

globalStyle(`${content} a`, {
  color: colors.neonCyan,
  textDecoration: 'underline',
  textUnderlineOffset: '3px',
});

globalStyle(`${content} a:hover`, { color: colors.neonMagenta });

globalStyle(`${content} ul, ${content} ol`, {
  marginBottom: space.lg,
  paddingLeft: space.xl,
});

globalStyle(`${content} li`, { marginBottom: space.sm });
globalStyle(`${content} li::marker`, { color: colors.neonCyan });

globalStyle(`${content} blockquote`, {
  margin: `${space.xl} 0`,
  padding: space.lg,
  background: colors.bgSecondary,
  borderLeft: `3px solid ${colors.neonMagenta}`,
});

globalStyle(`${content} pre`, {
  margin: `${space.xl} 0`,
  padding: space.lg,
  background: colors.bgSecondary,
  border: `1px solid ${colors.bgTertiary}`,
  borderLeft: `3px solid ${colors.neonGreen}`,
  overflowX: 'auto',
});

globalStyle(`${content} code`, {
  fontFamily: fonts.mono,
  fontSize: fontSizes.sm,
});

globalStyle(`${content} pre code`, {
  color: colors.textPrimary,
  background: 'transparent',
  padding: 0,
});

globalStyle(`${content} img`, {
  maxWidth: '100%',
  height: 'auto',
  margin: `${space.xl} auto`,
  border: `1px solid ${colors.bgTertiary}`,
});

globalStyle(`${content} figure`, { margin: `${space.xl} 0` });

globalStyle(`${content} figcaption`, {
  fontFamily: fonts.mono,
  fontSize: fontSizes.xs,
  color: colors.textMuted,
  textAlign: 'center',
  marginTop: space.sm,
});

globalStyle(`${content} hr`, { margin: `${space['3xl']} 0` });

globalStyle(`${content} aside.callout`, {
  margin: `${space.xl} 0`,
  padding: space.lg,
  background: 'rgba(0, 255, 249, 0.05)',
  border: '1px solid rgba(0, 255, 249, 0.2)',
  display: 'flex',
  gap: space.md,
});

globalStyle(`${content} .callout-icon`, {
  fontSize: fontSizes['2xl'],
  flexShrink: 0,
});

export const footer = style({
  marginTop: space['3xl'],
  paddingTop: space.xl,
  borderTop: `1px solid ${colors.bgTertiary}`,
});

export const backLink = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: space.sm,
});

export const arrow = style({
  transition: `transform ${transitions.fast}`,
  selectors: {
    [`${backLink}:hover &`]: {
      transform: 'translateX(-4px)',
    },
  },
});

// 404 styles
export const notFound = style({
  textAlign: 'center',
  padding: `${space['3xl']} 0`,
});

export const notFoundTitle = style({
  fontFamily: fonts.display,
  fontSize: px(128),
  fontWeight: 900,
  color: colors.neonMagenta,
  textShadow: glows.magenta,
  lineHeight: 1,
  marginBottom: space.md,
});

export const notFoundText = style({
  fontFamily: fonts.display,
  fontSize: fontSizes['2xl'],
  color: colors.textSecondary,
  marginBottom: space.lg,
});

export const notFoundHint = style({
  fontFamily: fonts.mono,
  fontSize: fontSizes.sm,
  color: colors.textMuted,
});

export const prompt = style({
  color: colors.neonCyan,
});
