/**
 * Модули админки IRP. Список не зашит в консоль: его присылает сама IRP
 * (GET /module-catalog в control plane), поэтому новый модуль появляется
 * здесь после выкатки IRP.
 *
 * Ключи каталога — в нижнем регистре (`crm`, подмодуль `crm.tasks`); в
 * control plane те же ключи хранятся в верхнем (`CRM`, `CRM.TASKS`), а
 * IRP получает их обратно в нижнем через реестр клиентов.
 */
export interface CatalogFeature {
  key: string;
  title: string;
  default: boolean;
}

export interface CatalogModule {
  key: string;
  /** core — есть всегда, не выключается; integration — внешняя система. */
  kind: "core" | "module" | "integration";
  title: string;
  description: string;
  defaultEnabled: boolean;
  requires?: string[];
  features: CatalogFeature[];
}

/** Запись бэкенда GET /clients/{id}/features. */
export interface ClientFeature {
  featureKey: string;
  state: "ENABLED" | "DISABLED" | "BETA" | "LIMITED";
}

/** Ключ модуля или подмодуля в control plane. */
export const cpKey = (catalogKey: string): string => catalogKey.toUpperCase();

/** Включён ли модуль: всё, кроме DISABLED (так считает и реестр). */
export const isStateOn = (state: ClientFeature["state"] | undefined): boolean =>
  state !== undefined && state !== "DISABLED";
