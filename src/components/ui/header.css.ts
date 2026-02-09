import { style } from '@vanilla-extract/css';
import { colors, space, fonts, fontSizes, transitions, glows, layout, zIndex } from '~/styles/tokens.css';

export const header = style({
  position: 'sticky',
  top: 0,
  zIndex: zIndex.sticky,
  height: layout.headerHeight,
  background: 'rgba(10, 10, 15, 0.95)',
  borderBottom: `1px solid rgba(0, 255, 249, 0.2)`,
  backdropFilter: 'blur(10px)',
});

export const headerInner = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  height: '100%',
  width: '100%',
  maxWidth: layout.containerMax,
  margin: '0 auto',
  padding: `0 ${space.lg}`,
});

export const logo = style({
  textDecoration: 'none',
});

export const logoText = style({
  fontFamily: fonts.display,
  fontSize: fontSizes['2xl'],
  fontWeight: 700,
  color: colors.neonCyan,
  textShadow: glows.cyan,
  letterSpacing: '0.1em',
});

export const nav = style({
  display: 'flex',
  alignItems: 'center',
  gap: space.lg,
});

export const navLink = style({
  fontFamily: fonts.mono,
  fontSize: fontSizes.sm,
  color: colors.textSecondary,
  textDecoration: 'none',
  textTransform: 'uppercase',
  letterSpacing: '0.1em',
  padding: `${space.sm} ${space.md}`,
  border: '1px solid transparent',
  transition: `all ${transitions.fast}`,
  ':hover': {
    color: colors.neonCyan,
    borderColor: colors.neonCyan,
    boxShadow: '0 0 10px rgba(0, 255, 249, 0.3)',
  },
});
