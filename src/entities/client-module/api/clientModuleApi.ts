import { apiFetch, type Result } from "@/shared/api";
import type { CatalogModule, ClientFeature } from "../model/types";

export const clientModuleApi = {
  /** Каталог модулей IRP; пусто — IRP его ещё не присылала. */
  catalog: (): Promise<Result<CatalogModule[]>> => apiFetch(`/module-catalog`),

  list: (clientId: string): Promise<Result<ClientFeature[]>> => apiFetch(`/clients/${clientId}/features`),

  /** Owner/Admin/Manager. В админке клиента изменение видно в пределах минуты. */
  set: (clientId: string, key: string, on: boolean): Promise<Result<ClientFeature>> =>
    apiFetch(`/clients/${clientId}/features/${encodeURIComponent(key)}`, {
      method: "PUT",
      body: { state: on ? "ENABLED" : "DISABLED" },
    }),
};
