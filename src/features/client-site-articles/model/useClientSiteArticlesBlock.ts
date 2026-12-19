import { useCallback, useState } from "react";
import type { Client } from "@/entities/client";
import { clientSiteApi, hasSiteArticles, useClientSiteArticles, type SiteArticlesSummary } from "@/entities/client-site";
import { useSession } from "@/entities/session";
import { canManageClientModules } from "@/entities/user";
import { describeApiError } from "@/shared/api";

export interface ClientSiteArticlesController {
  summary: SiteArticlesSummary | null;
  /** У сайта есть раздел статей или статьи уже есть — иначе блока нет. */
  visible: boolean;
  /** «Пересобрать статьи» — владелец, администратор, менеджер (RolesManageOps). */
  canRebuild: boolean;
  isRebuilding: boolean;
  actionError: string | null;
  rebuild: () => Promise<void>;
}

/**
 * Статьи своего сайта клиента: пишет и публикует их клиент в своей админке,
 * control plane собирает из опубликованных выпуск сайта. Консоль только
 * показывает, как дела, и может пересобрать выпуск. refreshKey — изменение
 * сайта (публикация, откат), после которого сводку стоит перечитать.
 */
export function useClientSiteArticlesBlock(client: Client, refreshKey: string): ClientSiteArticlesController {
  const { summary, apply } = useClientSiteArticles(client.id, refreshKey);
  const { user } = useSession();
  const canRebuild = canManageClientModules(user?.roleKey);
  const [isRebuilding, setIsRebuilding] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const rebuild = useCallback(async () => {
    setIsRebuilding(true);
    setActionError(null);
    const result = await clientSiteApi.rebuildArticles(client.id);
    setIsRebuilding(false);
    if (result.ok) apply(result);
    else setActionError(describeApiError(result.error));
  }, [apply, client.id]);

  // Ошибку загрузки сводки не показываем: без установки или без загрузки
  // сайтов раздела статей просто нет.
  const visible = !!summary && hasSiteArticles(summary);

  return { summary, visible, canRebuild, isRebuilding, actionError, rebuild };
}
