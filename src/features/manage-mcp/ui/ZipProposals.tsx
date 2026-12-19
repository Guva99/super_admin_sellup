import { RefreshCw } from "lucide-react";
import { formatDateTimeMoscow } from "@/shared/lib";
import { useZipProposals } from "../model/useZipProposals";

const button = "rounded-lg border border-ink-200 bg-surface px-3 py-2 text-xs font-medium text-ink-800 hover:bg-ink-50 disabled:opacity-50";
const previewPolicy = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; form-action 'none'; base-uri 'none'">`;

export function ZipProposals({ path }: { path: string }) {
  const c = useZipProposals(path);
  const disabled = c.busy || c.waiting;
  return (
    <section className="space-y-3 border-t border-ink-100 p-5 text-sm" aria-busy={disabled}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">Предложения из чата</h3>
        <button type="button" className={button + " flex items-center gap-1"} disabled={disabled} onClick={c.reload}>
          <RefreshCw size={13} /> Обновить
        </button>
      </div>
      {c.message && <p role="status" className="text-ink-700">{c.message}</p>}
      {c.error && <p role="alert" className="text-red-600">{c.error}</p>}
      {c.waiting ? <p role="status">Загружаем варианты…</p> : !c.items.length && !c.error && (
        <p className="text-xs text-ink-500">Здесь появятся варианты правок для сравнения с черновиком.</p>
      )}
      <div className="flex flex-wrap gap-2">
        {c.items.map((item) => (
          <button key={item.id} type="button" disabled={disabled} aria-pressed={item.id === c.id} onClick={() => c.select(item.id)}
            className={button + " break-all text-left aria-pressed:border-brand-500 aria-pressed:bg-brand-50"}>
            {item.pageId} · {item.name}
            <span className="mt-1 block font-normal text-ink-500">До {formatDateTimeMoscow(item.expiresAt)}</span>
          </button>
        ))}
      </div>
      {c.review && (
        <>
          {c.review.changes.map((item) => (
            <div key={item.key} className="space-y-2 rounded-lg border border-ink-200 p-3">
              <code className="break-all text-xs text-ink-600">{item.key}</code>
              <div className="grid gap-3 sm:grid-cols-2">
                {[item.before, item.after].map((value, index) => (
                  <div key={index} className="min-w-0">
                    <p className="text-xs font-medium text-ink-500">{index ? "Предложение" : "Сейчас"}</p>
                    <p className="mt-1 max-h-52 overflow-auto whitespace-pre-wrap break-words">{value || "Пусто"}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
          <h4 className="text-xs font-medium">Затронутые страницы · {c.review.pages.length}</h4>
          <div className="flex max-h-48 flex-wrap gap-2 overflow-auto">
            {c.review.pages.map((item) => (
              <button type="button" className={button + " break-all aria-pressed:border-brand-500"} key={item.pageId}
                aria-pressed={c.page === item.pageId} disabled={disabled} onClick={() => void c.show(item.pageId)}>
                {item.title} · {item.file}
              </button>
            ))}
          </div>
          <p className="text-xs text-ink-500">Нажмите на страницу для просмотра. Скрипты и внешние ресурсы в предпросмотре отключены.</p>
          {c.preview && <iframe title="Предпросмотр варианта ZIP" className="h-[480px] w-full rounded-lg border border-ink-200 bg-white"
            sandbox="" referrerPolicy="no-referrer" srcDoc={"<!doctype html>" + previewPolicy + c.preview} />}
        </>
      )}
      {c.current && (
        <div className="flex flex-wrap gap-2">
          {c.review && <button type="button" disabled={disabled} onClick={() => void c.decide("accept")}
            className="rounded-lg bg-brand-600 px-3 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-50">
            Принять в черновик
          </button>}
          <button type="button" className={button} disabled={disabled} onClick={() => void c.decide("reject")}>Отклонить</button>
        </div>
      )}
    </section>
  );
}
