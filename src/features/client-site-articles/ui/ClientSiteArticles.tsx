import { AlertTriangle, Loader2, RefreshCw } from "lucide-react";
import type { ReactNode } from "react";
import type { SiteArticlesRelease } from "@/entities/client-site";
import { formatDateTimeMoscow } from "@/shared/lib";
import type { ClientSiteArticlesController } from "../model/useClientSiteArticlesBlock";

const CARD = "bg-surface border border-ink-200 rounded-xl p-5";
const BUTTON =
  "inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-ink-200 text-ink-700 hover:border-brand-300 hover:text-brand-600 disabled:opacity-50 disabled:pointer-events-none transition-colors";

const RELEASE: Record<SiteArticlesRelease["status"], { label: string; className: string }> = {
  none: { label: "Выпуска нет", className: "bg-ink-100 text-ink-600" },
  building: { label: "Собирается", className: "bg-amber-50 text-amber-700" },
  live: { label: "На сайте", className: "bg-emerald-50 text-emerald-700" },
  error: { label: "Ошибка сборки", className: "bg-red-50 text-red-700" },
};

/**
 * Блок «Статьи» на вкладке «Сайт». Редактора здесь нет намеренно: статьи
 * пишет клиент в своей админке, войти туда — openAdmin (кнопку собирает
 * страница: фичи друг друга не импортируют).
 */
export function ClientSiteArticles({ controller: c, openAdmin }: { controller: ClientSiteArticlesController; openAdmin?: ReactNode }) {
  if (!c.visible || !c.summary) return null;
  const s = c.summary;
  const release = RELEASE[s.release.status];

  return (
    <div className={CARD}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-ink-900">Статьи</h2>
          <p className="mt-1 text-xs text-ink-500">
            Клиент пишет и публикует статьи в своей админке, SellUp вставляет опубликованные в шаблоны сайта и выкладывает
            его заново — примерно через полминуты после последней правки.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {openAdmin}
          {c.canRebuild && (
            <button
              className={BUTTON}
              disabled={c.isRebuilding || s.release.status === "building"}
              onClick={() => void c.rebuild()}
              title="Собрать и выложить статьи сейчас"
            >
              {c.isRebuilding ? <Loader2 size={13} className="animate-spin" /> : <RefreshCw size={13} />}
              Пересобрать статьи
            </button>
          )}
        </div>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Fact label="Опубликовано">{s.published}</Fact>
        <Fact label="Черновики">{s.drafts}</Fact>
        <Fact label="Последняя публикация">{s.lastPublishedAt ? formatDateTimeMoscow(s.lastPublishedAt) : "—"}</Fact>
        <Fact label="Выпуск">
          <span className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-medium ${release.className}`}>
            {s.release.status === "building" && <Loader2 size={11} className="animate-spin" />}
            {release.label}
          </span>
          {s.release.status === "live" && s.release.liveAt && (
            <span className="ml-2 text-[11px] text-ink-500">{formatDateTimeMoscow(s.release.liveAt)}</span>
          )}
        </Fact>
      </dl>

      {!s.enabled && (
        <Notice>Модуль «Статьи сайта» у клиента выключен — в его админке раздела нет. Он включится сам при следующей загрузке сайта.</Notice>
      )}
      {!s.siteSupportsArticles && (
        <Notice>В текущем сайте нет раздела статей: статьи сохранены, но на сайт не попадут, пока не опубликуют сборку с блоком articles.</Notice>
      )}
      {s.release.status === "error" && s.release.error && <Notice tone="error">Статьи не собрались: {s.release.error}</Notice>}
      {c.actionError && <Notice tone="error">{c.actionError}</Notice>}
    </div>
  );
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-[11px] text-ink-500">{label}</dt>
      <dd className="mt-1 text-sm font-medium text-ink-800">{children}</dd>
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
