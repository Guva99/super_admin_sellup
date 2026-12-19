import { AlertTriangle, ChevronDown, ExternalLink, FileArchive, Loader2, RotateCcw, Upload, Undo2 } from "lucide-react";
import { useRef, useState, type DragEvent, type ReactNode } from "react";
import { isBundleChecking, isBundlePublishable, isDeployRunning, type SiteBundle, type SiteBundleStatus } from "@/entities/client-site";
import { formatBytes } from "@/shared/lib";
import type { ConnectClientSiteController } from "../model/useConnectClientSite";

const CARD = "bg-surface border border-ink-200 rounded-xl p-5";
const BUTTON =
  "inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-ink-200 text-ink-700 hover:border-brand-300 hover:text-brand-600 disabled:opacity-50 disabled:pointer-events-none transition-colors";
const PRIMARY =
  "inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg text-white bg-brand-500 hover:bg-brand-600 disabled:opacity-50 disabled:pointer-events-none transition-colors";

const STATUS: Record<SiteBundleStatus, { label: string; className: string }> = {
  uploaded: { label: "Проверяется", className: "bg-amber-50 text-amber-700" },
  validating: { label: "Проверяется", className: "bg-amber-50 text-amber-700" },
  rejected: { label: "Не прошёл проверку", className: "bg-red-50 text-red-700" },
  ready: { label: "Готов к публикации", className: "bg-sky-50 text-sky-700" },
  deploying: { label: "Публикуется", className: "bg-amber-50 text-amber-700" },
  live: { label: "На сайте", className: "bg-emerald-50 text-emerald-700" },
  superseded: { label: "Была на сайте", className: "bg-ink-100 text-ink-600" },
  failed: { label: "Ошибка публикации", className: "bg-red-50 text-red-700" },
};

