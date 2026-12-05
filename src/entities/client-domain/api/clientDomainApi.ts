import { apiFetch, type Result } from "@/shared/api";
import type { ClientDomain, DomainDnsTarget, DomainType } from "../model/types";

export const clientDomainApi = {
  list: (clientId: string): Promise<Result<ClientDomain[]>> => apiFetch(`/clients/${clientId}/domains`),

  dnsTarget: (clientId: string): Promise<Result<DomainDnsTarget>> => apiFetch(`/clients/${clientId}/domains/dns-target`),

  /** Бэкенд сам приводит адрес к виду домена: без https://, пути и порта, кириллица — в punycode. */
  create: (clientId: string, hostname: string, type: DomainType = "STOREFRONT"): Promise<Result<ClientDomain>> =>
    apiFetch(`/clients/${clientId}/domains`, { method: "POST", body: { hostname, type } }),

  /** Проверить DNS; если домен смотрит на нас — выпустить сертификат и подключить. */
  check: (clientId: string, domainId: string): Promise<Result<ClientDomain>> =>
    apiFetch(`/clients/${clientId}/domains/${domainId}/check`, { method: "POST" }),

  /** Основной адрес сайта: на него ведут канонические ссылки и карта сайта. */
  makePrimary: (clientId: string, domainId: string): Promise<Result<ClientDomain>> =>
    apiFetch(`/clients/${clientId}/domains/${domainId}/primary`, { method: "POST" }),

  remove: (clientId: string, domainId: string): Promise<Result<void>> =>
    apiFetch(`/clients/${clientId}/domains/${domainId}`, { method: "DELETE" }),
};
