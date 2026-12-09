import { apiFetch, apiUpload, type Result } from "@/shared/api";
import type { SiteArticlesSummary, SiteBundle, SiteMode, SiteState } from "../model/types";

export const clientSiteApi = {
  state: (clientId: string): Promise<Result<SiteState>> => apiFetch(`/clients/${clientId}/site-bundles`),

  /** Owner/Admin/Manager. До 100 МБ; проверка идёт в фоне — статус архива `uploaded`. */
  upload: (clientId: string, file: File, onProgress?: (fraction: number) => void): Promise<Result<SiteBundle>> => {
    const form = new FormData();
    form.append("file", file);
    return apiUpload(`/clients/${clientId}/site-bundles`, form, { onProgress });
  },

  /** Опубликовать архив: агент ячейки выкладывает его за несколько секунд. */
  activate: (clientId: string, bundleId: string): Promise<Result<SiteState>> =>
    apiFetch(`/clients/${clientId}/site-bundles/${bundleId}/activate`, { method: "POST" }),

  /** Вернуть версию, которая была на сайте до текущей. */
  revert: (clientId: string): Promise<Result<SiteState>> =>
    apiFetch(`/clients/${clientId}/site-bundles/revert`, { method: "POST" }),

  /** builder — снова витрина SellUp (выключатель на случай беды). */
  setMode: (clientId: string, mode: SiteMode): Promise<Result<SiteState>> =>
    apiFetch(`/clients/${clientId}/site-mode`, { method: "POST", body: { mode } }),

  /** Статьи своего сайта: сколько, когда последняя, что с выпуском. */
  articlesSummary: (clientId: string): Promise<Result<SiteArticlesSummary>> =>
    apiFetch(`/clients/${clientId}/site-articles/summary`),

  /** Owner/Admin/Manager. Собрать и выложить выпуск статей сейчас, не дожидаясь правок клиента. */
  rebuildArticles: (clientId: string): Promise<Result<SiteArticlesSummary>> =>
    apiFetch(`/clients/${clientId}/site-articles/rebuild`, { method: "POST" }),
};
