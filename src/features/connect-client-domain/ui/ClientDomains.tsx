import { AlertTriangle, CheckCircle2, ExternalLink, Globe, Loader2, RefreshCw, Star, Trash2 } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { domainStage, isApexDomain, type ClientDomain, type DomainDnsTarget, type DomainStage } from "@/entities/client-domain";
import type { ConnectClientDomainController } from "../model/useConnectClientDomain";

const CARD = "bg-surface border border-ink-200 rounded-xl p-5";
const BUTTON =
  "inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-ink-200 text-ink-700 hover:border-brand-300 hover:text-brand-600 disabled:opacity-50 disabled:pointer-events-none transition-colors";
const PRIMARY =
  "inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg text-white bg-brand-500 hover:bg-brand-600 disabled:opacity-50 disabled:pointer-events-none transition-colors";

const STAGE: Record<DomainStage, { label: string; className: string }> = {
  waitingDns: { label: "Ждёт настройки DNS", className: "bg-ink-100 text-ink-600" },
  dnsWrong: { label: "DNS не указывает на нас", className: "bg-amber-50 text-amber-700" },
  connecting: { label: "Подключается", className: "bg-sky-50 text-sky-700" },
  working: { label: "Работает", className: "bg-emerald-50 text-emerald-700" },
  sslFailed: { label: "Сертификат не выпущен", className: "bg-red-50 text-red-700" },
  recheck: { label: "Нажмите «Проверить»", className: "bg-amber-50 text-amber-700" },
};

