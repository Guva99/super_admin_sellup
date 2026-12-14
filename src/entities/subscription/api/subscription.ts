import { apiFetch, type Result } from "@/shared/api";

export interface Subscription {
  id: string;
  clientId: string;
  status: string;
  startedAt: string | null;
  trialEndsAt: string | null;
}

export const subscriptionApi = {
  get: (clientId: string): Promise<Result<Subscription>> =>
    apiFetch(`/clients/${clientId}/subscription`),

  setTrialPeriod: (current: Subscription, startedAt: string | null, trialEndsAt: string): Promise<Result<Subscription>> =>
    apiFetch(`/clients/${current.clientId}/subscription/trial-period`, {
      method: "PUT",
      // Передаём исходные метки без округления микросекунд PostgreSQL.
      body: {
        subscriptionId: current.id,
        expectedStartedAt: current.startedAt,
        expectedTrialEndsAt: current.trialEndsAt,
        startedAt,
        trialEndsAt,
      },
    }),
};