const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("ru-RU", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

const stripScheme = (url: string) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");

const bundleById = (bundles: SiteBundle[], id: string | null | undefined) =>
  id ? (bundles.find((b) => b.id === id) ?? null) : null;

/**
 * Свой сайт клиента: готовая сборка (лендинг от другого разработчика,
 * экспорт Tilda, Vite/Astro и т. п.) вместо витрины SellUp на адресе
 * магазина.
 */
export function ClientSite({ controller: c }: { controller: ConnectClientSiteController }) {
  if (c.isLoading) {
    return (
      <div className={`${CARD} flex items-center gap-2 text-xs text-ink-400`}>
        <Loader2 size={14} className="animate-spin" /> Загружаем сайт клиента…
      </div>
    );
  }
  if (c.error || !c.site) {
    return <div className={`${CARD} text-xs text-red-600`}>{c.error ?? "Не удалось загрузить сайт клиента"}</div>;
  }

  return (
    <div className="space-y-5">
      <SiteSummary c={c} />
      {c.canEdit && <UploadZone c={c} />}
      <Versions c={c} />
    </div>
  );
}

/** Что сейчас на адресе сайта и что с ним происходит. */
function SiteSummary({ c }: { c: ConnectClientSiteController }) {
  const site = c.site!;
  const running = isDeployRunning(site);
  const deployFailed = site.deploy?.status === "FAILED";
  const custom = site.liveMode !== "builder";

  let headline: string;
  if (running) {
    headline = c.deployingBundle
      ? `Публикуем версию ${c.deployingBundle.version}…`
      : site.deploy?.mode === "builder"
        ? "Возвращаем витрину SellUp…"
        : "Публикуем…";
  } else if (custom) {
    headline = c.liveBundle ? `Свой сайт — версия ${c.liveBundle.version}` : "Свой сайт";
    const base = c.liveBundle?.kind === "articles" ? bundleById(site.bundles, c.liveBundle.baseBundleId) : null;
    if (base) headline += ` (загрузка v${base.version} со статьями)`;
  } else {
    headline = "Витрина SellUp";
  }

  return (
    <div className={CARD}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-ink-900">Сайт клиента</h2>
          <p className="mt-2 flex items-center gap-2 text-base font-medium text-ink-800">
            {running && <Loader2 size={15} className="animate-spin text-amber-500" />}
            {headline}
          </p>
          <p className="mt-1 text-xs text-ink-500">
            {custom
              ? c.liveBundle?.activatedAt
                ? `Опубликована ${dateTime(c.liveBundle.activatedAt)}. Вместо витрины на адресе магазина открывается загруженный сайт.`
                : "Вместо витрины на адресе магазина открывается загруженный сайт."
              : "На адресе магазина — витрина SellUp. Загрузите готовую сборку сайта, чтобы показать её вместо витрины."}
          </p>
          {c.siteUrl && (
            <a
              href={c.siteUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-brand-600 hover:text-brand-700"
            >
              {stripScheme(c.siteUrl)}
              <ExternalLink size={12} />
            </a>
          )}
        </div>

        {c.canEdit && custom && (
          <div className="flex flex-col items-end gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <button className={BUTTON} disabled={!!c.busy || running} onClick={() => void c.revert()}>
                {c.busy === "revert" ? <Loader2 size={13} className="animate-spin" /> : <RotateCcw size={13} />}
                Откатить на прошлую версию
              </button>
              <button className={BUTTON} disabled={!!c.busy || running} onClick={() => void c.backToBuilder()}>
                {c.busy === "builder" ? <Loader2 size={13} className="animate-spin" /> : <Undo2 size={13} />}
                Вернуть витрину SellUp
              </button>
            </div>
            {c.liveBundle?.kind === "articles" && (
              <p className="text-[11px] text-ink-400">Откат идёт к прошлой загрузке, статьи сохраняются.</p>
            )}
          </div>
        )}
      </div>

      {!c.hasInstallation && (
        <Notice>
          У клиента ещё нет работающей установки — сайт некуда выложить. Создайте её на вкладке «Подключение».
        </Notice>
      )}
      {deployFailed && site.deploy?.error && (
        <Notice tone="error">Публикация не удалась: {site.deploy.error}. На сайте осталась предыдущая версия.</Notice>
      )}
      {!deployFailed && site.error && <Notice tone="error">{site.error}</Notice>}
      {c.actionError && <Notice tone="error">{c.actionError}</Notice>}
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

/** Загрузка архива: перетащить или выбрать. */
function UploadZone({ c }: { c: ConnectClientSiteController }) {
  const input = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const disabled = !c.hasInstallation || !!c.upload;

  const take = (files: FileList | null) => {
    const file = files?.[0];
    if (file) void c.uploadArchive(file);
  };
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDrag(false);
    if (!disabled) take(e.dataTransfer.files);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setDrag(true);
      }}
      onDragLeave={() => setDrag(false)}
      onDrop={onDrop}
      className={`rounded-xl border-2 border-dashed p-5 transition-colors ${
        drag ? "border-brand-400 bg-brand-50" : "border-ink-200 bg-surface"
      } ${disabled && !c.upload ? "opacity-60" : ""}`}
    >
      <input
        ref={input}
        type="file"
        accept=".zip,application/zip"
        className="hidden"
        onChange={(e) => {
          take(e.target.files);
          e.target.value = "";
        }}
      />
      {c.upload ? (
        <div>
          <div className="flex items-center justify-between gap-3 text-xs text-ink-600">
            <span className="flex min-w-0 items-center gap-2">
              <FileArchive size={14} className="flex-shrink-0 text-ink-400" />
              <span className="truncate">{c.upload.fileName}</span>
            </span>
            <span className="font-mono">{Math.round(c.upload.progress * 100)}%</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink-100">
            <div className="h-full bg-brand-500 transition-[width]" style={{ width: `${c.upload.progress * 100}%` }} />
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0 text-xs text-ink-500">
            <p className="text-sm font-medium text-ink-800">Загрузить сайт</p>
            <p className="mt-1">
              Zip с готовой сборкой: <span className="font-mono">index.html</span> в корне архива или в одной папке,
              рядом — стили, скрипты, картинки. До 100 МБ. Серверного кода (PHP, Node) быть не должно.
            </p>
            <p className="mt-1 text-ink-400">
              После загрузки архив проверяется — обычно несколько секунд. Сайт меняется только по кнопке «Опубликовать».
            </p>
          </div>
          <button className={PRIMARY} disabled={disabled} onClick={() => input.current?.click()}>
            <Upload size={13} />
            Выбрать архив
          </button>
        </div>
      )}
    </div>
  );
}

/** Загруженные версии: проверка, публикация, отчёт. */
function Versions({ c }: { c: ConnectClientSiteController }) {
  const bundles = c.site!.bundles;
  if (bundles.length === 0) {
    return <p className="px-1 text-xs text-ink-400">Версий пока нет.</p>;
  }
  return (
    <div className={`${CARD} p-0 overflow-hidden`}>
      <h3 className="px-5 pt-4 pb-3 text-sm font-semibold text-ink-900">Версии</h3>
      <ul className="divide-y divide-ink-100 border-t border-ink-100">
        {bundles.map((b) => (
          <VersionRow key={b.id} bundle={b} c={c} />
        ))}
      </ul>
    </div>
  );
}

function VersionRow({ bundle: b, c }: { bundle: SiteBundle; c: ConnectClientSiteController }) {
  const [open, setOpen] = useState(b.status === "rejected");
  const site = c.site!;
  const running = isDeployRunning(site);
  const liveBundle = site.liveMode !== "builder" ? bundleById(site.bundles, site.liveBundleId) : null;
  // Загрузка со статьями сама на сайт не попадает — туда идёт выпуск,
  // собранный из неё; она «на сайте», пока на сайте её выпуск.
  const isLive = !!liveBundle && (liveBundle.id === b.id || (b.kind === "upload" && liveBundle.baseBundleId === b.id));
  const status = isLive ? STATUS.live : b.status === "live" ? STATUS.superseded : STATUS[b.status];
  const errors = b.report.filter((i) => i.severity === "error");
  const notes = b.report.filter((i) => i.severity === "warning");
  // Справки (сколько статей пришло) видны сразу, не под раскрывашкой.
  const infos = b.report.filter((i) => i.severity === "info");
  const base = b.kind === "articles" ? bundleById(site.bundles, b.baseBundleId) : null;
  // Публикуют загрузки; выпуск статей бэкенд всё равно пересобрал бы из его загрузки.
  const canPublish = c.canEdit && c.hasInstallation && b.kind === "upload" && isBundlePublishable(b) && !isLive;

  return (
    <li className="px-5 py-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <span className="w-10 font-mono text-xs font-semibold text-ink-800">v{b.version}</span>
        <span
          className={`rounded px-1.5 py-0.5 text-[11px] ${b.kind === "articles" ? "bg-brand-50 text-brand-700" : "bg-ink-100 text-ink-600"}`}
          title={b.kind === "articles" ? "Выпуск, собранный SellUp из загруженного архива" : "Архив, который загрузили"}
        >
          {b.kind === "articles" ? (base?.editable ? "Выпуск сайта" : "Статьи") : "Загрузка"}
        </span>
        <span className={`flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium ${status.className}`}>
          {(isBundleChecking(b) || (running && site.deploy?.bundleId === b.id)) && <Loader2 size={11} className="animate-spin" />}
          {running && site.deploy?.bundleId === b.id ? "Публикуется" : status.label}
        </span>
        <span className="text-[11px] text-ink-500">{dateTime(b.createdAt)}</span>
        <span className="text-[11px] text-ink-500">
          {formatBytes(b.sizeBytes)}
          {b.fileCount > 0 && ` · ${b.fileCount} файлов`}
        </span>
        <span className="text-[11px] text-ink-400">
          {b.kind === "articles" ? (base ? `из загрузки v${base.version}` : "из загрузки") : b.uploadedVia === "operator" ? "менеджер SellUp" : "клиент"}
        </span>
        {b.spa && <span className="text-[11px] text-ink-400">SPA</span>}

        <div className="ml-auto flex items-center gap-2">
          {errors.length + notes.length > 0 && (
            <button
              onClick={() => setOpen((v) => !v)}
              className="inline-flex items-center gap-1 text-[11px] text-ink-500 hover:text-ink-700"
            >
              {errors.length > 0 ? `Ошибки: ${errors.length}` : `Замечания: ${notes.length}`}
              <ChevronDown size={12} className={`transition-transform ${open ? "rotate-180" : ""}`} />
            </button>
          )}
          {canPublish && (
            <button className={PRIMARY} disabled={!!c.busy || running} onClick={() => void c.publish(b)}>
              {c.busy === b.id && <Loader2 size={13} className="animate-spin" />}
              {b.status === "ready" ? "Опубликовать" : "Опубликовать снова"}
            </button>
          )}
        </div>
      </div>

      {b.kind === "upload" && !b.purged && ["ready", "live", "superseded"].includes(b.status) && (
        <p className="mt-2 text-xs text-ink-600">
          {b.editable
            ? "Готово для ИИ Конструктора. Включите «Свой сайт» и Advanced Builder, затем откройте сборку в ERP."
            : "Только статический сайт. Для редактирования добавьте editor версии 1 в sellup.json и разметьте HTML атрибутами data-sellup-block и data-sellup-edit."}
        </p>
      )}
      {b.purged && <p className="mt-1 text-[11px] text-ink-400">Архив больше не хранится — загрузите его заново.</p>}
      {b.error && b.status === "failed" && <p className="mt-1 text-[11px] text-red-600">{b.error}</p>}

      {infos.map((issue, i) => (
        <p key={i} className="mt-1 text-[11px] text-ink-600">
          {issue.reason}
        </p>
      ))}

      {open && errors.length + notes.length > 0 && (
        <ul className="mt-2 space-y-1 rounded-lg bg-ink-50 px-3 py-2">
          {[...errors, ...notes].map((issue, i) => (
            <li key={i} className="flex gap-2 text-[11px]">
              <span className={issue.severity === "error" ? "text-red-600" : "text-amber-700"}>
                {issue.severity === "error" ? "Ошибка" : "Замечание"}
              </span>
              {issue.path && <span className="font-mono text-ink-500 break-all">{issue.path}</span>}
              <span className="text-ink-700">{issue.reason}</span>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}
