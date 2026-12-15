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
const path = "/mcp-connections";

interface Connection {
  id: string;
  name: string;
  ownerId: string;
  redirectUri: string;
  scopes: Scope[];
  expiresAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
}

export function useMcp() {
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
    void apiFetch<{ items: Connection[]; oauth: boolean }>(path).then((result) => {
      if (cancelled) return;
      if (result.ok) { setList(result.data.items); setOauth(result.data.oauth); }
      else setError(describeApiError(result.error));
      setLoading(false);
    });
    return () => { cancelled = true; };
  }, []);

  const query = params.get("mcp");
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

  async function create() {
    if (busy || !name.trim() || !selected.length) return;
    setBusy(true);
    setError("");
    const result = await apiFetch<{ connection: Connection; token: string }>(path, {
      method: "POST", body: { name: name.trim(), scopes: selected, redirectUri: redirect.trim() },
    });
    setBusy(false);
    if (!result.ok) return setError(describeApiError(result.error));
    setList([result.data.connection, ...list]);
    setCopied("");
    setClientId(result.data.connection.redirectUri ? result.data.connection.id : "");
    setRedirect("");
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

  return { oauth, redirect, setRedirect, clientId, query, client, approve,
    cancel: () => setParams({}, { replace: true }), list, loading, busy, error, editing, name, selected, secret, copied,
    endpoint: new URL(`${API_URL}/mcp`, window.location.origin).href,
    setName, setEditing, toggle, create, revoke, copy, dismiss: () => { setSecret(""); setCopied(""); } };
}
