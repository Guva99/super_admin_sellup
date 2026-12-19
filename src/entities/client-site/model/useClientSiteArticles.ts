import { useCallback, useEffect, useRef, useState } from "react";
import { describeApiError, type Result } from "@/shared/api";
import { clientSiteApi } from "../api/clientSiteApi";
import type { SiteArticlesSummary } from "./types";

/** Выпуск статей собирается через ~30 с после правки и выкладывается за секунды. */
const POLL_MS = 5000;

export interface ClientSiteArticlesState {
  summary: SiteArticlesSummary | null;
  isLoading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  /** Применить ответ действия (rebuild отдаёт новую сводку). */
  apply: (result: Result<SiteArticlesSummary>) => void;
}

/**
 * Статьи своего сайта одного бизнеса. refreshKey меняется, когда меняется
 * сайт (публикация, откат, витрина), — сводка перечитывается. Пока выпуск
 * собирается или выкладывается, сводка обновляется сама.
 */
export function useClientSiteArticles(clientId: string, refreshKey = ""): ClientSiteArticlesState {
  const [summary, setSummary] = useState<SiteArticlesSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const current = useRef(clientId);
  current.current = clientId;

  const reload = useCallback(async () => {
    const id = clientId;
    const result = await clientSiteApi.articlesSummary(id);
    if (current.current !== id) return;
    if (result.ok) {
      setSummary(result.data);
      setError(null);
    } else {
      setError(describeApiError(result.error));
    }
    setIsLoading(false);
  }, [clientId]);

  useEffect(() => {
    if (!clientId) return;
    setSummary(null);
    setIsLoading(true);
    void reload();
  }, [clientId, reload]);

  useEffect(() => {
    if (clientId && refreshKey) void reload();
  }, [clientId, refreshKey, reload]);

  const building = summary?.release.status === "building";
  useEffect(() => {
    if (!building) return;
    const timer = window.setInterval(() => void reload(), POLL_MS);
    return () => window.clearInterval(timer);
  }, [building, reload]);

  const apply = useCallback((result: Result<SiteArticlesSummary>) => {
    if (result.ok) setSummary(result.data);
  }, []);

  return { summary, isLoading, error, reload, apply };
}
