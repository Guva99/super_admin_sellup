import { useEffect, useState } from "react";
import { apiFetch, API_URL, describeApiError } from "@/shared/api";

import { useSearchParams } from "react-router-dom";
import { useSession } from "@/entities/session";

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
type SiteState = "ready" | "inactive" | "unlinked" | "unsupported" | "unconfigured";
interface Connections {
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
  if (scope === "site:prepare") return "Подготовка вариантов и проверка вёрстки";
  if (scope === "site:release") return "Подтверждение публикации и отката в ChatGPT";
  if (scope.startsWith("site:read:")) return "Crystal DEV · страницы, черновики и история";
  return permissions[scope as Scope] ?? "Неизвестное право";
}

export function useMcp(projectId?: string) {
  const project = projectId !== undefined;
  const path = project ? `/clients/${encodeURIComponent(projectId)}/mcp-connections` : "/mcp-connections";
  const [state, setState] = useState<SiteState>();
  const [revision, setRevision] = useState(0);
  const [prepare, setPrepare] = useState(false);
  const [release, setRelease] = useState(false);
  const [siteEndpoint, setSiteEndpoint] = useState("");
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

  useEffect(() => {
    let cancelled = false;
    void apiFetch<Connections>(path).then((result) => {
      if (cancelled) return;
      if (result.ok) {
        const data = result.data;
        setList(data.items ?? []);
        setOauth(data.oauth === true);
        setCrystal(project ? data.state === "ready" : data.crystal === true);
        setSiteEndpoint(data.siteEndpoint ?? "");
        setState(data.state);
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
    setPrepare(false);
    setRelease(false);
    setRedirect("");
  }

  async function create() {
    if (loading || (project && (state !== "ready" || !site)) || busy || !name.trim() || (site ? !crystal : !selected.length)) return;
    setBusy(true);
    setError("");
    const siteScopes = ["site:read"];
    if (prepare) siteScopes.push("site:prepare");
    if (prepare && chatGPT && release) siteScopes.push("site:release");
    const result = await apiFetch<{ connection: Connection; token: string }>(path, {
      method: "POST", body: { name: name.trim(), scopes: site ? siteScopes : selected, redirectUri: redirect.trim() },
    });
    setBusy(false);
    if (!result.ok) return setError(describeApiError(result.error));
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

  return { project, state, retry, prepare, release, setRelease, chatGPT, crystal, site, oauth, redirect, clientId, query, client, approve,
    setPrepare: (enabled: boolean) => { setPrepare(enabled); setRelease(false); },
    setRedirect: (url: string) => { setRedirect(url); setRelease(false); },
    setSite: (enabled: boolean) => { resetSiteAccess(); setSite(enabled); setError(""); },
    cancelEdit: () => { resetSiteAccess(); setEditing(false); setError(""); },
    cancel: () => setParams({}, { replace: true }), list, loading, busy, error, editing, name, selected, secret, copied,
    endpoint: site && siteEndpoint ? siteEndpoint : new URL(`${API_URL}/mcp${site ? "/site" : ""}`, window.location.origin).href,
    setName, setEditing, toggle, create, revoke, copy, dismiss: () => { setSecret(""); setCopied(""); } };
}
