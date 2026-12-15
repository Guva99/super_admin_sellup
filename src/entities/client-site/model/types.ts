/**
 * Свой сайт бизнеса — готовая статическая сборка (zip), которую загружает
 * менеджер из консоли или клиент Pro из своей админки. Типы повторяют
 * `SiteState`/`SiteBundle` из backend/internal/http/openapi.yaml.
 */

export type SiteMode = "builder" | "custom" | "hybrid";

export type SiteBundleStatus =
  | "uploaded"
  | "validating"
  | "rejected"
  | "ready"
  | "deploying"
  | "live"
  | "superseded"
  | "failed";

export interface SiteBundleIssue {
  path: string;
  reason: string;
  severity: "error" | "warning" | "info";
}

/**
 * upload — архив, который загрузили; articles — выпуск, который control
 * plane собрал из загрузки с опубликованными статьями клиента.
 */
export type SiteBundleKind = "upload" | "articles";

export interface SiteBundle {
  editable?: boolean;
  id: string;
  version: number;
  sha256: string;
  sizeBytes: number;
  fileCount: number;
  uncompressedBytes: number;
  status: SiteBundleStatus;
  report: SiteBundleIssue[];
  spa: boolean;
  notFound: string;
  hybridPaths: string[];
  error: string | null;
  uploadedBy: string;
  uploadedVia: "client" | "operator";
  createdAt: string;
  validatedAt: string | null;
  activatedAt: string | null;
  /** Архив удалён с диска control plane — опубликовать его заново нельзя. */
  purged: boolean;
  kind: SiteBundleKind;
  /** Загрузка, из которой собран выпуск статей; у загрузки — null. */
  baseBundleId: string | null;
}

export interface SiteDeployStatus {
  taskId: string;
  status: "PENDING" | "RUNNING" | "DONE" | "FAILED";
  bundleId: string;
  mode: string;
  error: string | null;
  createdAt: string;
  finishedAt: string | null;
}

export interface SiteState {
  /** Что должно быть на сайте. */
  mode: SiteMode;
  desiredBundleId: string | null;
  /** Что агент ячейки подтвердил. */
  liveMode: SiteMode;
  liveBundleId: string | null;
  error: string | null;
  updatedAt: string | null;
  deploy: SiteDeployStatus | null;
  bundles: SiteBundle[];
}

/** Архив ещё проверяется. */
export const isBundleChecking = (b: SiteBundle): boolean => b.status === "uploaded" || b.status === "validating";

/** Архив можно опубликовать (как на бэкенде, service.activatable). */
export const isBundlePublishable = (b: SiteBundle): boolean =>
  !b.purged && (b.status === "ready" || b.status === "superseded" || b.status === "failed" || b.status === "live");

/** Выкладка на ячейке ещё идёт. */
export const isDeployRunning = (s: SiteState): boolean =>
  s.deploy?.status === "PENDING" || s.deploy?.status === "RUNNING";

/**
 * Статьи своего сайта в двух словах (`GET /clients/{id}/site-articles/summary`).
 * Пишет и публикует статьи клиент в своей админке; консоль только смотрит
 * и может пересобрать выпуск.
 */
export interface SiteArticlesRelease {
  /** none — выпуска нет (или на адресе витрина); building — изменения в пути. */
  status: "none" | "building" | "live" | "error";
  error: string | null;
  liveAt: string | null;
}

export interface SiteArticlesSummary {
  /** Модуль «Статьи сайта» у клиента включён. */
  enabled: boolean;
  /** Сайт (до первой публикации — последняя загрузка) объявляет раздел статей. */
  siteSupportsArticles: boolean;
  drafts: number;
  published: number;
  lastPublishedAt: string | null;
  release: SiteArticlesRelease;
}

/** Блок «Статьи» нужен, только если у сайта есть раздел статей или статьи уже есть. */
export const hasSiteArticles = (s: SiteArticlesSummary): boolean =>
  s.siteSupportsArticles || s.drafts + s.published > 0;
