import { useEffect, useRef, useState } from "react";
import { subscriptionApi, type Subscription } from "@/entities/subscription";
import { describeApiError } from "@/shared/api";

const extension = 14 * 24 * 60 * 60 * 1000;

function trialEnd(sub: Subscription | null, clientId: string) {
  if (!sub?.id || sub.clientId !== clientId || sub.status !== "TRIAL" || !sub.trialEndsAt) return null;
  const end = Date.parse(sub.trialEndsAt);
  return Number.isFinite(end) ? end : null;
}

export function useTrialAccess(clientId: string, canManage: boolean) {
  const [revision, setRevision] = useState(0);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [proposed, setProposed] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);
  const end = trialEnd(subscription, clientId);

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

  function ask() {
    if (!canManage || end === null || pending.current) return;
    setSaved(false);
    // Фиксируем именно ту дату, которую администратор увидит до подтверждения.
    setProposed(Math.max(end, Date.now()) + extension);
  }

  async function confirm() {
    if (!canManage || end === null || proposed === null || pending.current) return;
    pending.current = true;
    setSaving(true);
    try {
      const current = await subscriptionApi.get(clientId);
      if (!current.ok) {
        setError(describeApiError(current.error));
        return;
      }
      if (current.data?.id !== subscription?.id || trialEnd(current.data, clientId) !== end) {
        setError("Подписка уже изменилась. Проверьте новый срок.");
        return;
      }
      const result = await subscriptionApi.setTrialEnd(clientId, new Date(proposed).toISOString());
      if (!result.ok && result.error.status && result.error.status < 500) {
        setError(describeApiError(result.error));
        return;
      }
      if (!result.ok || result.data?.id !== subscription?.id || trialEnd(result.data, clientId) !== proposed) {
        setError("Продление не подтверждено. Проверьте текущий срок перед повтором.");
        return;
      }
      setSubscription(result.data);
      setSaved(true);
    } catch {
      setError("Не удалось подтвердить результат. Проверьте срок перед повтором.");
    } finally {
      pending.current = false;
      setProposed(null);
      setSaving(false);
    }
  }

  function refresh() {
    setSubscription(null);
    setError("");
    setSaved(false);
    setRevision((value) => value + 1);
  }

  return { end, proposed, error, saving, saved, ask, cancel: () => setProposed(null), confirm, refresh };
}
