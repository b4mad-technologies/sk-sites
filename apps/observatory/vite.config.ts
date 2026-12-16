import { svelte } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { svelteTesting } from '@testing-library/svelte/vite';
import { defineConfig, type ViteUserConfig } from 'vitest/config';

export const snapshotPath = '^/observations/latest\\.json$';

export function localOptions(command: string, isPreview: boolean, optIn: string | undefined, publicLive?: string) {
  const enabled = command === 'serve' && !isPreview && optIn === '1';
  const liveEnabled = command === 'build' && publicLive === '1';
  const proxy: Record<string, { target: string }> = enabled
    ? { [snapshotPath]: { target: 'http://127.0.0.1:4391' } } : {};
  return {
    optimizeDeps: { include: ['@spellkave/world-client'] },
    appType: 'mpa' as const,
    define: { __OBSERVATORY_LOCAL__: JSON.stringify(enabled), __OBSERVATORY_PUBLIC_LIVE__: JSON.stringify(liveEnabled) },
    server: {
      host: '127.0.0.1',
      cors: false as const,
      proxy,
    },
    preview: { host: '127.0.0.1', cors: false as const, proxy: {} },
  };
}

export default defineConfig(({ command, isPreview }) => ({
  ...localOptions(command, Boolean(isPreview), process.env.OBSERVATORY_LOCAL, process.env.OBSERVATORY_PUBLIC_LIVE),
  // Match the workspace preset across Vitest's Vite 7 and the app's Vite 8.
  plugins: [tailwindcss(), svelte(), svelteTesting()] as ViteUserConfig['plugins'],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.ts'],
    setupFiles: ['@spellkave/ui/vitest-jsdom-teardown'],
  },
}));
