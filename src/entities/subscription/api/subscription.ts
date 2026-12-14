import { apiFetch, type Result } from "@/shared/api";

export interface Subscription {
  id: string;
  clientId: string;
  status: string;
  trialEndsAt: string | null;
}

export const subscriptionApi = {
  get: (clientId: string): Promise<Result<Subscription>> =>
    apiFetch(`/clients/${clientId}/subscription`),

  setTrialEnd: (clientId: string, trialEndsAt: string): Promise<Result<Subscription>> =>
    apiFetch(`/clients/${clientId}/subscription`, { method: "PATCH", body: { trialEndsAt } }),
};
