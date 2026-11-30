import { apiFetch, tokenStorage, type Result } from "@/shared/api";
import type { CabinetOverview, PublicPlan, SlugAvailability } from "../model/types";

export const cabinetApi = {
  me: (): Promise<Result<CabinetOverview>> => apiFetch("/cabinet/me"),

  /** «Открыть админку»: одноразовая ссылка в админку магазина, живёт минуту. */
  adminLogin: (): Promise<Result<{ url: string }>> => apiFetch("/cabinet/admin-login", { method: "POST" }),

  /**
   * Смена пароля входа; остальные сессии этого входа бэкенд завершает.
   * refreshToken — текущая сессия: без него бэкенд завершил бы и её.
   */
  changePassword: (currentPassword: string, newPassword: string): Promise<Result<void>> =>
    apiFetch("/cabinet/password", {
      method: "POST",
      body: { currentPassword, newPassword, refreshToken: tokenStorage.get()?.refreshToken },
    }),

  resendVerification: (): Promise<Result<void>> => apiFetch("/cabinet/email/resend", { method: "POST" }),

  publicPlans: (): Promise<Result<PublicPlan[]>> => apiFetch("/public/plans", { auth: false }),

  slugAvailability: (slug: string): Promise<Result<SlugAvailability>> =>
    apiFetch(`/public/slugs/${encodeURIComponent(slug)}`, { auth: false }),
};
