import { apiFetch } from "@/shared/api";

const retry = "Не удалось подтвердить вход. Закройте другие окна подключения и попробуйте снова.";

export async function confirmErp(path: string, signal: AbortSignal, erp: string, host: string) {
  if (!host || !erp.startsWith("https://") || new URL(erp).origin !== erp || erp === window.location.origin) {
    throw new Error("Проверьте адрес ERP в настройках подключения магазина.");
  }
  const popup = window.open(erp + "/mcp", "_blank", "popup,width=520,height=640");
  if (!popup) throw new Error("Разрешите всплывающие окна для Console и повторите подключение.");

  const data = await new Promise<{ admin: string; challenge: string; proof: string }>((resolve, reject) => {
    let challenge = "";
    let pending = false;
    const timeout = window.setTimeout(() => fail("Время подтверждения истекло. Нажмите «Подключить» ещё раз."), 300000);
    const watch = window.setInterval(() => {
      if (popup.closed) fail("Окно ERP закрыто. Ключ не создан.");
    }, 500);

    function cleanup() {
      window.clearTimeout(timeout);
      window.clearInterval(watch);
      window.removeEventListener("message", receive);
      signal.removeEventListener("abort", cancel);
      popup?.close();
    }
    function fail(message: string) {
      cleanup();
      reject(new Error(message));
    }
    function cancel() { fail("Подключение отменено."); }
    async function receive(event: MessageEvent) {
      if (event.origin !== erp || event.source !== popup || signal.aborted) return;
      const msg = event.data;
      if (msg?.type === "crystal:ready" && !pending) {
        if (!challenge) {
          pending = true;
          const result = await apiFetch<{ challenge: string; adminOrigin: string; host: string }>(path + "/pair", { method: "POST", body: {} });
          pending = false;
          if (signal.aborted || popup?.closed) return;
          if (!result.ok || result.data.adminOrigin !== erp || result.data.host !== host || !/^[A-Za-z0-9_-]{43}$/.test(result.data.challenge)) return fail(retry);
          challenge = result.data.challenge;
        }
        popup?.postMessage({ type: "crystal:challenge", challenge }, erp);
      }
      if (msg?.type !== "crystal:approved" || !challenge || msg.challenge !== challenge) return;
      if (typeof msg.admin !== "string" || typeof msg.proof !== "string" || !/^[a-f0-9]{64}$/.test(msg.proof)) return fail(retry);
      cleanup();
      resolve({ admin: msg.admin, challenge, proof: msg.proof });
    }
    window.addEventListener("message", receive);
    signal.addEventListener("abort", cancel);
  });
  if (signal.aborted) return;
  const result = await apiFetch<void>(path + "/confirm", { method: "POST", body: data });
  if (!result.ok) throw new Error(retry);
}
