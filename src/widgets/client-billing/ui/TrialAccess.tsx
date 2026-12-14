import { CalendarPlus, Check } from "lucide-react";
import { useTrialAccess } from "../model/useTrialAccess";

const moscow = new Intl.DateTimeFormat("ru-RU", {
  dateStyle: "short", timeStyle: "short", timeZone: "Europe/Moscow",
});
const action = "inline-flex items-center justify-center gap-2 rounded-lg bg-brand-500 hover:bg-brand-600 text-white font-medium px-3 py-2 text-xs transition-colors disabled:opacity-60";

export function TrialAccess({ clientId, canManage }: { clientId: string; canManage: boolean }) {
  const trial = useTrialAccess(clientId, canManage);
  if (trial.error) {
    return (
      <div role="alert" className="bg-surface border border-ink-200 rounded-xl px-5 py-4 text-xs text-ink-700">
        <p className="font-semibold mb-1">Пробный период</p>
        {trial.error}
        <button type="button" className="ml-2 text-brand-600 underline" onClick={trial.refresh}>Проверить срок</button>
      </div>
    );
  }
  if (trial.end === null) return null;
  const expired = trial.end <= Date.now();
  return (
    <section aria-label="Пробный период" className="bg-surface border border-ink-200 rounded-xl px-5 py-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h3 className="text-sm font-semibold text-ink-900">Пробный период</h3>
          <p className={`mt-1 text-xs ${expired ? "text-amber-700" : "text-ink-600"}`}>
            {expired ? "Завершился" : "Действует до"} {moscow.format(trial.end)} МСК
          </p>
        </div>
        {canManage && trial.proposed === null && (
          <button type="button" className={action} onClick={trial.ask} aria-expanded={false}>
            <CalendarPlus size={15} /> Продлить на 14 дней
          </button>
        )}
      </div>
      {canManage && trial.proposed !== null && (
        <div className="mt-4 border-t border-ink-100 pt-4 text-xs text-ink-600" onKeyDown={(e) => {
          if (e.key === "Escape" && !trial.saving) trial.cancel();
        }}>
          <p className="text-sm font-medium text-ink-900">Продлить до {moscow.format(trial.proposed)} МСК?</p>
          <p className="mt-1">14 дней {expired ? "с сегодняшнего дня" : "после окончания текущего срока"}. Тариф и платежи сохранятся.</p>
          <div className="flex flex-wrap gap-2 mt-4">
            <button type="button" disabled={trial.saving} onClick={trial.confirm} className={action}>
              {trial.saving ? "Проверяем срок…" : "Подтвердить продление"}
            </button>
            <button type="button" disabled={trial.saving} className="px-3 py-2 border border-ink-200 rounded-lg hover:bg-ink-50" onClick={trial.cancel}>Отмена</button>
          </div>
        </div>
      )}
      {trial.saved && <p role="status" className="mt-3 flex items-center gap-1 text-xs text-emerald-700"><Check size={14} /> Пробный период продлён на 14 дней.</p>}
    </section>
  );
}
