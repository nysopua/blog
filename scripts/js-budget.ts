type Budget = {
  defaultBytes: number;
  routes: Record<string, { bytes: number; reason: string }>;
};

// Bytes of JS each page may load, e.g. routes: { '/blog/foo/': { bytes: 1024, reason: 'copy button' } }.
export const budget: Budget = {
  defaultBytes: 0,
  routes: {},
};
