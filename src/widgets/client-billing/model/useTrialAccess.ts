import { useEffect, useRef, useState } from "react";
import { subscriptionApi, type Subscription } from "@/entities/subscription";
import { describeApiError } from "@/shared/api";
import { initialDates, readTrial, trialProposal, type TrialChoice } from "./trialPeriod";

export function useTrialAccess(clientId: string, canManage: boolean) {
  const [revision, setRevision] = useState(0);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [selection, setSelection] = useState<{ choice: TrialChoice; now: number } | null>(null);
  const [dates, setDates] = useState({ from: "", to: "" });
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);
  const trial = readTrial(subscription, clientId);
  const proposal = selection && trial ? trialProposal(trial, selection.choice, dates, selection.now) : null;

  useEffect(() => {
    let active = true;
    subscriptionApi.get(clientId).then((result) => {
      if (!active) return;
      if (result.ok) setSubscription(result.data);
      else if (result.error.status !== 404) setError(describeApiError(result.error));
    }).catch(() => {
      if (active) setError("Не удалось прочитать данные подписки.");
    });
    return () => { active = false; };
  }, [clientId, revision]);

  function choose(choice: TrialChoice) {
    if (!canManage || !trial || pending.current) return;
    const now = Date.now();
    if (!selection) setDates(initialDates(trial, now));
    setSaved(false);
    setSelection({ choice, now });
  }

  async function confirm() {
    if (!canManage || !trial || !proposal || typeof proposal === "string" || pending.current) return;
    pending.current = true;
    setSaving(true);
    try {
      const result = await subscriptionApi.setTrialPeriod(trial, proposal.startedAt, proposal.trialEndsAt);
      if (!result.ok && result.error.status && result.error.status < 500) {
        const { status } = result.error;
        if (status === 409) setError("Подписка уже изменилась. Проверьте новый срок.");
        else if (status === 400) setError("Проверьте начало и окончание пробного периода.");
        else if (status === 404 || status === 405) setError("Проверьте подписку и версию сервера SellUp Console.");
        else setError(describeApiError(result.error));
        return;
      }
      const updated = result.ok ? readTrial(result.data, clientId) : null;
      const start = proposal.startedAt === null ? null : Date.parse(proposal.startedAt);
      if (!updated || updated.id !== trial.id || updated.start !== start || updated.end !== Date.parse(proposal.trialEndsAt)) {
        setError("Изменение не подтверждено. Проверьте текущий срок перед повтором.");
        return;
      }
      setSubscription(updated);
      setSaved(true);
    } catch {
      setError("Не удалось подтвердить результат. Проверьте срок перед повтором.");
    } finally {
      pending.current = false;
      setSelection(null);
      setSaving(false);
    }
  }

  function refresh() {
    setSubscription(null);
    setError("");
    setSaved(false);
    setRevision((value) => value + 1);
  }

  return { trial, choice: selection?.choice, dates, setDates, proposal, error, saving, saved, choose, cancel: () => setSelection(null), confirm, refresh };
}
