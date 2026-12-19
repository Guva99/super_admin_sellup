import { useEffect, useState } from "react";
import { getInstallation, operatorAdminLogin, type Client } from "@/entities/client";
import { useSession } from "@/entities/session";
import { canManageClientModules } from "@/entities/user";
import { describeApiError } from "@/shared/api";

export interface OpenClientAdminController {
  /** Входить оператором бэкенд даёт владельцу, администратору и менеджеру (RolesManageOps). */
  canOpen: boolean;
  /** Почему открыть нельзя; null — можно. */
  unavailableReason: string | null;
  isOpening: boolean;
  error: string | null;
  open: () => void;
}

/**
 * «Открыть админку клиента»: сотрудник SellUp входит в админку магазина
 * оператором по одноразовой ссылке (`POST /clients/{id}/admin-login`) —
 * без пароля владельца, и в админке видно, что это SellUp.
 *
 * Готовность установки спрашиваем сами: блок «Установка» — другая фича, а
 * фичи друг друга не импортируют. Не удалось узнать — кнопку не прячем,
 * ответ ручки скажет, что не так.
 */
export function useOpenClientAdmin(client: Client): OpenClientAdminController {
  const { user } = useSession();
  const canOpen = canManageClientModules(user?.roleKey);
  const [installed, setInstalled] = useState<boolean | null>(null);
  const [isOpening, setIsOpening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!canOpen) return;
    let cancelled = false;
    getInstallation(client.id).then((result) => {
      if (cancelled) return;
      const deployment = result.ok ? result.data.deployment : null;
      setInstalled(result.ok ? Boolean(deployment && (deployment.external || deployment.status === "RUNNING")) : null);
    });
    return () => {
      cancelled = true;
    };
  }, [canOpen, client.id, client.slug]);

  const unavailableReason = !client.slug
    ? "Сначала задайте адрес магазина"
    : installed === false
      ? "Установка ещё не работает"
      : null;

  const open = async () => {
    if (!canOpen || isOpening || unavailableReason) return;
    setIsOpening(true);
    setError(null);
    // Окно открываем сразу, в обработчике клика: после await браузер счёл бы
    // его всплывающим и заблокировал. Адрес подставим, когда придёт ссылка.
    const tab = window.open("about:blank", "_blank");
    if (tab) tab.opener = null;
    const result = await operatorAdminLogin(client.id);
    setIsOpening(false);
    if (!result.ok) {
      tab?.close();
      setError(describeApiError(result.error));
      return;
    }
    // Ссылка живёт минуту и работает один раз — уходим по ней сразу.
    if (tab) tab.location.href = result.data.url;
    else window.open(result.data.url, "_blank", "noopener");
  };

  return { canOpen, unavailableReason, isOpening, error, open: () => void open() };
}
