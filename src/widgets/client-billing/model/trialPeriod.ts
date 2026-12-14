import type { Subscription } from "@/entities/subscription";

const day = 86_400_000;
const moscowDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Moscow", year: "numeric", month: "2-digit", day: "2-digit" });
const moscowTime = new Intl.DateTimeFormat("ru-RU", { dateStyle: "short", timeStyle: "short", timeZone: "Europe/Moscow" });
const displayDate = new Intl.DateTimeFormat("ru-RU", { dateStyle: "short", timeZone: "Europe/Moscow" });

export type TrialChoice = 14 | 30 | "custom";

export function formatTime(instant: string) {
  return moscowTime.format(Date.parse(instant));
}

export function inclusiveEnd(instant: string) {
  const end = Date.parse(instant);
  return end === midnight(moscowDate.format(end)) ? displayDate.format(end - 1) : null;
}

export function readTrial(sub: Subscription | null, clientId: string) {
  if (!sub?.id || sub.clientId !== clientId || sub.status !== "TRIAL" || !sub.trialEndsAt) return null;
  const start = sub.startedAt == null ? null : Date.parse(sub.startedAt);
  const end = Date.parse(sub.trialEndsAt);
  if (!Number.isFinite(end) || (start !== null && (!Number.isFinite(start) || start >= end))) return null;
  return { ...sub, startedAt: sub.startedAt ?? null, trialEndsAt: sub.trialEndsAt, start, end };
}

type Trial = NonNullable<ReturnType<typeof readTrial>>;

export function initialDates(trial: Trial, now: number) {
  const first = trial.start !== null && trial.end > now ? trial.start : now;
  const last = trial.end > first ? trial.end - 1 : first + 29 * day;
  return { from: moscowDate.format(first), to: moscowDate.format(last) };
}

function midnight(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
  const instant = Date.parse(value + "T00:00:00+03:00");
  return Number.isFinite(instant) && moscowDate.format(instant) === value ? instant : NaN;
}

export function trialProposal(trial: Trial, choice: TrialChoice, dates: { from: string; to: string }, now: number) {
  if (choice !== "custom") {
    const expired = trial.end <= now;
    return {
      startedAt: expired ? new Date(now).toISOString() : trial.startedAt,
      trialEndsAt: new Date(Math.max(now, trial.end) + choice * day).toISOString(),
      days: choice, warning: "",
    };
  }
  const start = midnight(dates.from);
  const last = midnight(dates.to);
  if (!Number.isFinite(start) || !Number.isFinite(last)) return "Выберите обе даты.";
  if (last < start) return "Дата окончания должна быть не раньше начала.";
  // В календаре последний день включён. На сервере конец интервала исключён.
  const end = last + day;
  if (end <= now) return "Период уже закончился. Выберите более позднюю дату окончания.";
  const wasActive = trial.end > now && (trial.start === null || trial.start <= now);
  const warning = wasActive && start > now
    ? "Доступ закроется после подтверждения и откроется в выбранную дату начала."
    : end < trial.end ? "Новый период закончится раньше действующего." : "";
  return { startedAt: new Date(start).toISOString(), trialEndsAt: new Date(end).toISOString(), days: (end - start) / day, warning };
}

export function daysLabel(n: number) {
  const unit = n % 10, last = n % 100;
  const word = last >= 11 && last <= 14 ? "дней" : unit === 1 ? "день" : unit >= 2 && unit <= 4 ? "дня" : "дней";
  return `${n} ${word}`;
}
