import { useCallback, useEffect, useRef, useState } from "react";
import { describeApiError, type Result } from "@/shared/api";
import { clientSiteApi } from "../api/clientSiteApi";
import { isBundleChecking, isDeployRunning, type SiteState } from "./types";

/** Как часто спрашивать, пока архив проверяется или сайт выкладывается. */
const POLL_MS = 3000;

export interface ClientSiteState {
  site: SiteState | null;
  isLoading: boolean;
  /** Ошибка загрузки состояния (не действия). */
  error: string | null;
  /** Что-то идёт в фоне: проверка архива или выкладка. */
  isWorking: boolean;
  reload: () => Promise<void>;
  /** Применить ответ действия (activate/revert/mode отдают новое состояние). */
  apply: (result: Result<SiteState>) => void;
}

/**
 * Свой сайт одного бизнеса. Нужен только в его карточке, поэтому живёт
 * рядом с ней. Пока архив проверяется или агент выкладывает сайт, состояние
 * обновляется само.
 */
export function useClientSite(clientId: string): ClientSiteState {
  const [site, setSite] = useState<SiteState | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const current = useRef(clientId);
  current.current = clientId;

  const reload = useCallback(async () => {
    const id = clientId;
    const result = await clientSiteApi.state(id);
    if (current.current !== id) return;
    if (result.ok) {
      setSite(result.data);
      setError(null);
    } else {
      setError(describeApiError(result.error));
    }
    setIsLoading(false);
  }, [clientId]);

  useEffect(() => {
    if (!clientId) return;
    setSite(null);
    setIsLoading(true);
    void reload();
  }, [clientId, reload]);

  const isWorking = !!site && (isDeployRunning(site) || site.bundles.some(isBundleChecking));

  useEffect(() => {
    if (!isWorking) return;
    const timer = window.setInterval(() => void reload(), POLL_MS);
    return () => window.clearInterval(timer);
  }, [isWorking, reload]);

  const apply = useCallback((result: Result<SiteState>) => {
    if (result.ok) setSite(result.data);
  }, []);

  return { site, isLoading, error, isWorking, reload, apply };
}
