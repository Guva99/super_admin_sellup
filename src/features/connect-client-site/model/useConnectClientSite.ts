import { useCallback, useEffect, useState } from "react";
import { getInstallation, type Client, type InstallationDto } from "@/entities/client";
import {
  clientSiteApi,
  isDeployRunning,
  useClientSite,
  type SiteBundle,
  type SiteState,
} from "@/entities/client-site";
import { useSession } from "@/entities/session";
import { canManageClientModules } from "@/entities/user";
import { describeApiError, type Result } from "@/shared/api";

/** Как на бэкенде (sitebundle.MaxArchiveBytes): больше — и пробовать незачем. */
export const SITE_ARCHIVE_MAX_BYTES = 100 * 1024 * 1024;

export interface SiteUpload {
  fileName: string;
  /** 0…1 */
  progress: number;
}

export interface ConnectClientSiteController {
  site: SiteState | null;
  isLoading: boolean;
  error: string | null;
  /** Установка бизнеса на ячейке работает — сайту есть куда выкладываться. */
  hasInstallation: boolean;
  /** Адрес витрины (на нашем домене или свой домен клиента). */
  siteUrl: string | null;
  canEdit: boolean;
  upload: SiteUpload | null;
  /** Что сейчас делает менеджер: id архива, "revert" или "builder". */
  busy: string | null;
  actionError: string | null;
  liveBundle: SiteBundle | null;
  /** Архив, который выкладывается прямо сейчас. */
  deployingBundle: SiteBundle | null;
  uploadArchive: (file: File) => Promise<void>;
  publish: (bundle: SiteBundle) => Promise<void>;
  revert: () => Promise<void>;
  backToBuilder: () => Promise<void>;
}

/** Проверки, которые можно сделать до отправки — чтобы не ждать 100 МБ зря. */
export function archiveError(file: File): string | null {
  if (!/\.zip$/i.test(file.name)) return "Нужен zip-архив со сборкой сайта";
  if (file.size === 0) return "Архив пустой";
  if (file.size > SITE_ARCHIVE_MAX_BYTES) return "Архив больше 100 МБ — уберите лишнее (исходники, видео) и попробуйте снова";
  return null;
}

/**
 * Подключение готового сайта бизнесу: менеджер загружает сборку
 * (например, лендинг, который сделал другой разработчик), control plane её
 * проверяет, по «Опубликовать» агент ячейки выкладывает её на адрес витрины.
 * Тариф здесь не важен — решает менеджер.
 */
export function useConnectClientSite(client: Client): ConnectClientSiteController {
  const { site, isLoading, error, apply, reload } = useClientSite(client.id);
  const { user } = useSession();
  const canEdit = canManageClientModules(user?.roleKey);
  const [installation, setInstallation] = useState<InstallationDto | null>(null);
  const [upload, setUpload] = useState<SiteUpload | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void getInstallation(client.id).then((result) => {
      if (!cancelled && result.ok) setInstallation(result.data);
    });
    return () => {
      cancelled = true;
    };
  }, [client.id, client.slug]);

  const deployment = installation?.deployment;
  const hasInstallation = !!deployment && !deployment.external && deployment.status !== "FAILED" && deployment.status !== "PENDING";
  const siteUrl = installation?.addresses?.storefront ?? deployment?.storefrontUrl ?? null;

  const byId = (id: string | null | undefined) => (id ? (site?.bundles.find((b) => b.id === id) ?? null) : null);
  const liveBundle = site && site.liveMode !== "builder" ? byId(site.liveBundleId) : null;
  const deployingBundle = site && isDeployRunning(site) ? byId(site.deploy?.bundleId) : null;

  const act = useCallback(
    async (key: string, action: () => Promise<Result<SiteState>>) => {
      setBusy(key);
      setActionError(null);
      const result = await action();
      setBusy(null);
      if (result.ok) apply(result);
      else setActionError(describeApiError(result.error));
    },
    [apply],
  );

  const uploadArchive = useCallback(
    async (file: File) => {
      const problem = archiveError(file);
      if (problem) {
        setActionError(problem);
        return;
      }
      setActionError(null);
      setUpload({ fileName: file.name, progress: 0 });
      const result = await clientSiteApi.upload(client.id, file, (progress) =>
        setUpload({ fileName: file.name, progress }),
      );
      setUpload(null);
      if (!result.ok) setActionError(describeApiError(result.error));
      // Новый архив в списке со статусом «проверяется» — дальше обновится сам.
      await reload();
    },
    [client.id, reload],
  );

  const publish = useCallback(
    (bundle: SiteBundle) => act(bundle.id, () => clientSiteApi.activate(client.id, bundle.id)),
    [act, client.id],
  );

  const revert = useCallback(() => act("revert", () => clientSiteApi.revert(client.id)), [act, client.id]);

  const backToBuilder = useCallback(async () => {
    if (!window.confirm("Убрать свой сайт и вернуть на адрес витрину SellUp? Загруженные версии останутся — сайт можно будет опубликовать снова.")) return;
    await act("builder", () => clientSiteApi.setMode(client.id, "builder"));
  }, [act, client.id]);

  return {
    site,
    isLoading,
    error,
    hasInstallation,
    siteUrl,
    canEdit,
    upload,
    busy,
    actionError,
    liveBundle,
    deployingBundle,
    uploadArchive,
    publish,
    revert,
    backToBuilder,
  };
}
