import { useState } from "react";
import {
  cpKey,
  isStateOn,
  useClientModules,
  type CatalogModule,
  type ClientFeature,
} from "@/entities/client-module";
import { useSession } from "@/entities/session";
import { canManageClientModules } from "@/entities/user";
import { describeApiError } from "@/shared/api";

export interface ClientSubmoduleRow {
  key: string;
  title: string;
  on: boolean;
}

export interface ClientModuleRow {
  key: string;
  title: string;
  description: string;
  kind: CatalogModule["kind"];
  /** Ядро: есть всегда, переключателя нет. */
  locked: boolean;
  on: boolean;
  features: ClientSubmoduleRow[];
}

export interface ToggleClientModulesController {
  rows: ClientModuleRow[];
  isLoading: boolean;
  /** Ключ модуля, который сейчас сохраняется. */
  savingKey: string | null;
  error: string | null;
  canEdit: boolean;
  toggleModule: (moduleKey: string) => void;
  toggleFeature: (moduleKey: string, featureKey: string) => void;
}

type States = Record<string, ClientFeature["state"]>;

/**
 * Подмодули модуля у клиента. Если менеджер ещё не выбирал подмодули
 * (записей о них нет), IRP включает подмодули по умолчанию — их же и
 * показываем.
 */
function featureRows(m: CatalogModule, states: States): ClientSubmoduleRow[] {
  const chosen = m.features.some((f) => states[cpKey(f.key)] !== undefined);
  return m.features.map((f) => ({
    key: f.key,
    title: f.title,
    on: chosen ? isStateOn(states[cpKey(f.key)]) : f.default,
  }));
}

export function moduleRows(catalog: CatalogModule[], states: States): ClientModuleRow[] {
  return catalog.map((m) => {
    const locked = m.kind === "core";
    return {
      key: m.key,
      title: m.title,
      description: m.description,
      kind: m.kind,
      locked,
      on: locked || isStateOn(states[cpKey(m.key)]),
      features: locked ? m.features.map((f) => ({ key: f.key, title: f.title, on: true })) : featureRows(m, states),
    };
  });
}

/**
 * Модули и подмодули админки клиента: менеджер включает то, о чём
 * договорились на созвоне. Общая IRP подхватывает изменение из реестра
 * клиентов в течение минуты.
 */
export function useToggleClientModules(clientId: string): ToggleClientModulesController {
  const { catalog, states, isLoading, error: loadError, set } = useClientModules(clientId);
  const { user } = useSession();
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const rows = moduleRows(catalog, states);

  /** Сохраняет записи по очереди; первая ошибка останавливает. */
  const save = async (moduleKey: string, changes: Array<[string, boolean]>) => {
    if (savingKey || changes.length === 0) return;
    setSavingKey(moduleKey);
    setError(null);
    for (const [key, on] of changes) {
      const result = await set(cpKey(key), on);
      if (!result.ok) {
        setError(describeApiError(result.error));
        break;
      }
    }
    setSavingKey(null);
  };

  const toggleModule = (moduleKey: string) => {
    const row = rows.find((r) => r.key === moduleKey);
    if (!row || row.locked) return;
    void save(moduleKey, [[moduleKey, !row.on]]);
  };

  /**
   * Подмодуль меняется вместе с остальными подмодулями модуля: в control
   * plane записывается полный выбор, иначе IRP включила бы подмодули по
   * умолчанию. Выключен последний — выключается модуль; включён подмодуль
   * у выключенного модуля — модуль включается.
   */
  const toggleFeature = (moduleKey: string, featureKey: string) => {
    const row = rows.find((r) => r.key === moduleKey);
    // Ядро целиком, с подмодулями: без товаров или заказов магазин не работает.
    if (!row || row.locked) return;
    const next = row.features.map((f) => [f.key, f.key === featureKey ? !f.on : f.on] as [string, boolean]);
    const anyOn = next.some(([, on]) => on);
    const changes: Array<[string, boolean]> = [];
    if (anyOn && !row.on) changes.push([moduleKey, true]);
    changes.push(...next);
    if (!anyOn && row.on) changes.push([moduleKey, false]);
    void save(moduleKey, changes);
  };

  return {
    rows,
    isLoading,
    savingKey,
    error: error ?? loadError,
    canEdit: canManageClientModules(user?.roleKey),
    toggleModule,
    toggleFeature,
  };
}
