import { inject, InjectionToken, makeEnvironmentProviders, type EnvironmentProviders } from '@angular/core';
import { LT_RUNTIME_CONFIG, mergeLtFeatureOptions } from '@lenne.tech/ng-base';

/** TUS options of `provideLtFiles({ tus })`; runtime overrides `NG_PUBLIC_LT_TUS_*`. */
export interface LtTusOptions {
  /** Chunk size in bytes (default 5 MB). */
  defaultChunkSize?: number;
  /**
   * TUS endpoint (default **`/tus`**, nest-server's default; nuxt-extensions defaulted to `/files/upload`). Relative values
   * are paths on the API while `resolveAgainstApi` is on; absolute URLs are used as they are.
   */
  defaultEndpoint?: string;
  /** Resolve a relative endpoint against the API base URL (default `true`). Turn off only behind an own same-origin proxy. */
  resolveAgainstApi?: boolean;
}

/** Smaller versions of images, which nest-server creates with `file.imageVariants` (off by default). */
export interface LtImageVariantsOptions {
  /**
   * Widths in pixels the API offers. MUST match `file.imageVariants.widths` on the API: it answers any other width with
   * 400. Defaults to nest-server's own default, `[160, 320, 640, 960, 1280, 1920]`.
   */
  widths?: number[];
}

/** Options of `provideLtFiles()`. */
export interface LtFilesOptions {
  /** Base path of nest-server's file controller for info/download URLs (default `/files`). */
  filesBasePath?: string;
  /** Image widths of `LtFileService.getImageUrl()` / `getImageSrcset()`. */
  imageVariants?: LtImageVariantsOptions;
  /** TUS upload options. */
  tus?: LtTusOptions;
}

/** Resolved files options. */
export interface LtResolvedFilesOptions {
  filesBasePath: string;
  /** `widths` ascending, each once. */
  imageVariants: Required<LtImageVariantsOptions>;
  tus: Required<LtTusOptions>;
}

/** Defaults of {@link LtFilesOptions}. */
export const LT_FILES_DEFAULTS: LtResolvedFilesOptions = {
  filesBasePath: '/files',
  imageVariants: { widths: [160, 320, 640, 960, 1280, 1920] },
  tus: { defaultChunkSize: 5 * 1024 * 1024, defaultEndpoint: '/tus', resolveAgainstApi: true },
};

const LT_FILES_INPUT_OPTIONS = new InjectionToken<LtFilesOptions>('LT_FILES_INPUT_OPTIONS', { factory: () => ({}) });

/** Resolved files options (defaults ← `provideLtFiles(options)` ← runtime `NG_PUBLIC_LT_TUS_*`). */
export const LT_FILES_OPTIONS = new InjectionToken<LtResolvedFilesOptions>('LT_FILES_OPTIONS', {
  factory: () => {
    const input = inject(LT_FILES_INPUT_OPTIONS);
    const runtime = inject(LT_RUNTIME_CONFIG, { optional: true });
    return {
      filesBasePath: input.filesBasePath ?? LT_FILES_DEFAULTS.filesBasePath,
      imageVariants: { widths: resolveImageWidths(input.imageVariants?.widths) },
      tus: mergeLtFeatureOptions(LT_FILES_DEFAULTS.tus, input.tus, runtime?.lt.tus),
    };
  },
});

/** The usable widths, ascending; the defaults when none is. The API answers a wrong width with 400. */
function resolveImageWidths(widths: number[] = []): number[] {
  const usable = [...new Set(widths)].filter((width) => Number.isInteger(width) && width > 0).sort((a, b) => a - b);
  return usable.length > 0 ? usable : LT_FILES_DEFAULTS.imageVariants.widths;
}

/** Files providers (TUS upload defaults, file info/download base path, image widths). Optional when the defaults fit. */
export function provideLtFiles(options: LtFilesOptions = {}): EnvironmentProviders {
  return makeEnvironmentProviders([{ provide: LT_FILES_INPUT_OPTIONS, useValue: options }]);
}
