import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { apiFetch } from "@/shared/api";

interface Proposal {
  id: string;
  pageId: string;
  design?: boolean;
  expiresAt: string;
  name: string;
}
interface Review {
  proposal: Proposal;
  pages: { pageId: string; title: string; file: string }[];
  changes: { key: string; before: string; after: string }[];
  preview?: string;
  draftCopied?: boolean;
}

export function useZipProposals(path: string) {
  const [params, setParams] = useSearchParams();
  const id = params.get("proposal") ?? "";
  const [items, setItems] = useState<Proposal[]>([]);
  const [details, setDetails] = useState<Review>();
  const [page, setPage] = useState("");
  const [preview, setPreview] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [waiting, setWaiting] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [bundleVersion, setBundleVersion] = useState<number>();
  const [message, setMessage] = useState("");
  const endpoint = path + "/proposals";
  const current = items.find((item) => item.id === id);
  const review = details?.proposal.id === id ? details : undefined;

  useEffect(() => {
    let cancelled = false;
    setWaiting(true);
    setDetails(undefined);
    setError("");
    setPage("");
    setPreview("");
    void (async () => {
      const result = await apiFetch<Proposal[]>(endpoint);
      if (cancelled) return;
      setItems(result.ok ? result.data : []);
      if (!result.ok) setError("Не удалось загрузить варианты. Обновите список.");
      else if (id && result.data.some((p) => p.id === id)) {
        const response = await apiFetch<Review>(endpoint + "/" + id);
        if (cancelled) return;
        if (response.ok) setDetails(response.data);
        else setError(response.error.status === 409
          ? "Черновик или опубликованная версия изменились. Отклоните вариант и попросите чат перечитать страницу."
          : "Сравнение недоступно. Проверьте сборку и срок варианта.");
      } else if (id) setError("Вариант недоступен. Проверьте подключение, срок и учётную запись.");
      setWaiting(false);
    })();
    return () => { cancelled = true; };
  }, [endpoint, id, refresh]);

  function select(next: string) {
    const query = new URLSearchParams(params);
    if (next) query.set("proposal", next);
    else query.delete("proposal");
    setParams(query, { replace: true });
    setMessage("");
    setBundleVersion(undefined);
  }

  async function show(pageId: string) {
    if (!review || busy) return;
    setBusy(true);
    setPreview("");
    setPage(pageId);
    setError("");
    const result = await apiFetch<Review>(endpoint + "/" + id + "?page=" + encodeURIComponent(pageId));
    if (result.ok && result.data.preview) setPreview(result.data.preview);
    else {
      if (!result.ok && result.error.status === 409) setDetails(undefined);
      setError("Не удалось показать страницу. Обновите сравнение и проверьте версию архива.");
    }
    setBusy(false);
  }

  async function decide(action: "accept" | "reject") {
    if (busy || waiting || !current || (action === "accept" && !review)) return;
    if (action === "reject" && !window.confirm("Отклонить этот вариант? Черновик останется без изменений.")) return;
    if (action === "accept" && review?.proposal.design && !window.confirm("Сохранить HTML и CSS в отдельной сборке ZIP? Опубликованный сайт останется прежним.")) return;
    setBusy(true);
    const result = await apiFetch<{ bundleVersion: number } | undefined>(endpoint + "/" + id + "/" + action, { method: "POST" });
    setBusy(false);
    if (!result.ok) {
      setError("Вариант или черновик изменился. Обновите список и повторите проверку.");
      setDetails(undefined);
      return;
    }
    select("");
    if (result.data?.bundleVersion) {
      setBundleVersion(result.data.bundleVersion);
      setMessage(`Сборка №${result.data.bundleVersion} готова. Опубликованная версия не изменилась.`);
    } else setMessage(action === "accept" ? "Изменения сохранены в черновик. Для публикации откройте ИИ Конструктор в ERP." : "Вариант отклонён.");
    setRefresh((n) => n + 1);
  }

  return { current, items, review, id, select, decide, busy, waiting, error, message, bundleVersion, page, preview, show,
    reload: () => setRefresh((n) => n + 1) };
}
