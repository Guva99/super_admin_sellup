import { Check, Loader2, Lock } from "lucide-react";
import type { ClientModuleRow, ToggleClientModulesController } from "../model/useToggleClientModules";

const GROUPS: Array<{ kind: ClientModuleRow["kind"]; title: string; hint: string }> = [
  { kind: "core", title: "Ядро", hint: "Есть у каждого магазина, не выключается" },
  { kind: "module", title: "Модули", hint: "Включаются по договорённости с клиентом" },
  { kind: "integration", title: "Интеграции", hint: "Внешние сервисы: доставка, учёт, мессенджеры" },
];

/**
 * Модули и подмодули админки клиента. Список приходит из IRP: новый модуль
 * появляется здесь сам после выкатки IRP.
 */
export function ClientModules({ controller }: { controller: ToggleClientModulesController }) {
  const { rows, isLoading, error } = controller;
  const enabled = rows.filter((r) => r.on).length;

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-2 mb-4">
        <div>
          <h2 className="text-base font-semibold text-ink-900">Модули админки</h2>
          <p className="text-xs text-ink-500 mt-0.5">
            Изменения появляются в админке клиента в течение минуты.
          </p>
        </div>
        {!isLoading && rows.length > 0 && (
          <span className="text-xs text-ink-500">
            Включено <span className="font-semibold text-ink-800">{enabled}</span> из {rows.length}
          </span>
        )}
      </div>

      {error && (
        <p role="alert" className="mb-4 text-xs text-red-600">
          {error}
        </p>
      )}

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="h-32 rounded-xl border border-ink-200 bg-ink-50 animate-pulse" />
          ))}
        </div>
      ) : rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-ink-300 p-6 text-center">
          <p className="text-sm text-ink-600">IRP ещё не прислала список модулей.</p>
          <p className="text-xs text-ink-400 mt-1">Он появится после запуска admin-сервиса IRP с адресом реестра клиентов.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {GROUPS.map((group) => {
            const items = rows.filter((r) => r.kind === group.kind);
            if (items.length === 0) return null;
            return (
              <div key={group.kind}>
                <div className="flex items-baseline gap-2 mb-2.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-500">{group.title}</h3>
                  <span className="text-[11px] text-ink-400">{group.hint}</span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                  {items.map((row) => (
                    <ModuleCard key={row.key} row={row} controller={controller} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function ModuleCard({ row, controller }: { row: ClientModuleRow; controller: ToggleClientModulesController }) {
  const { canEdit, savingKey, toggleModule, toggleFeature } = controller;
  const saving = savingKey === row.key;
  const disabled = !canEdit || savingKey !== null;

  return (
    <div
      className={`rounded-xl border p-4 transition-colors ${
        row.on ? "border-brand-200 bg-brand-50/40" : "border-ink-200 bg-surface"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={`text-sm font-semibold ${row.on ? "text-ink-900" : "text-ink-600"}`}>{row.title}</p>
          {row.description && <p className="text-xs text-ink-500 mt-0.5 leading-snug">{row.description}</p>}
        </div>
        {row.locked ? (
          <span className="flex flex-shrink-0 items-center gap-1 rounded-full bg-ink-100 px-2 py-0.5 text-[10px] font-medium text-ink-500">
            <Lock size={10} />
            Всегда
          </span>
        ) : saving ? (
          <Loader2 size={16} className="flex-shrink-0 animate-spin text-brand-500" />
        ) : (
          <Switch on={row.on} label={row.title} disabled={disabled} onClick={() => toggleModule(row.key)} />
        )}
      </div>

      {row.features.length > 0 && (
        <ul className="mt-3 space-y-1.5 border-t border-ink-100 pt-3">
          {row.features.map((f) => {
            const active = row.on && f.on;
            return (
              <li key={f.key}>
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={active}
                  disabled={row.locked || disabled}
                  onClick={() => toggleFeature(row.key, f.key)}
                  className="group flex w-full items-center gap-2 text-left text-xs disabled:cursor-default"
                >
                  <span
                    className={`flex h-4 w-4 flex-shrink-0 items-center justify-center rounded border transition-colors ${
                      active ? "border-brand-500 bg-brand-500 text-white" : "border-ink-300 bg-surface"
                    } ${row.locked ? "opacity-60" : "group-enabled:group-hover:border-brand-400"}`}
                  >
                    {active && <Check size={11} strokeWidth={3} />}
                  </span>
                  <span className={active ? "text-ink-800" : "text-ink-400"}>{f.title}</span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** Same feature grant as the switch under «Модули админки». */
export function AdvancedBuilderSwitch({ controller }: { controller: ToggleClientModulesController }) {
  const storefront = controller.rows.find((row) => row.key === "storefront");
  const feature = storefront?.features.find((item) => item.key === "storefront.advanced_builder");
  if (!storefront || !feature) return null;
  const on = storefront.on && feature.on;

  return (
    <section className="rounded-xl border border-ink-200 bg-surface p-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-ink-900">{feature.title}</h2>
          <p className="mt-1 text-xs text-ink-500">Редактирование совместимых ZIP, стили и анимации. Отключение сохраняет страницы и историю.</p>
        </div>
        <Switch on={on} label={feature.title}
          disabled={!controller.canEdit || controller.savingKey !== null}
          onClick={() => {
            if (!storefront.on && feature.on) controller.toggleModule(storefront.key);
            else controller.toggleFeature(storefront.key, feature.key);
          }} />
      </div>
      {controller.error && <p role="alert" className="mt-2 text-xs text-red-600">{controller.error}</p>}
    </section>
  );
}

function Switch({ on, label, disabled, onClick }: { on: boolean; label: string; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={`relative h-5 w-9 flex-shrink-0 rounded-full transition-colors disabled:opacity-50 ${
        on ? "bg-brand-500" : "bg-ink-200"
      }`}
    >
      <span
        className={`absolute left-[2px] top-[2px] h-4 w-4 rounded-full bg-white shadow transition-transform ${
          on ? "translate-x-4" : ""
        }`}
      />
    </button>
  );
}
