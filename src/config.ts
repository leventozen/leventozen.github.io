// Place any global data in this file.
// You can import this data from anywhere in your site by using the `import` keyword.

export const SITE_TITLE = "Levent Anil Ozen — Security & Systems Engineering";
export const SITE_NAME = "levent.dev";
export const SITE_DESCRIPTION =
  "Security research, cryptographic failure modes, distributed systems, Linux networking, and production reliability — backed by reproducible labs and real measurements.";
export const TWITTER_HANDLE = "@leventanilozen";
export const MY_NAME = "Levent Anil Ozen";
export const GITHUB_URL = "https://github.com/leventozen";
export const TWITTER_URL = "https://x.com/leventanilozen";

// setup in astro.config.mjs
const BASE_URL = new URL(import.meta.env.SITE);
export const SITE_URL = BASE_URL.origin;
