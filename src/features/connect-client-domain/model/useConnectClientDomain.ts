import { useCallback, useState } from "react";
import type { Client } from "@/entities/client";
import { clientDomainApi, isApexDomain, useClientDomains, type ClientDomain, type DomainDnsTarget } from "@/entities/client-domain";
import { useSession } from "@/entities/session";
import { canManageClientModules } from "@/entities/user";
import { describeApiError, type ApiError, type Result } from "@/shared/api";

export interface ConnectClientDomainController {
  domains: ClientDomain[];
  target: DomainDnsTarget | null;
  isLoading: boolean;
  error: string | null;
  canEdit: boolean;
  /** Что сейчас делает менеджер: "add" или id домена. */
  busy: string | null;
  actionError: string | null;
  add: (hostname: string, withWww: boolean) => Promise<boolean>;
  check: (domain: ClientDomain) => Promise<void>;
  makePrimary: (domain: ClientDomain) => Promise<void>;
  remove: (domain: ClientDomain) => Promise<void>;
}

/** Общий текст «задача уже идёт» написан про создание установки — здесь он про домен. */
function domainError(error: ApiError): string {
  if (error.message === "an installation task is already in progress for this client") {
    return "На сервере клиента уже идёт задача — подождите минуту и нажмите «Проверить» ещё раз";
  }
  return describeApiError(error);
}

/**
 * Подключение своего домена клиента к его сайту: менеджер добавляет домен,
 * клиент направляет DNS на нас, «Проверить» убеждается в этом, выпускает
 * сертификат и подключает домен — сайт открывается по обоим адресам.
 */
export function useConnectClientDomain(client: Client): ConnectClientDomainController {
  const { domains, target, isLoading, error, reload } = useClientDomains(client.id);
  const { user } = useSession();
  const canEdit = canManageClientModules(user?.roleKey);
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const add = useCallback(
    async (raw: string, withWww: boolean) => {
      setBusy("add");
      setActionError(null);
      const created = await clientDomainApi.create(client.id, raw.trim());
      if (!created.ok) {
        setBusy(null);
        setActionError(domainError(created.error));
        return false;
      }
      const added = [created.data];
      if (withWww && isApexDomain(created.data.hostname)) {
        const www = await clientDomainApi.create(client.id, `www.${created.data.hostname}`);
        // www уже добавлен раньше — не ошибка для менеджера.
        if (www.ok) added.push(www.data);
      }
      // DNS часто уже настроен: проверяем сразу, чтобы не заставлять жать кнопку.
      // Проверяем по очереди: второй домен попадёт в ту же задачу агента или в следующую.
      for (const d of added) {
        const checked = await clientDomainApi.check(client.id, d.id);
        if (!checked.ok && checked.error.message !== "NO_INSTALLATION") setActionError(domainError(checked.error));
      }
      setBusy(null);
      await reload();
      return true;
    },
    [client.id, reload],
  );

  const run = useCallback(
    async (d: ClientDomain, action: () => Promise<Result<unknown>>) => {
      setBusy(d.id);
      setActionError(null);
      const result = await action();
      setBusy(null);
      if (!result.ok) setActionError(domainError(result.error));
      await reload();
    },
    [reload],
  );

  const check = useCallback((d: ClientDomain) => run(d, () => clientDomainApi.check(client.id, d.id)), [client.id, run]);

  const makePrimary = useCallback(
    (d: ClientDomain) => run(d, () => clientDomainApi.makePrimary(client.id, d.id)),
    [client.id, run],
  );

  const remove = useCallback(
    async (d: ClientDomain) => {
      if (!window.confirm(`Отключить ${d.hostname}? Сайт по этому адресу перестанет открываться, на адресе SellUp он останется.`)) return;
      await run(d, () => clientDomainApi.remove(client.id, d.id));
    },
    [client.id, run],
  );

  return { domains, target, isLoading, error, canEdit, busy, actionError, add, check, makePrimary, remove };
}
