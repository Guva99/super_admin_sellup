import { ZipProposals } from "./ZipProposals";
import { Copy, Plus, Plug, RefreshCw } from "lucide-react";
import { formatDateTimeMoscow } from "@/shared/lib";
import { permissionName, permissions, scopes, type useMcp } from "../model/useMcp";

const primary = "inline-flex items-center justify-center gap-1.5 rounded-lg bg-brand-600 px-3 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-50";
const secondary = "inline-flex items-center gap-1.5 rounded-lg border border-ink-200 px-3 py-2 text-xs font-medium text-ink-700 hover:bg-ink-50 disabled:opacity-50";

const unavailable = {
  unsupported: ["Не удалось определить сайт", "Проверьте адреса сайта и админки во вкладке «Подключение». Для проекта из ZIP проверьте выпуск во вкладке «Сайт»."],
  zip_pending: ["Сборка ZIP недоступна", "Проверьте во вкладке «Сайт», что выпуск завершён и архив доступен. Затем обновите данные."],
  inactive: ["Доступ к магазину приостановлен", "Проверьте статус магазина и срок подписки во вкладке «Биллинг»."],
  unconfigured: ["MCP для магазина не настроен", "Администратору сервера нужно сверить адреса сайта и ERP и включить MCP для этой установки. Повторно привязывать магазин не нужно."],
  unlinked: ["Учётная запись не привязана", "Войдите под связанной учётной записью Console или попросите владельца проверить привязку к администратору ERP."],
};

