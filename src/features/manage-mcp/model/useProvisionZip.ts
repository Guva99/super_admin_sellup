import { useState } from "react";
import { apiFetch, describeApiError } from "@/shared/api";

type Issued = {
  name: string;
  operator: boolean;
  url: string;
  expiresAt: string;
};

export function useProvisionZip(projectId: string, allowOperator: boolean) {
  const [name, setName] = useState("");
  const [redirectUri, setRedirectUri] = useState("https://chatgpt.com/connector_platform_oauth_redirect");
  const [release, setRelease] = useState(false);
  const [operator, setOperator] = useState(false);
  const [issued, setIssued] = useState<Issued>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function provision() {
    if (busy || !name.trim() || !redirectUri.trim()) return;
    setError("");
    setBusy(true);
    try {
      const result = await apiFetch<Issued>(`/clients/${encodeURIComponent(projectId)}/zip-mcp`, {
        method: "POST",
        body: { name: name.trim(), redirectUri: redirectUri.trim(), operator: allowOperator && operator, release },
      });
      if (!result.ok) {
        switch (result.error.status) {
          case 400: return setError("Проверьте название и адрес возврата из ChatGPT.");
          case 403: return setError("Проверьте права на проект и доступность редактирования сайта.");
          case 404:
          case 409: return setError("Проверьте, что у клиента запущен сайт из ZIP и доступна ERP.");
          default: return setError(describeApiError(result.error));
        }
      }
      if (!result.data.url.startsWith("https://")) return setError("Адрес ERP недоступен.");
      setIssued(result.data);
    } finally {
      setBusy(false);
    }
  }

  return { name, setName, redirectUri, setRedirectUri, release, setRelease, operator, setOperator,
    allowOperator, issued, busy, error, provision, reset() {
      setIssued(undefined);
      setName("");
      setOperator(false);
      setRelease(false);
    } };
}