const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("ru-RU", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/**
 * Свой домен клиента: сайт с apple.sellup-system.online открывается и на
 * apple.com. Клиент направляет DNS на нас, «Проверить» выпускает сертификат
 * и подключает домен; адрес на домене SellUp продолжает работать.
 */
export function ClientDomains({ controller: c }: { controller: ConnectClientDomainController }) {
  if (c.isLoading) {
    return (
      <div className={`${CARD} flex items-center gap-2 text-xs text-ink-400`}>
        <Loader2 size={14} className="animate-spin" /> Загружаем домены…
      </div>
    );
  }
  if (c.error) return <div className={`${CARD} text-xs text-red-600`}>{c.error}</div>;

  return (
    <div className={CARD}>
      <h2 className="flex items-center gap-2 text-sm font-semibold text-ink-900">
        <Globe size={15} className="text-ink-400" />
        Свой домен
      </h2>
      <p className="mt-1 text-xs text-ink-500">
        Сайт будет открываться и по домену клиента. Адрес на домене SellUp продолжит работать.
      </p>

      {c.domains.length > 0 && (
        <ul className="mt-4 divide-y divide-ink-100 rounded-lg border border-ink-200">
          {c.domains.map((d) => (
            <DomainRow key={d.id} d={d} c={c} />
          ))}
        </ul>
      )}

      {c.canEdit && <AddDomain c={c} />}
      {c.actionError && <Notice tone="error">{c.actionError}</Notice>}
      <DnsHelp target={c.target} domains={c.domains} />
    </div>
  );
}

function DomainRow({ d, c }: { d: ClientDomain; c: ConnectClientDomainController }) {
  const stage = domainStage(d);
  const status = STAGE[stage];
  const busy = c.busy === d.id;
  const working = stage === "working";

  return (
    <li className="px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          {working ? (
            <a
              href={`https://${d.hostname}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 truncate text-sm font-medium text-brand-600 hover:text-brand-700"
            >
              {d.hostname}
              <ExternalLink size={12} />
            </a>
          ) : (
            <span className="truncate text-sm font-medium text-ink-800">{d.hostname}</span>
          )}
          <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${status.className}`}>
            {stage === "connecting" && <Loader2 size={11} className="animate-spin" />}
            {working && <CheckCircle2 size={11} />}
            {status.label}
          </span>
          {d.isPrimary && (
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-medium text-brand-700">
              <Star size={11} /> Основной
            </span>
          )}
        </div>

        {c.canEdit && (
          <div className="flex flex-wrap items-center gap-2">
            {!working && (
              <button className={BUTTON} disabled={!!c.busy || stage === "connecting"} onClick={() => void c.check(d)}>
                {busy ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
                Проверить
              </button>
            )}
            {!d.isPrimary && (
              <button
                className={BUTTON}
                disabled={!!c.busy}
                title="Основной адрес сайта: на него ведут канонические ссылки и карта сайта"
                onClick={() => void c.makePrimary(d)}
              >
                <Star size={13} />
                Сделать основным
              </button>
            )}
            <button className={BUTTON} disabled={!!c.busy} onClick={() => void c.remove(d)} aria-label={`Отключить ${d.hostname}`}>
              <Trash2 size={13} />
            </button>
          </div>
        )}
      </div>

      <StageHint d={d} stage={stage} />
    </li>
  );
}

/** Что делать дальше — под строкой домена. */
function StageHint({ d, stage }: { d: ClientDomain; stage: DomainStage }) {
  const checked = d.checkedAt ? ` Проверено ${dateTime(d.checkedAt)}.` : "";
  switch (stage) {
    case "waitingDns":
      return <p className="mt-1.5 text-xs text-ink-500">Настройте DNS по инструкции ниже и нажмите «Проверить».</p>;
    case "dnsWrong":
      return (
        <p className="mt-1.5 text-xs text-amber-700">
          {d.lastError ?? "Домен пока не указывает на сервер SellUp."}
          {checked} Новая запись DNS расходится от нескольких минут до суток.
        </p>
      );
    case "connecting":
      return <p className="mt-1.5 text-xs text-ink-500">DNS в порядке. Выпускаем сертификат и подключаем домен — обычно до пары минут.</p>;
    case "sslFailed":
      return (
        <div className="mt-1.5 text-xs text-red-700">
          Не удалось выпустить сертификат. Сайт по адресу SellUp работает как раньше. Проверьте DNS (в том числе AAAA-записи —
          их быть не должно, если они не наши) и нажмите «Проверить».
          {d.lastError && (
            <details className="mt-1">
              <summary className="cursor-pointer text-red-600">Подробности</summary>
              <pre className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap rounded bg-red-50 p-2 text-[11px] text-red-800">{d.lastError}</pre>
            </details>
          )}
        </div>
      );
    case "recheck":
      return <p className="mt-1.5 text-xs text-amber-700">DNS в порядке, но подключение не запустилось — сервер был занят. Нажмите «Проверить».</p>;
    default:
      return null;
  }
}

function AddDomain({ c }: { c: ConnectClientDomainController }) {
  const [value, setValue] = useState("");
  const [withWww, setWithWww] = useState(true);
  const host = value.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/[/?#].*$/, "").replace(/\.$/, "");
  const apex = host.includes(".") && isApexDomain(host);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!host) return;
    if (await c.add(value, apex && withWww)) setValue("");
  };

  return (
    <form onSubmit={(e) => void submit(e)} className="mt-4 flex flex-wrap items-center gap-3">
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="apple.com"
        className="w-64 rounded-lg border border-ink-200 bg-surface px-3 py-1.5 text-sm text-ink-900 placeholder:text-ink-400 focus:border-brand-400 focus:outline-none"
      />
      {apex && (
        <label className="flex items-center gap-1.5 text-xs text-ink-600">
          <input type="checkbox" checked={withWww} onChange={(e) => setWithWww(e.target.checked)} />и www.{host}
        </label>
      )}
      <button type="submit" className={PRIMARY} disabled={!host || !!c.busy}>
        {c.busy === "add" && <Loader2 size={13} className="animate-spin" />}
        Добавить домен
      </button>
    </form>
  );
}

/** Какие записи создать у регистратора — с адресами этого клиента. */
function DnsHelp({ target, domains }: { target: DomainDnsTarget | null; domains: ClientDomain[] }) {
  if (!target) return null;
  const pending = domains.filter((d) => domainStage(d) !== "working");
  const shown = pending.length > 0 ? pending.map((d) => d.hostname) : ["apple.com", "www.apple.com"];
  const ip = target.ips.find((a) => a.includes(".")) ?? target.ips[0];

  return (
    <div className="mt-5 rounded-lg bg-ink-50 px-4 py-3 text-xs text-ink-600">
      <p className="font-medium text-ink-800">Что настроить у регистратора домена</p>
      <table className="mt-2 w-full text-left">
        <thead className="text-ink-400">
          <tr>
            <th className="py-1 pr-4 font-normal">Домен</th>
            <th className="py-1 pr-4 font-normal">Тип</th>
            <th className="py-1 font-normal">Значение</th>
          </tr>
        </thead>
        <tbody className="font-mono text-ink-800">
          {shown.map((h) =>
            isApexDomain(h) || !target.host ? (
              <tr key={h}>
                <td className="py-1 pr-4">{h}</td>
                <td className="py-1 pr-4">A</td>
                <td className="py-1">{ip ?? "—"}</td>
              </tr>
            ) : (
              <tr key={h}>
                <td className="py-1 pr-4">{h}</td>
                <td className="py-1 pr-4">CNAME</td>
                <td className="py-1">{target.host}</td>
              </tr>
            ),
          )}
        </tbody>
      </table>
      <ul className="mt-2 list-disc space-y-0.5 pl-4">
        <li>Старые A/AAAA-записи этих имён удалите — иначе часть посетителей попадёт на старый сайт, а сертификат не выпустится.</li>
        <li>Для поддомена вместо CNAME можно поставить A-запись на {ip ?? "тот же IP"}.</li>
        <li>В Cloudflare выключите проксирование (серое облако) хотя бы до подключения.</li>
        <li>Почту (MX-записи) не трогайте — она продолжит работать.</li>
      </ul>
    </div>
  );
}

function Notice({ children, tone = "warning" }: { children: ReactNode; tone?: "warning" | "error" }) {
  const cls = tone === "error" ? "bg-red-50 text-red-700 border-red-100" : "bg-amber-50 text-amber-800 border-amber-100";
  return (
    <div className={`mt-4 flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${cls}`}>
      <AlertTriangle size={13} className="mt-0.5 flex-shrink-0" />
      <span>{children}</span>
    </div>
  );
}
