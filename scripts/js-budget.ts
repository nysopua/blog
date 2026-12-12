type Allowance = { bytes: number; reason: string };

type Budget = {
  defaultBytes: number;
  routes: Record<string, Allowance>;
  // Bytes added to the default on any page whose HTML contains `marker`, for a
  // feature a note opts into rather than a route the blog knows ahead of time.
  features: Record<string, Allowance & { marker: string }>;
};

// Bytes of JS each page may load, e.g. routes: { '/blog/foo/': { bytes: 1024, reason: 'copy button' } }.
export const budget: Budget = {
  // Every page carries 577 B of inline script, measured, both in Base.astro: 501 B
  // of page transition script, which marks the pieces that move so only they melt,
  // and 76 B that registers the service worker.
  defaultBytes: 600,
  routes: {},
  features: {
    sandbox: {
      marker: 'data-sandbox-run',
      // Measured 607,917 B: loader 2 KB, editor 405 KB on 動かす, Sucrase 201 KB only when edited code runs.
      bytes: 640_000,
      reason: 'runnable code blocks: the editor loads on 動かす, the compiler only for edited code',
    },
  },
};
