import { useState } from "react";
import { Link } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import { formatDateTimeMoscow } from "@/shared/lib";
import { useZipProposals } from "../model/useZipProposals";

const button = "rounded-lg border border-ink-200 bg-surface px-3 py-2 text-xs font-medium text-ink-800 hover:bg-ink-50 disabled:opacity-50";
const previewPolicy = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; form-action 'none'; base-uri 'none'">`;

export function ZipProposals({ path }: { path: string }) {
  const c = useZipProposals(path);
  const disabled = c.busy || c.waiting;
  const [width, setWidth] = useState(0);
  const design = c.review?.proposal.design;
  return (
    <section className="space-y-3 border-t border-ink-100 p-5 text-sm" aria-busy={disabled}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">Предложения из чата</h3>
        <button type="button" className={button + " flex items-center gap-1"} disabled={disabled} onClick={c.reload}>
          <RefreshCw size={13} /> Обновить
        </button>
      </div>
      {c.message && <p role="status" className="text-ink-700">{c.message}
        {c.bundleVersion && <Link className="ml-1 font-medium text-brand-600 underline" to={path.replace(/mcp-connections$/, "site")}>Открыть сборки сайта</Link>}
      </p>}
      {c.error && <p role="alert" className="text-red-600">{c.error}</p>}
      {c.waiting ? <p role="status">Загружаем варианты…</p> : !c.items.length && !c.error && (
        <p className="text-xs text-ink-500">Здесь появятся варианты правок для сравнения с черновиком.</p>
      )}
      <div className="flex flex-wrap gap-2">
        {c.items.map((item) => (
          <button key={item.id} type="button" disabled={disabled} aria-pressed={item.id === c.id} onClick={() => c.select(item.id)}
            className={button + " break-all text-left aria-pressed:border-brand-500 aria-pressed:bg-brand-50"}>
            {item.design && <span className="mr-2 font-semibold text-brand-600">HTML / CSS</span>}{item.pageId} · {item.name}
            <span className="mt-1 block font-normal text-ink-500">До {formatDateTimeMoscow(item.expiresAt)}</span>
          </button>
        ))}
      </div>
      {c.review && (
        <>
          {design && (
            <div className="space-y-1 rounded-lg bg-ink-50 p-3 text-xs leading-relaxed text-ink-700">
              <h4 className="text-sm font-semibold">Новая версия дизайна</h4>
              <p>Замены применяются по порядку к исходному ZIP. Предпросмотр учитывает опубликованные значения полей. Проверьте общие стили на нескольких страницах.</p>
              {c.review.draftCopied && <p>Текущий черновик редактора будет перенесён отдельно. В предпросмотр он не входит.</p>}
              <p>Вернуть прежнюю версию можно на вкладке «Сайт». После публикации нового ZIP создайте новое подключение MCP.</p>
            </div>
          )}
          {c.review.changes.map((item) => (
            <div key={item.key} className="space-y-2 rounded-lg border border-ink-200 p-3">
              <code className="break-all text-xs text-ink-600">{item.key}</code>
              <div className="grid gap-3 sm:grid-cols-2">
                {[item.before, item.after].map((value, index) => (
                  <div key={index} className="min-w-0">
                    <p className="text-xs font-medium text-ink-500">{index ? "Предложение" : "Сейчас"}</p>
                    {design
                      ? <pre dir="ltr" className="mt-1 max-h-64 overflow-auto whitespace-pre-wrap break-all rounded bg-ink-50 p-2 text-xs">{value || (index ? "Удалить фрагмент" : "Новый файл")}</pre>
                      : <p className="mt-1 max-h-52 overflow-auto whitespace-pre-wrap break-words">{value || "Пусто"}</p>}
                  </div>
                ))}
              </div>
            </div>
          ))}
          <h4 className="text-xs font-medium">{design ? "Страницы для проверки" : "Затронутые страницы"} · {c.review.pages.length}</h4>
          <div className="flex max-h-48 flex-wrap gap-2 overflow-auto">
            {c.review.pages.map((item) => (
              <button type="button" className={button + " break-all aria-pressed:border-brand-500"} key={item.pageId}
                aria-pressed={c.page === item.pageId} disabled={disabled} onClick={() => void c.show(item.pageId)}>
                {item.title && item.title + " · "}{item.file}
              </button>
            ))}
          </div>
          <p className="text-xs text-ink-500">Нажмите на страницу для просмотра. Скрипты и внешние ресурсы в предпросмотре отключены.</p>
          {c.preview && (
            <div className="min-w-0 space-y-2">
              <div role="group" aria-label="Ширина предпросмотра" className="flex flex-wrap gap-2">
                {[0, 390, 1440].map((size, index) => (
                  <button type="button" key={size} className={button + " aria-pressed:border-brand-500 aria-pressed:bg-brand-50"}
                    aria-pressed={width === size} onClick={() => setWidth(size)}>
                    {["По ширине", "Телефон · 390", "Компьютер · 1440"][index]}
                  </button>
                ))}
              </div>
              <div className="max-w-full overflow-auto rounded-lg border border-ink-200 bg-ink-50">
                <iframe title="Предпросмотр варианта ZIP" className="mx-auto block h-[65vh] min-h-96 max-w-none bg-white"
                  style={{ width: width || "100%" }} sandbox="" referrerPolicy="no-referrer" srcDoc={"<!doctype html>" + previewPolicy + c.preview} />
              </div>
            </div>
          )}
        </>
      )}
      {c.current && (
        <div className="flex flex-wrap gap-2">
          {c.review && <button type="button" disabled={disabled} onClick={() => void c.decide("accept")}
            className="rounded-lg bg-brand-600 px-3 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-50">
            {design ? "Сохранить отдельную сборку ZIP" : "Принять в черновик"}
          </button>}
          <button type="button" className={button} disabled={disabled} onClick={() => void c.decide("reject")}>Отклонить</button>
        </div>
      )}
    </section>
  );
}
