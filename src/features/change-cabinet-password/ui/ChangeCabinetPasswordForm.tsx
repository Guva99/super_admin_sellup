import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { PasswordInput } from "@/shared/ui";
import type { ChangeCabinetPasswordController } from "../model/useChangeCabinetPassword";

const INPUT =
  "w-full px-3 py-2 text-sm border border-ink-200 rounded-lg outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-50 transition-colors placeholder:text-ink-300";
const LABEL = "text-xs font-medium text-ink-600 block mb-1.5";

/** Секция «Сменить пароль» кабинета бизнеса. */
export function ChangeCabinetPasswordForm({ controller }: { controller: ChangeCabinetPasswordController }) {
  const { current, next, repeat, isSubmitting, error, isDone, setCurrent, setNext, setRepeat, submit } = controller;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      noValidate
      className="space-y-3"
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label htmlFor="cabinet-current-password" className={LABEL}>Текущий пароль</label>
          <PasswordInput id="cabinet-current-password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} className={INPUT} />
        </div>
        <div>
          <label htmlFor="cabinet-new-password" className={LABEL}>Новый пароль</label>
          <PasswordInput id="cabinet-new-password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} placeholder="Не короче 8 символов" className={INPUT} />
        </div>
        <div>
          <label htmlFor="cabinet-repeat-password" className={LABEL}>Повторите новый</label>
          <PasswordInput id="cabinet-repeat-password" autoComplete="new-password" value={repeat} onChange={(e) => setRepeat(e.target.value)} className={INPUT} />
        </div>
      </div>

      {error && (
        <div role="alert" className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-50 border border-red-100 text-xs text-red-600">
          <AlertCircle size={13} className="flex-shrink-0" />
          {error}
        </div>
      )}
      {isDone && (
        <p role="status" className="flex items-center gap-2 text-xs text-emerald-600">
          <CheckCircle2 size={13} className="flex-shrink-0" />
          Пароль изменён. На других устройствах войдите с новым паролем.
        </p>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-brand-500 hover:bg-brand-600 disabled:opacity-60 text-white text-sm font-semibold transition-colors"
      >
        {isSubmitting && <Loader2 size={14} className="animate-spin" />}
        {isSubmitting ? "Сохраняем…" : "Сменить пароль"}
      </button>
    </form>
  );
}
