import { useCallback, useEffect, useState } from "react";
import { describeApiError, type Result } from "@/shared/api";
import { clientModuleApi } from "../api/clientModuleApi";
import type { CatalogModule, ClientFeature } from "./types";

export interface ClientModulesState {
  /** Модули IRP в порядке каталога. */
  catalog: CatalogModule[];
  /** Состояние по ключу control plane (`CRM`, `CRM.TASKS`). */
  states: Record<string, ClientFeature["state"]>;
  isLoading: boolean;
  error: string | null;
  set: (key: string, on: boolean) => Promise<Result<ClientFeature>>;
}

/**
 * Модули одного бизнеса и каталог модулей IRP. Нужны только в его
 * карточке, поэтому живут не в общем сторе, а рядом с ней.
 */
export function useClientModules(clientId: string): ClientModulesState {
  const [catalog, setCatalog] = useState<CatalogModule[]>([]);
  const [states, setStates] = useState<Record<string, ClientFeature["state"]>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!clientId) return;
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    Promise.all([clientModuleApi.catalog(), clientModuleApi.list(clientId)]).then(([cat, list]) => {
      if (cancelled) return;
      // В сохранённых каталогах IRP у модулей без подмодулей features бывает null.
      if (cat.ok) setCatalog((cat.data ?? []).map((m) => ({ ...m, features: m.features ?? [] })));
      if (list.ok) setStates(Object.fromEntries((list.data ?? []).map((f) => [f.featureKey, f.state])));
      const failed = !cat.ok ? cat : !list.ok ? list : null;
      if (failed && !failed.ok) setError(describeApiError(failed.error));
      setIsLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [clientId]);

  const set = useCallback(
    async (key: string, on: boolean) => {
      const result = await clientModuleApi.set(clientId, key, on);
      if (result.ok) setStates((prev) => ({ ...prev, [key]: result.data.state }));
      return result;
    },
    [clientId],
  );

  return { catalog, states, isLoading, error, set };
}
