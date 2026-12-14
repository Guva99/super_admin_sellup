import { CalendarDays, Check, Plus } from "lucide-react";
import { daysLabel, formatTime, inclusiveEnd } from "../model/trialPeriod";
import { useTrialAccess } from "../model/useTrialAccess";

const dateField = "mt-1.5 block min-w-0 w-full rounded-lg border border-ink-200 bg-surface px-3 py-2 text-sm text-ink-900 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100";

export function TrialAccess({ clientId, canManage }: { clientId: string; canManage: boolean }) {
  const { trial, choice, proposal, dates, setDates, error, saving, saved, choose, confirm, cancel, refresh } = useTrialAccess(clientId, canManage);
  if (error) {
    return (
      <div role="alert" className="bg-surface border border-ink-200 rounded-xl px-5 py-4 text-xs text-ink-700">
        <p className="font-semibold mb-1">Пробный период</p>
        {error}
        <button type="button" className="ml-2 text-brand-600 underline" onClick={refresh}>Проверить срок</button>
      </div>
    );
  }
  if (!trial) return null;
  const now = Date.now();
  const expired = trial.end <= now;
  const scheduled = trial.start !== null && trial.start > now;
  const custom = choice === "custom";
  const lastDay = inclusiveEnd(trial.trialEndsAt);
  const endLabel = lastDay ? `по ${lastDay} включительно` : `до ${formatTime(trial.trialEndsAt)} МСК`;
  return (
    <section aria-label="Пробный период" className="bg-surface border border-ink-200 rounded-xl px-5 py-4"
      onKeyDown={(e) => { if (e.key === "Escape" && !saving) cancel(); }}>
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h3 className="text-sm font-semibold text-ink-900">Пробный период</h3>
          <p className={`mt-1 text-xs ${expired ? "text-amber-700" : "text-ink-600"}`}>
            {expired ? `Завершился ${lastDay ?? formatTime(trial.trialEndsAt) + " МСК"}` : (
              <>
                {trial.startedAt && <>{scheduled ? "Начнётся" : "Начался"} {formatTime(trial.startedAt)} МСК<br /></>}
                Действует {endLabel}
              </>
            )}
          </p>
        </div>
        {canManage && (
          <div role="group" aria-label="Выбор срока" className="grid w-full grid-cols-2 sm:flex sm:w-auto gap-1.5">
            {([14, 30, "custom"] as const).map((value) => (
              <button key={value} type="button" disabled={saving} aria-pressed={choice === value}
                aria-label={value === "custom" ? "Свой период" : `Продлить на ${value} дней`}
                className={`inline-flex items-center justify-center gap-1 rounded-lg border py-2 px-2.5 last:col-span-2 text-xs font-medium transition-colors disabled:opacity-60 ${choice === value
                  ? "bg-brand-50 text-brand-700 border-brand-500" : "border-ink-200 text-ink-800 hover:border-brand-400 hover:bg-brand-50"}`}
                onClick={() => choose(value)}>
                {value === "custom" ? <><CalendarDays size={14} /> Свой период</> : <><Plus size={13} /> {value} дней</>}
              </button>
            ))}
          </div>
        )}
      </div>
      {canManage && proposal !== null && (
        <div className="mt-4 border-t border-ink-100 pt-4 text-xs text-ink-600">
          {custom && (
            <fieldset disabled={saving} className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
              <label className="min-w-0 font-medium">Начало
                <input type="date" required className={dateField} value={dates.from}
                  onChange={(e) => setDates({ ...dates, from: e.target.value })} />
              </label>
              <label className="min-w-0 font-medium">Окончание включительно
                <input type="date" required className={dateField} value={dates.to} min={dates.from}
                  onChange={(e) => setDates({ ...dates, to: e.target.value })} />
              </label>
            </fieldset>
          )}
          <div aria-live="polite">
            {typeof proposal === "string" ? <p className="text-red-600">{proposal}</p> : (
              <>
                <p className="font-medium text-sm text-ink-900">
                  {custom ? `${daysLabel(proposal.days)} · с 00:00 до 23:59 по Москве`
                    : inclusiveEnd(proposal.trialEndsAt)
                      ? `Продлить по ${inclusiveEnd(proposal.trialEndsAt)} включительно?`
                      : `Продлить до ${formatTime(proposal.trialEndsAt)} МСК?`}
                </p>
                {!custom && <p className="mt-1">{daysLabel(proposal.days)} {expired ? "с текущего момента" : "после окончания текущего срока"}.</p>}
                {proposal.warning && <p role="alert" className="text-amber-700 mt-2">{proposal.warning}</p>}
              </>
            )}
          </div>
          <div className="flex flex-wrap gap-2 mt-4">
            <button type="button" disabled={saving || typeof proposal === "string"} onClick={confirm}
              className="rounded-lg bg-brand-500 hover:bg-brand-600 text-white font-medium px-3 py-2 disabled:opacity-50 disabled:cursor-not-allowed">
              {saving ? "Сохраняем…" : custom ? "Подтвердить период" : "Подтвердить продление"}
            </button>
            <button type="button" disabled={saving} className="px-3 py-2 border border-ink-200 rounded-lg hover:bg-ink-50" onClick={cancel}>Отмена</button>
          </div>
        </div>
      )}
      {saved && <p role="status" className="mt-3 flex items-center gap-1 text-xs text-emerald-700"><Check size={14} /> Пробный период обновлён.</p>}
    </section>
  );
}
