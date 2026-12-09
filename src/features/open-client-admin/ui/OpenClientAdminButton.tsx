import { ExternalLink, Loader2 } from "lucide-react";
import type { OpenClientAdminController } from "../model/useOpenClientAdmin";

/**
 * Кнопка в шапке карточки клиента; ошибка — подписью под ней. label — та же
 * кнопка в другом месте (блок «Статьи»: «Открыть статьи клиента»), ведёт она
 * всё равно на главную админки — разделы адресует IRP.
 */
export function OpenClientAdminButton({
  controller,
  label = "Открыть админку клиента",
}: {
  controller: OpenClientAdminController;
  label?: string;
}) {
  const { canOpen, unavailableReason, isOpening, error, open } = controller;
  if (!canOpen) return null;

  return (
    // Подсказка на обёртке: у disabled-кнопки браузеры title не показывают.
    <div className="relative" title={unavailableReason ?? undefined}>
      <button
        type="button"
        onClick={open}
        disabled={Boolean(unavailableReason) || isOpening}
        title={unavailableReason ? undefined : "Войти в админку магазина как сотрудник SellUp"}
        className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-ink-200 text-ink-700 hover:border-brand-300 hover:text-brand-600 disabled:opacity-50 disabled:hover:border-ink-200 disabled:hover:text-ink-700 transition-colors"
      >
        {isOpening ? <Loader2 size={13} className="animate-spin" /> : <ExternalLink size={13} />}
        {label}
      </button>
      {error && (
        <p role="alert" className="absolute right-0 top-full mt-1 w-64 text-right text-[11px] text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
