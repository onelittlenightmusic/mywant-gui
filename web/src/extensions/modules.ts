import * as React from 'react';
import * as LiquidGlass from '@liquid-glass';
import * as ReactJsxRuntime from 'react/jsx-runtime';
import * as ReactDOM from 'react-dom';
import * as ReactDOMClient from 'react-dom/client';
import * as ReactRouterDOM from 'react-router-dom';

/**
 * This app's modules for a runtime extension, by import name (one store, one React, one router), every module under
 * src — so an extension names the app version it was built for (/api/v1/gui-extensions). Left out: the entry,
 * extensions/installed and the card plugins.
 */
const sourceModules = import.meta.glob(
  [
    '/src/**/*.{ts,tsx}',
    '!/src/**/*.d.ts',
    '!/src/main.tsx',
    '!/src/extensions/installed.ts',
    '!/src/extensions/modules.ts',
    '!/src/extensions/runtime.ts',
    '!/src/components/dashboard/WantCard/plugins/types/**',
  ],
  { eager: true },
);

/** `/src/stores/wantStore.ts` → `@/stores/wantStore`; `/src/x/index.ts` answers `@/x` too. */
function aliasesOf(file: string): string[] {
  const noExt = file.replace(/^\/src\//, '@/').replace(/\.(tsx?|jsx?)$/, '');
  return noExt.endsWith('/index') ? [noExt, noExt.slice(0, -'/index'.length)] : [noExt];
}

export type ModuleTable = Record<string, unknown>;

declare global {
  interface Window {
    __mywantModules?: ModuleTable;
  }
}

/** Publish the table on window.__mywantModules. Idempotent. */
export function exposeModules(): ModuleTable {
  if (window.__mywantModules) return window.__mywantModules;
  const table: ModuleTable = {
    react: React,
    'react/jsx-runtime': ReactJsxRuntime,
    'react-dom': ReactDOM,
    'react-dom/client': ReactDOMClient,
    'react-router-dom': ReactRouterDOM,
    // Liquid Glass's components: one engine (one WebGL context) for the page.
    '@liquid-glass': LiquidGlass,
  };
  for (const [file, mod] of Object.entries(sourceModules)) {
    for (const name of aliasesOf(file)) table[name] = mod;
  }
  window.__mywantModules = table;
  return table;
}
