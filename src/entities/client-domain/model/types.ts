export type DomainType = "STOREFRONT" | "ADMIN" | "API";
export type DomainVerificationStatus = "PENDING" | "VERIFIED" | "FAILED";
export type DomainSslStatus = "NONE" | "PENDING" | "ISSUED" | "FAILED";

/** Свой домен бизнеса (apple.com рядом с apple.sellup-system.online). */
export interface ClientDomain {
  id: string;
  clientId: string;
  type: DomainType;
  hostname: string;
  isPrimary: boolean;
  verificationStatus: DomainVerificationStatus;
  sslStatus: DomainSslStatus;
  /** Почему не прошла проверка DNS или не выпустился сертификат. */
  lastError: string | null;
  checkedAt: string | null;
  createdAt: string;
}

/** Куда клиент направляет домен: A-запись на ips или CNAME на host. */
export interface DomainDnsTarget {
  host: string;
  ips: string[];
  adminHost: string;
  adminIps: string[];
}

/**
 * Что с доменом с точки зрения менеджера. Бэкенд хранит два статуса (DNS и
 * сертификат); на экране — один шаг подключения.
 */
export type DomainStage = "waitingDns" | "dnsWrong" | "connecting" | "working" | "sslFailed" | "recheck";

export function domainStage(d: ClientDomain): DomainStage {
  if (d.verificationStatus === "PENDING") return "waitingDns";
  if (d.verificationStatus === "FAILED") return "dnsWrong";
  if (d.sslStatus === "ISSUED") return "working";
  if (d.sslStatus === "PENDING") return "connecting";
  if (d.sslStatus === "FAILED") return "sslFailed";
  // DNS в порядке, но подключение не запустилось (сервер был занят).
  return "recheck";
}

/** apple.com — корень домена: ему нужна A-запись, CNAME на корне не бывает. */
export function isApexDomain(hostname: string): boolean {
  return hostname.split(".").length === 2;
}
