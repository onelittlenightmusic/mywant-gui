// Auto-register every plugin in ./types/ via its self-registration side-effect —
// no per-plugin import line to maintain. To add a want type / effect, just drop
// a file in ./types/ (or, for X-press effects, add an entry to
// web/src/shared/effects.ts — SharedEffectsCanvasPlugins picks it up).
//
// RpgStageViewCardPlugin was never in the import list — keep it inactive.
// Delete a file (or drop its negative pattern) to include it.
//
import.meta.glob(
  [
    './types/*.tsx',
    '!./types/RpgStageViewCardPlugin.tsx',
  ],
  { eager: true },
);
