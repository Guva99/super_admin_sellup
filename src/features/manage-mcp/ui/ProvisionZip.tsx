import { formatDateTimeMoscow } from "@/shared/lib";
import type { useProvisionZip } from "../model/useProvisionZip";

const input = "mt-1 block w-full rounded-lg border border-ink-200 bg-surface px-3 py-2";

export function ProvisionZip({ controller: c }: { controller: ReturnType<typeof useProvisionZip> }) {
  return (
    <section className="max-w-3xl space-y-4 rounded-xl border border-ink-200 bg-surface p-5 text-sm text-ink-900">
      <h2 className="font-semibold">ChatGPT для сайта из ZIP</h2>
      {c.issued ? (
        <div className="space-y-3" role="status">
          <p>Подключение «{c.issued.name}» доступно до {formatDateTimeMoscow(c.issued.expiresAt)}.</p>
          <p>{c.issued.operator
            ? "Откройте админку клиента под своей служебной учётной записью и активируйте подключение в разделе ChatGPT."
            : "Передайте владельцу ссылку на ERP. После личного входа он активирует подключение и получит секрет один раз."}</p>
          <a className="block select-all break-all text-brand-600 underline" href={c.issued.url} target="_blank" rel="noreferrer">{c.issued.url}</a>
          <button type="button" className="rounded-lg border border-ink-200 px-3 py-2" onClick={c.reset}>Создать ещё</button>
        </div>
      ) : (
        <form onSubmit={(event) => { event.preventDefault(); void c.provision(); }}>
          <fieldset disabled={c.busy} className="min-w-0 space-y-4">
            <p className="text-ink-600">Владелец сможет менять страницы и оформление сайта через ChatGPT. Активация и управление доступом проходят в ERP.</p>
            <label className="block">Название подключения
              <input required maxLength={80} className={input} value={c.name} onChange={(e) => c.setName(e.target.value)} />
            </label>
            <label className="block">Адрес возврата из ChatGPT
              <input required type="url" maxLength={2048} className={input} value={c.redirectUri} onChange={(e) => c.setRedirectUri(e.target.value)} />
            </label>
            <label className="flex items-start gap-2">
              <input type="checkbox" className="mt-1" checked={c.release} onChange={(e) => c.setRelease(e.target.checked)} />
              Разрешить включить публикацию и откат с подтверждением в ChatGPT
            </label>
            {c.allowOperator && (
              <label className="flex items-start gap-2">
                <input type="checkbox" className="mt-1" checked={c.operator} onChange={(e) => c.setOperator(e.target.checked)} />
                Только для моего служебного входа в ERP
              </label>
            )}
            {c.error && <p role="alert" className="text-red-600">{c.error}</p>}
            <button type="submit" className="rounded-lg bg-brand-600 px-4 py-2 text-white disabled:opacity-50" disabled={c.busy || !c.name.trim()}>
              {c.busy ? "Создаём…" : "Создать подключение"}
            </button>
          </fieldset>
        </form>
      )}
    </section>
  );
}