export function McpPanel({ controller: c }: { controller: ReturnType<typeof useMcp> }) {
  const zipKeys = c.list.filter((item) => item.scopes[0]?.startsWith("site:zip:"));
  const otherKeys = c.list.filter((item) => !item.scopes[0]?.startsWith("site:zip:") &&
    item.scopes.some((scope) => scope.startsWith("site:")) === c.site &&
    (c.project || !c.site || item.scopes[0]?.split(":").length === 3));
  const showArchive = !c.project && !c.site && zipKeys.length > 0;
  function copyField(label: string, value: string) {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <code className="min-w-0 flex-1 basis-48 select-all break-all text-xs text-ink-800">{value}</code>
        <button type="button" className={secondary} onClick={() => c.copy(value, label)}>
          <Copy size={13} />{c.copied === label ? "Скопировано" : label}
        </button>
      </div>
    );
  }
  if (c.project && (c.loading || (c.state !== "ready" && c.state !== "confirm"))) {
    const [title, detail] = c.state && c.state !== "ready" && c.state !== "confirm" && Object.prototype.hasOwnProperty.call(unavailable, c.state)
      ? unavailable[c.state]
      : ["Не удалось проверить подключение", c.error || "Проверьте доступность API Console."];
    return (
      <section className="rounded-xl border border-ink-200 bg-surface p-5 text-ink-900" aria-busy={c.loading}>
        <h2 className="flex items-center gap-2 text-sm font-semibold"><Plug size={17} />MCP для сайта</h2>
        {c.loading ? <p role="status" className="mt-4 text-sm text-ink-500">Проверяем доступ…</p> : (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-lg bg-ink-50 p-4">
            <div className="min-w-0 flex-1 basis-64" role={c.error ? "alert" : "status"}>
              <h3 className="flex items-center gap-2 text-sm font-medium">
                <span className="size-2 shrink-0 rounded-full bg-amber-500" />{title}
              </h3>
              <p className="mt-1 max-w-xl text-xs leading-relaxed text-ink-600">{detail}</p>
            </div>
            <button type="button" className={secondary} onClick={c.retry}><RefreshCw size={13} />Проверить снова</button>
          </div>
        )}
      </section>
    );
  }
  if (c.query) {
    return (
      <section className="space-y-4 rounded-xl border border-ink-200 bg-surface p-5 text-sm text-ink-900">
        <h2 className="font-semibold">{c.client?.scopes[0]?.startsWith("site:zip:") ? "Разрешить доступ к сайту из ZIP?" : c.client?.scopes.some((s) => s.startsWith("site:")) ? "Разрешить доступ к сайту магазина?" : "Разрешить доступ к лендингу SellUp?"}</h2>
        {c.loading ? <p>Проверяем подключение…</p> : c.client ? (
          <>
            <p>Приложение «{c.client.name}» получит доступ до {formatDateTimeMoscow(c.client.expiresAt)}.</p>
            <ul className="list-disc space-y-1 pl-5">
              {c.client.scopes.map((s) => <li key={s}>{permissionName(s)}</li>)}
            </ul>
            <p className="break-all text-xs text-ink-600">Адрес возврата {c.client.redirectUri}</p>
            <p>Продолжайте, только если сами начали подключение и доверяете этому адресу.</p>
          </>
        ) : <p>Подключение не найдено. Проверьте адрес возврата и войдите под учётной записью, создавшей подключение.</p>}
        {c.error && <p role="alert" className="text-red-600">{c.error}</p>}
        <div className="flex gap-2">
          {c.client && <button className={primary} disabled={c.busy} onClick={c.approve}>Разрешить</button>}
          <button className={secondary} disabled={c.busy} onClick={c.cancel}>Отмена</button>
        </div>
      </section>
    );
  }
  return (
    <section className="rounded-xl border border-ink-200 bg-surface text-ink-900">
      <div className="flex flex-wrap items-center justify-between gap-3 p-5">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold"><Plug size={17} />{c.zip ? "MCP для сайта из ZIP" : c.site ? `MCP для ${c.host || "Crystal DEV"}` : "MCP для лендинга"}</h2>
          <p className="mt-1 text-xs text-ink-500">{c.zip ? <><strong className="break-all text-ink-800">{c.zip.host}</strong> · Сборка №{c.zip.version} · {c.zip.mode === "hybrid" ? "Сайт с магазином" : "Статический сайт"}</> : c.site ? "Страницы и статьи магазина. Для каждого ИИ-клиента создайте отдельное подключение." : "Статьи и аналитика SellUp. Для каждого AI-клиента создайте отдельный ключ."}</p>
        </div>
        {!c.editing && !c.secret && <button className={primary} disabled={c.loading || c.busy} onClick={c.connect}><Plus size={15} />{c.busy && c.state === "confirm" ? "Ждём ERP…" : "Подключить"}</button>}
      </div>
      {c.crystal && !c.project && (
        <div className="mx-5 mb-4 flex flex-wrap gap-2" role="group" aria-label="Сайт для подключения">
          {["Лендинг SellUp", "Crystal · DEV"].map((name, i) => (
            <button type="button" key={name} disabled={!!c.secret || c.busy || c.editing} aria-pressed={c.site === (i === 1)}
              className={c.site === (i === 1) ? primary : secondary} onClick={() => c.setSite(i === 1)}>{name}</button>
          ))}
        </div>
      )}
      <div className="mx-5 mb-4 rounded-lg bg-ink-50 px-3 py-2">
        <p className="text-xs text-ink-500">Streamable HTTP · Bearer{c.oauth ? " или OAuth" : ""}</p>
        {copyField("Копировать URL", c.endpoint)}
      </div>
      {c.zip && (
        <p className="px-5 pb-4 text-xs leading-relaxed text-ink-600">
          {c.zip.editable ? "Можно читать поля редактора и предлагать правки. Принятые изменения сохраняются в черновик." :
            "Доступно чтение статического текста. Для правок полей нужны раздел editor в sellup.json и включённый ИИ Конструктор."}
          {c.zip.design && " Для изменения вёрстки выдайте отдельное разрешение на HTML и CSS."}
          {" "}При замене исходного архива создайте новое подключение.
        </p>
      )}
      {c.state === "confirm" && (
        <p role="status" className="px-5 pb-4 text-sm text-ink-700">
          {c.busy ? "Подтвердите вход в окне ERP. Затем здесь откроется выбор прав."
            : "При первом подключении подтвердите вход в ERP. Затем выберите права и создайте ключ."}
        </p>
      )}
      {c.editing && (!c.project || c.state === "ready") && (
        <form className="space-y-4 border-t border-ink-100 p-5" onSubmit={(e) => { e.preventDefault(); void c.create(); }}>
          <label className="block text-xs font-medium">
            Название подключения
            <input autoFocus required maxLength={80} placeholder="Например, редактор блога" value={c.name} onChange={(e) => c.setName(e.target.value)}
              className="mt-2 block w-full max-w-md rounded-lg border border-ink-200 bg-surface px-3 py-2 text-sm" />
          </label>
          {c.project && c.oauth && (
            <div className="flex flex-wrap gap-2" role="group" aria-label="Способ подключения">
              {["ChatGPT · OAuth", "Ключ Bearer"].map((label, index) => (
                <button key={label} type="button" disabled={c.busy} aria-pressed={c.bearer === (index === 1)}
                  className={c.bearer === (index === 1) ? primary : secondary} onClick={() => c.switchAuth(index === 1)}>{label}</button>
              ))}
            </div>
          )}
          {c.oauth && !c.bearer && (
            <label className="block text-xs font-medium">
              Адрес возврата OAuth
              <input type="url" required={c.requireOAuth} pattern="https://.*" value={c.redirect} maxLength={2048} onChange={(e) => c.setRedirect(e.target.value)}
                placeholder={c.site ? "Скопируйте Redirect URI из ChatGPT" : "Оставьте пустым для Bearer"} className="mt-2 block w-full max-w-md rounded-lg border border-ink-200 bg-surface px-3 py-2 text-sm" />
              <span className="mt-1 block font-normal text-ink-500">{c.requireOAuth ? c.redirect && !c.chatGPT
                ? <span role="alert" className="text-red-600">Проверьте адрес возврата. Скопируйте Redirect URI целиком из ChatGPT.</span>
                : "Вставьте Redirect URI из настроек приложения ChatGPT." : c.site ? "Для ChatGPT выберите OAuth и вставьте точный адрес возврата. Пустое поле создаст обычный ключ без права выпуска." : "Для OAuth вставьте точный HTTPS Redirect URI из настроек клиента без параметров и фрагмента."}</span>
            </label>
          )}
          {c.zip ? (
            <fieldset className="space-y-2 rounded-lg bg-ink-50 p-3 text-sm">
              <legend className="font-medium">Доступ на 90 дней</legend>
              <p>{c.zip.editable ? "Чтение размеченных полей, включая текущий черновик." : "Чтение статического текста опубликованных страниц."}</p>
              {c.zip.editable && (
                <label className="flex items-center gap-2">
                  <input type="checkbox" checked={c.prepare} onChange={(e) => c.setPrepare(e.target.checked)} />
                  Разрешить предлагать изменения полей
                </label>
              )}
              {c.zip.design && (
                <div className="space-y-1">
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={c.design} onChange={(e) => c.setDesign(e.target.checked)} />
                    Редактирование HTML и CSS
                  </label>
                  <p className="pl-5 text-xs leading-relaxed text-ink-600">
                    Чат сможет читать разметку и стили, предлагать новые страницы и блоки.
                    После вашего одобрения появится отдельная сборка ZIP. Скрипты менять нельзя.
                  </p>
                </div>
              )}
              <p className="text-xs text-ink-600">Публикация из чата отключена. {(c.prepare || c.design) && "Варианты доступны здесь семь дней."}</p>
            </fieldset>
          ) : c.site ? (
            <fieldset className="space-y-2 rounded-lg bg-ink-50 p-3 text-sm">
              <legend className="font-medium">Доступ на 90 дней</legend>
              <p>Чат сможет читать страницы, черновики и историю сайта {c.host || "Crystal DEV"}.</p>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={c.prepare} onChange={(e) => c.setPrepare(e.target.checked)} />
                Разрешить предлагать варианты страниц и статей
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={c.images} disabled={!c.prepare || !c.chatGPT} onChange={(e) => c.setImages(e.target.checked)} />
                Загружать изображения из ChatGPT в медиатеку сайта
              </label>
              {c.images && (
                <p className="text-xs text-ink-600">
                  Фото может открываться по прямой ссылке до публикации страницы. Передавайте только публичные материалы.
                </p>
              )}
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={c.release} disabled={!c.prepare || !c.chatGPT} onChange={(e) => c.setRelease(e.target.checked)} />
                Подтверждать публикацию и откат в ChatGPT
              </label>
              <p className="text-xs text-ink-600">
                {!c.oauth ? "Для загрузки фото и выпуска через ChatGPT настройте OAuth на сервере." :
                  c.bearer ? "Загрузка фото, публикация и откат доступны только через ChatGPT с OAuth." :
                  !c.chatGPT ? "Для загрузки фото и выпуска нужен адрес возврата ChatGPT." :
                  !c.prepare ? "Для загрузки фото и выпуска разрешите подготовку вариантов." :
                  c.release ? "Публикацию и откат нужно подтвердить в карточке ChatGPT. Проверьте домен перед подтверждением." :
                  "Варианты можно принять в черновик в админке в течение 7 дней."}
              </p>
            </fieldset>
          ) : <fieldset>
            <legend className="mb-2 text-xs font-medium">Права на 90 дней</legend>
            <div className="grid gap-3 text-sm sm:grid-cols-2">
              {scopes.map((s) => (
                <label key={s} className="flex items-center gap-2">
                  <input type="checkbox" className="accent-brand-600" checked={c.selected.includes(s)} onChange={() => c.toggle(s)} />
                  {permissions[s]}
                </label>
              ))}
            </div>
            <p className="mt-3 text-xs text-ink-500">Для работы со статьями требуется чтение. Отзыв чтения снимет все права на блог.</p>
            {c.selected.some((s) => ["articles:live", "articles:publish", "articles:delete"].includes(s)) &&
              <p className="mt-2 text-xs text-red-600">Клиент сможет менять сайт или удалять материалы без подтверждения в консоли.</p>}
          </fieldset>}
          <div className="flex flex-wrap gap-2">
            <button type="submit" className={primary} disabled={(c.requireOAuth && !c.chatGPT) || !c.name.trim() || (!c.site && !c.selected.length) || c.busy}>{c.requireOAuth || (c.site && c.chatGPT) ? "Создать подключение ChatGPT" : "Создать ключ"}</button>
            <button type="button" className={secondary} disabled={c.busy} onClick={c.cancelEdit}>Отмена</button>
          </div>
        </form>
      )}
      {c.secret && (
        <div className="mx-5 mb-4 space-y-3 rounded-lg border border-brand-200 bg-brand-50 p-4">
          <p className="text-sm font-semibold">Ключ виден только сейчас</p>
          <p className="text-xs">Сохраните его в настройках авторизации клиента. Не вставляйте ключ в переписку с моделью.</p>
          {c.clientId && copyField("Client ID", c.clientId)}
          {copyField(c.clientId ? "Client Secret" : "Копировать ключ", c.secret)}
          <button className={secondary} onClick={c.dismiss}>Ключ сохранён</button>
        </div>
      )}
      {c.error && <p role="alert" className="px-5 pb-4 text-sm text-red-600">{c.error}</p>}
      {c.loading && <p className="px-5 pb-4 text-xs text-ink-500">Загружаем подключения…</p>}
      {c.project && c.state === "ready" && !c.editing && !c.secret && !c.list.length && <p className="px-5 pb-5 text-xs text-ink-500">Подключений пока нет. Нажмите «Подключить», чтобы выбрать права и создать ключ.</p>}
      {(c.zip?.editable || c.zip?.design) && !c.editing && !c.secret && (
        <ZipProposals key={c.list.filter((item) => !item.revokedAt).map((item) => item.id).join(",")} path={c.path} />
      )}
      {(c.zip ? zipKeys : showArchive ? [...otherKeys, ...zipKeys] : otherKeys).map((item) => {
        const expired = Date.parse(item.expiresAt) <= Date.now();
        return (
          <div key={item.id}>
            {showArchive && item.id === zipKeys[0].id && (
              <h3 className="border-t border-ink-200 px-5 py-3 text-sm font-semibold">Мои подключения к ZIP-сайтам</h3>
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink-100 px-5 py-4">
            <div className="min-w-0 flex-1 space-y-1">
              <h3 className="break-words text-sm font-medium">{item.name} · {item.redirectUri ? "OAuth" : "Bearer"}</h3>
              <p className="text-xs text-ink-500">{item.scopes.map(permissionName).join(" · ")}</p>
              <p className="text-xs text-ink-500">
                {item.revokedAt ? "Доступ отозван" : expired ? "Срок истёк" : `До ${formatDateTimeMoscow(item.expiresAt)}`}
                {" · "}{item.lastUsedAt ? `Последнее обращение ${formatDateTimeMoscow(item.lastUsedAt)}` : "Обращений пока нет"}
              </p>
            </div>
            {!item.revokedAt && !expired && <button className={secondary} disabled={c.busy || !!c.secret} onClick={() => c.revoke(item)}>Отозвать</button>}
            </div>
          </div>
        );
      })}
    </section>
  );
}
