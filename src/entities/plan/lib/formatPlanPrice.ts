import { formatAmount } from "@/shared/lib";
import type { Plan } from "../model/types";

/** У индивидуальных тарифов может быть базовая стоимость для менеджера. */
export function formatPlanPrice(plan: Plan): string {
  if (plan.isCustom && plan.price === 0) return "Индивидуально";
  return `${plan.isCustom ? "от " : ""}${formatAmount(plan.price)}/мес`;
}
