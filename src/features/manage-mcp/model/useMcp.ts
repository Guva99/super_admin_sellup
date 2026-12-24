import { useEffect, useRef, useState } from "react";
import { apiFetch, API_URL, describeApiError } from "@/shared/api";

import { useSearchParams } from "react-router-dom";
import { useSession } from "@/entities/session";

import { confirmErp } from "./erpConfirmation";

export const permissions = {
  "analytics:read": "Читать сводную аналитику",
  "articles:read": "Читать статьи и тарифы",
  "articles:create": "Создавать черновики",
  "articles:edit": "Изменять черновики",
  "images:upload": "Загружать изображения",
  "articles:live": "Менять опубликованные статьи",
  "articles:publish": "Публиковать статьи",
  "articles:delete": "Удалять статьи",
};
type Scope = keyof typeof permissions;
export const scopes = Object.keys(permissions) as Scope[];
const initial: Scope[] = ["analytics:read", "articles:read"];
type SiteState = "zip_pending" | "confirm" | "ready" | "inactive" | "unlinked" | "unsupported" | "unconfigured";
interface Connections {
  host?: string;
  adminOrigin?: string;
  zip?: { host: string; version: number; editable: boolean; design?: boolean; readScope: string; mode: "custom" | "hybrid" };
  items: Connection[];
  state?: SiteState;
  oauth?: boolean;
  crystal?: boolean;
  siteEndpoint?: string;
}

interface Connection {
  id: string;
  name: string;
  ownerId: string;
  redirectUri: string;
  scopes: string[];
  expiresAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
}

export function permissionName(scope: string) {
  if (scope.startsWith("site:zip:")) {
    const [, , , , , mode, host] = scope.split(":");
    return `ZIP · ${host} · ${mode?.endsWith("-editor") ? "поля страниц и черновики" : "чтение страниц"}`;
  }
  if (scope === "zip:design") return "Чтение и редактирование HTML и CSS через согласование";
  if (scope === "zip:prepare") return "Предлагать изменения полей без публикации";
  if (scope === "site:images") return "Загрузка изображений из ChatGPT в медиатеку";
  if (scope === "site:prepare") return "Подготовка вариантов и проверка вёрстки";
  if (scope === "site:release") return "Подтверждение публикации и отката в ChatGPT";
  if (scope.startsWith("site:read:")) {
    const parts = scope.split(":");
    const site = parts.length === 4 ? parts[2] : "Crystal DEV";
    return `${site} · страницы, черновики и история`;
  }
  return permissions[scope as Scope] ?? "Неизвестное право";
}

