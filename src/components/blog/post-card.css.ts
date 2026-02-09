import { style } from '@vanilla-extract/css';
import { colors, space, fonts, fontSizes, transitions, px } from '~/styles/tokens.css';

export const cardWrapper = style({
  padding: space.xl,
  transition: `transform ${transitions.fast}`,
  ':hover': {
    transform: 'translateY(-4px)',
  },
});

export const link = style({
  display: 'block',
  textDecoration: 'none',
  color: 'inherit',
});

export const meta = style({
  display: 'flex',
  alignItems: 'center',
  gap: space.md,
  marginBottom: space.md,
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
  flexWrap: 'wrap',
});

export const tagItem = style({
  fontSize: px(10),
});

export const title = style({
  fontFamily: fonts.display,
  fontSize: fontSizes['2xl'],
  fontWeight: 700,
  color: colors.textPrimary,
  marginBottom: space.sm,
  lineHeight: 1.3,
  transition: `color ${transitions.fast}`,
  selectors: {
    [`${cardWrapper}:hover &`]: {
      color: colors.neonCyan,
    },
  },
});

export const excerpt = style({
  fontSize: px(15),
  color: colors.textSecondary,
  lineHeight: 1.6,
  marginBottom: space.md,
  display: '-webkit-box',
  WebkitLineClamp: 3,
  WebkitBoxOrient: 'vertical',
  overflow: 'hidden',
});

export const readMore = style({
  fontFamily: fonts.mono,
  fontSize: fontSizes.xs,
  color: colors.neonCyan,
  textTransform: 'uppercase',
  letterSpacing: '0.1em',
  display: 'flex',
  alignItems: 'center',
  gap: space.sm,
});

export const arrow = style({
  transition: `transform ${transitions.fast}`,
  selectors: {
    [`${cardWrapper}:hover &`]: {
      transform: 'translateX(4px)',
    },
  },
});
