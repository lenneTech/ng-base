import { inject, isDevMode, Service } from '@angular/core';
import { LT_FETCH, LtApiUrlService } from '@lenne.tech/ng-base';

import { LT_FILES_OPTIONS } from './files-options';
import type { LtFileInfo, LtFileState } from './upload-types';

/**
 * nest-server file helpers (counterpart of `useLtFile()`). URLs are resolved against the API base URL (fix: the Nuxt
 * version built them relative to the app origin), under `filesBasePath` of `provideLtFiles()` (default `/files`).
 */
@Service()
export class LtFileService implements LtFileState {
  private readonly api = inject(LtApiUrlService);
  private readonly fetch = inject(LT_FETCH);
  private readonly options = inject(LT_FILES_OPTIONS);

  /** `GET <api>/files/info/:id` with credentials; `null` for empty ids or on error, a non-ObjectId string is returned as is. */
  async getFileInfo(id: string | undefined): Promise<LtFileInfo | null | string> {
    if (!id) {
      return null;
    }
    if (!isLtMongoId(id)) {
      return id;
    }
    try {
      const response = await this.fetch(`${this.baseUrl()}/info/${encodeURIComponent(id)}`, {
        credentials: 'include',
        headers: { accept: 'application/json' },
        method: 'GET',
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const info = (await response.json()) as LtFileInfo | null;
      return info && typeof info === 'object' ? info : null;
    } catch (error) {
      if (isDevMode()) {
        console.error('[@lenne.tech/ng-base] Error fetching file info:', error);
      }
      return null;
    }
  }

  /**
   * `<api>/files/id/:id` — nest-server's `GET files/id/:id` (CoreFileController), which streams the file (or redirects
   * to a presigned S3 URL) after the rights check (`file.downloadRoles`, default admin). The URL the browser uses, also
   * during SSR (`NG_PUBLIC_API_URL` or `/api`): it ends up in `href`/`src`, so the server-only `NG_API_URL` never does.
   */
  getFileUrl(id: string): string {
    return `${this.linkBaseUrl()}/id/${encodeURIComponent(id)}`;
  }

  /**
   * Download URL. nest-server sets `Content-Disposition` from the stored filename on `GET files/id/:id`, so this is the
   * same URL as {@link getFileUrl}; `filename` is accepted for API compatibility with nuxt-extensions and ignored (the
   * server has no rename parameter — nuxt-extensions' `/files/download/:id` does not exist in nest-server 12.5).
   */
  getDownloadUrl(id: string, _filename?: string): string {
    return this.getFileUrl(id);
  }

  /**
   * URL of an image in a smaller version (`GET files/id/:id?w=`, nest-server `file.imageVariants`). The API answers a
   * width outside its list with 400, so the next larger offered width is used, and the largest one when none is large
   * enough. The stored image can come back all the same (feature off, older API, no convertible image): set `width` and
   * `height` on the `<img>`.
   */
  getImageUrl(id: string, width: number): string {
    const { widths } = this.options.imageVariants;
    return `${this.getFileUrl(id)}?w=${widths.find((offered) => offered >= width) ?? widths.at(-1)}`;
  }

  /**
   * `srcset` of an image, from which the browser takes the width it needs; pair it with `sizes`, `width` and `height`.
   * `maxWidth` is the width of the stored image: larger versions do not exist, and the browser would choose them by a
   * width they do not have. The smallest one is always listed.
   */
  getImageSrcset(id: string, options: { maxWidth?: number } = {}): string {
    const { maxWidth = Infinity } = options;
    return this.options.imageVariants.widths
      .filter((width, index) => index === 0 || width <= maxWidth)
      .map((width) => `${this.getImageUrl(id, width)} ${width}w`)
      .join(', ');
  }

  /** 1024-based `B`/`KB`/`MB`/`GB`/`TB` with two decimals. */
  formatFileSize(bytes: number): string {
    return formatLtFileSize(bytes);
  }

  /** `Ns`, `Nm Ns`, `Nh Nm`. */
  formatDuration(seconds: number): string {
    return formatLtDuration(seconds);
  }

  /** `/^[a-f\d]{24}$/i`. */
  isValidMongoID(id: string): boolean {
    return isLtMongoId(id);
  }

  /** `<api><filesBasePath>` without a trailing slash; an absolute `filesBasePath` is used as is. */
  /** Base for requests this service sends itself (`NG_API_URL` during SSR). */
  private baseUrl(): string {
    const basePath = this.options.filesBasePath || '/files';
    return this.api.buildUrl(basePath).replace(/\/+$/, '');
  }

  /** Base for links the browser follows (see {@link getFileUrl}). */
  private linkBaseUrl(): string {
    const basePath = this.options.filesBasePath || '/files';
    return this.api.buildBrowserUrl(basePath).replace(/\/+$/, '');
  }
}

/** 1024-based file size with two decimals (`0 B` for non-positive input). */
export function formatLtFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '0 B';
  }
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const exponent = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${parseFloat((bytes / 1024 ** exponent).toFixed(2))} ${units[exponent]}`;
}

/** Human readable duration (`45s`, `2m 5s`, `1h 3m`). */
export function formatLtDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 60) {
    return `${Math.max(0, Math.round(Number.isFinite(seconds) ? seconds : 0))}s`;
  }
  if (seconds < 3600) {
    return `${Math.floor(seconds / 60)}m ${Math.round(seconds % 60)}s`;
  }
  return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
}

/** Whether `id` is a MongoDB ObjectId (24 hex characters). */
export function isLtMongoId(id: string): boolean {
  return typeof id === 'string' && /^[a-f\d]{24}$/i.test(id);
}
