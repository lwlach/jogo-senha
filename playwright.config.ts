import { defineConfig } from '@playwright/test'

const sizes = [[360, 640], [390, 844], [700, 800], [667, 375], [844, 390], [1280, 800]]

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  workers: 3,
  reporter: 'line',
  use: { channel: 'chrome', locale: 'en-US' },
  projects: [
    ...sizes.map(([width, height]) => ({
      name: `${width}x${height}`,
      testMatch: 'browser.spec.ts',
      use: { viewport: { width, height }, ...(width < 768 && { isMobile: true, hasTouch: true, deviceScaleFactor: 2 }) },
    })),
    { name: 'no browser', testMatch: ['rules.spec.ts', 'build.spec.ts'] },
    { name: 'saves', testMatch: 'saves.spec.ts', use: { viewport: { width: 390, height: 844 } } },
  ],
})
