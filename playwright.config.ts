import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:4173";
/** A production build, so timing tests measure what users actually load. */
export const previewURL = "http://127.0.0.1:4174";
const signalPort = 8788;
const signalURL = `http://127.0.0.1:${signalPort}`;

export default defineConfig({
  testDir: "./e2e",
  // The timing checks share one local signaling Worker and CPU on CI.
  workers: process.env.CI ? 1 : undefined,
  use: {
    baseURL,
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
    trace: "retain-on-failure",
  },
  webServer: [
    {
      cwd: "./apps/web",
      env: {
        PHONEBRIDGE_E2E: "1",
        VITE_SIGNAL_URL: signalURL,
      },
      command:
        "node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 4173 --strictPort",
      url: baseURL,
    },
    {
      cwd: "./apps/web",
      env: { VITE_SIGNAL_URL: signalURL },
      command:
        "node node_modules/vite/bin/vite.js build --logLevel warn --outDir node_modules/.e2e-preview --emptyOutDir && node node_modules/vite/bin/vite.js preview --outDir node_modules/.e2e-preview --host 127.0.0.1 --port 4174 --strictPort",
      url: previewURL,
      timeout: 120_000,
    },
    {
      cwd: "./apps/signal",
      command: `node node_modules/wrangler/bin/wrangler.js dev --local --ip 127.0.0.1 --port ${signalPort} --log-level warn --persist-to .wrangler/e2e-state --var ALLOWED_ORIGINS:${baseURL},${previewURL}`,
      port: signalPort,
    },
  ],
});