export function useMcp(projectId?: string) {
  const project = projectId !== undefined;
  const path = project ? `/clients/${encodeURIComponent(projectId)}/mcp-connections` : "/mcp-connections";
  const [state, setState] = useState<SiteState>();
  const [revision, setRevision] = useState(0);
  const [images, setImages] = useState(false);
  const [design, setDesign] = useState(false);
  const [prepare, setPrepare] = useState(false);
  const [release, setRelease] = useState(false);
  const [host, setHost] = useState("");
  const [adminOrigin, setAdminOrigin] = useState("");
  const [siteEndpoint, setSiteEndpoint] = useState("");
  const [zip, setZip] = useState<Connections["zip"]>();
  const [crystal, setCrystal] = useState(false);
  const [site, setSite] = useState(project);
  const [params, setParams] = useSearchParams();
  const { user } = useSession();
  const [oauth, setOauth] = useState(false);
  const [redirect, setRedirect] = useState("");
  const [clientId, setClientId] = useState("");
  const [list, setList] = useState<Connection[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [selected, setSelected] = useState(initial);
  const [secret, setSecret] = useState("");
  const [copied, setCopied] = useState("");
  const [bearer, setBearer] = useState(false);
  const pairing = useRef<AbortController | null>(null);
  useEffect(() => () => pairing.current?.abort(), [path]);

  async function connect() {
    if (busy || loading || pairing.current) return;
    if (!project || state === "ready") return setEditing(true);
    if (state !== "confirm") return;
    setError("");
    setBusy(true);
    const controller = new AbortController();
    pairing.current = controller;
    try {
      await confirmErp(path, controller.signal, adminOrigin, host);
      if (controller.signal.aborted) return;
      retry();
      setEditing(true);
    } catch (e) {
      if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "Повторите подключение.");
    } finally {
      pairing.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    void apiFetch<Connections>(path).then((result) => {
      if (cancelled) return;
      if (result.ok) {
        const data = result.data;
        setList(data.items ?? []);
        setOauth(data.oauth === true);
        setZip(data.zip);
        setCrystal(project ? data.state === "ready" && !data.zip : data.crystal === true);
        setHost(data.host ?? "");
        setAdminOrigin(data.adminOrigin ?? "");
        setSiteEndpoint(data.siteEndpoint ?? "");
        setState(data.state);
        if (project && data.state !== "ready") setEditing(false);
      } else {
        setError(project && result.error.code === "not_found"
          ? "Сервер не нашёл раздел MCP этого клиента. Проверьте версию API Console."
          : describeApiError(result.error));
      }
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, [path, project, revision]);

  function retry() {
    setError("");
    setState(undefined);
    setLoading(true);
    setRevision((value) => value + 1);
  }

  // OAuth consent is handled exclusively by the original integrations route.
  const query = project ? null : params.get("mcp");
  const pending = new URLSearchParams(query ?? "");
  const client = list.find((item) => item.id === pending.get("client_id") && item.ownerId === user?.id &&
    item.redirectUri && item.redirectUri === pending.get("redirect_uri") && !item.revokedAt && Date.parse(item.expiresAt) > Date.now());

  async function approve() {
    if (!client || !query || busy) return;
    setBusy(true);
    const result = await apiFetch<{ redirect: string }>(path + "/consent", { method: "POST", body: { query } });
    setBusy(false);
    if (!result.ok) return setError(describeApiError(result.error));
    if (!result.data.redirect.startsWith(client.redirectUri + "?")) return setError("Адрес возврата не совпадает.");
    window.location.replace(result.data.redirect);
  }

  function toggle(scope: Scope) {
    if (selected.includes(scope)) {
      setSelected(selected.filter((s) => scope === "articles:read" ? s === "analytics:read" : s !== scope));
    } else {
      setSelected(scope !== "analytics:read" && !selected.includes("articles:read")
        ? [...new Set<Scope>([...selected, "articles:read", scope])]
        : [...selected, scope]);
    }
  }

  const chatGPT = oauth && /^https:\/\/chatgpt\.com\/(connector_platform_oauth_redirect|connector\/oauth\/[a-zA-Z0-9_-]+)$/.test(redirect.trim());

  function resetSiteAccess() {
    setBearer(false);
    setPrepare(false);
    setDesign(false);
    setImages(false);
    setRelease(false);
    setRedirect("");
  }

  const requireOAuth = project && oauth && !bearer;
  async function create() {
    if (requireOAuth && !chatGPT) return;
    if (/su_(mcp|client)_/i.test(name)) return setError("Введите название подключения. Не вставляйте ключ в это поле.");
    if (loading || (project && (state !== "ready" || !site)) || busy || !name.trim() || (site ? !crystal && !zip : !selected.length)) return;
    setBusy(true);
    setError("");
    const siteScopes = [zip ? zip.readScope : "site:read"];
    if (zip) {
      if (zip.editable && prepare) siteScopes.push("zip:prepare");
      if (zip.design && design) siteScopes.push("zip:design");
    } else {
      if (prepare) siteScopes.push("site:prepare");
      if (prepare && chatGPT && images) siteScopes.push("site:images");
      if (prepare && chatGPT && release) siteScopes.push("site:release");
    }
    const result = await apiFetch<{ connection: Connection; token: string }>(path, {
      method: "POST", body: { ...(project && !zip ? { host } : {}), name: name.trim(), scopes: site ? siteScopes : selected, redirectUri: redirect.trim() },
    });
    setBusy(false);
    if (!result.ok && zip && (result.error.status === 403 || result.error.status === 422)) {
      return setError("Проверьте права, название и адрес возврата. Если меняли архив, обновите карточку клиента.");
    }
    if (!result.ok) return setError(project && result.error.status === 403
      ? "Обновите карточку. Проверьте права администратора ERP, режим конструктора и доступность редактора сайта."
      : describeApiError(result.error));
    setList([result.data.connection, ...list]);
    setCopied("");
    setClientId(result.data.connection.redirectUri ? result.data.connection.id : "");
    resetSiteAccess();
    setSecret(result.data.token);
    setEditing(false);
    setName("");
    setSelected(initial);
  }

  async function revoke(item: Connection) {
    if (busy || !window.confirm(`Отозвать доступ «${item.name}»? Для повторного подключения понадобится новый ключ.`)) return;
    setBusy(true);
    setError("");
    const result = await apiFetch<void>(`${path}/${item.id}`, { method: "DELETE" });
    setBusy(false);
    if (!result.ok) return setError(describeApiError(result.error));
    setList(list.map((c) => c.id === item.id ? { ...c, revokedAt: new Date().toISOString() } : c));
  }

  async function copy(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
    } catch {
      setError("Скопируйте значение вручную. Браузер ограничил доступ к буферу обмена.");
    }
  }

  return { project, path, zip, host, state, retry, connect, bearer, requireOAuth,
    switchAuth: (enabled: boolean) => { setBearer(enabled); setImages(false); setRelease(false); setRedirect(""); setError(""); },
    prepare, design, setDesign, images, setImages, release, setRelease, chatGPT, crystal, site, oauth, redirect, clientId, query, client, approve,
    setPrepare: (enabled: boolean) => { setPrepare(enabled); setImages(false); setRelease(false); },
    setRedirect: (url: string) => { setRedirect(url); setImages(false); setRelease(false); },
    setSite: (enabled: boolean) => { resetSiteAccess(); setSite(enabled); setError(""); },
    cancelEdit: () => { resetSiteAccess(); setEditing(false); setError(""); },
    cancel: () => setParams({}, { replace: true }), list, loading, busy, error, editing, name, selected, secret, copied,
    endpoint: site && siteEndpoint ? siteEndpoint : new URL(`${API_URL}/mcp${zip ? "/zip" : site ? "/site" : ""}`, window.location.origin).href,
    setName, toggle, create, revoke, copy, dismiss: () => { setSecret(""); setCopied(""); } };
}
