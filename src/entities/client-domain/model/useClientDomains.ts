import { useCallback, useEffect, useRef, useState } from "react";
import { describeApiError } from "@/shared/api";
import { clientDomainApi } from "../api/clientDomainApi";
import { domainStage, type ClientDomain, type DomainDnsTarget } from "./types";

/** Пока домен подключается (агент выпускает сертификат) — спрашиваем чаще. */
const POLL_MS = 5000;

export interface ClientDomainsState {
  /** Домены сайта (STOREFRONT); домены админки здесь не показываются. */
  domains: ClientDomain[];
  target: DomainDnsTarget | null;
  isLoading: boolean;
  error: string | null;
  reload: () => Promise<void>;
}

/** Свои домены сайта одного бизнеса; пока какой-то подключается — обновляются сами. */
export function useClientDomains(clientId: string): ClientDomainsState {
  const [domains, setDomains] = useState<ClientDomain[]>([]);
  const [target, setTarget] = useState<DomainDnsTarget | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const current = useRef(clientId);
  current.current = clientId;

  const reload = useCallback(async () => {
    const id = clientId;
    const result = await clientDomainApi.list(id);
    if (current.current !== id) return;
    if (result.ok) {
      setDomains((result.data ?? []).filter((d) => d.type === "STOREFRONT"));
      setError(null);
    } else {
      setError(describeApiError(result.error));
    }
    setIsLoading(false);
  }, [clientId]);

  useEffect(() => {
    if (!clientId) return;
    setDomains([]);
    setTarget(null);
    setIsLoading(true);
    void reload();
    let cancelled = false;
    // Без адреса на нашем домене (нет slug) цели нет — блок покажет подсказку.
    void clientDomainApi.dnsTarget(clientId).then((result) => {
      if (!cancelled && result.ok) setTarget(result.data);
    });
    return () => {
      cancelled = true;
    };
  }, [clientId, reload]);

  const connecting = domains.some((d) => domainStage(d) === "connecting");
  useEffect(() => {
    if (!connecting) return;
    const timer = window.setInterval(() => void reload(), POLL_MS);
    return () => window.clearInterval(timer);
  }, [connecting, reload]);

  return { domains, target, isLoading, error, reload };
}
