// Run from the Console root with Chrome and playwright-core installed.
// All network requests are intercepted. No server, customer project or login needed.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { build } from "vite";
import tailwind from "@tailwindcss/vite";

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE || "playwright-core");
const entry = resolve("src/zip-fixture.tsx");
const fixture = `
import {createRoot} from "react-dom/client";
import {BrowserRouter} from "react-router-dom";
import {SessionProvider} from "@/entities/session";
import {McpPanel,useMcp,ProvisionZip,useProvisionZip} from "@/features/manage-mcp";
import "./index.css";
function Setup() {
  const c=useProvisionZip("client",false);
  return <ProvisionZip controller={c}/>;
}
function Card() {
  const c=useMcp(location.pathname==="/integrations"?undefined:"client");
  return <main className="mx-auto max-w-5xl p-4"><McpPanel controller={c} /></main>
}
createRoot(document.querySelector("#root")).render(<BrowserRouter><SessionProvider>{location.pathname==="/setup"?<Setup/>:<Card/>}</SessionProvider></BrowserRouter>);
`;
const built = await build({
  configFile: false, logLevel: "error", resolve: { alias: { "@": resolve("src") } },
  define: { "import.meta.env.VITE_API_URL": JSON.stringify("https://console.test") },
  plugins: [tailwind(), { name: "fixture", resolveId: (id) => id === entry ? id : null,
    load: (id) => id === entry ? fixture : null }],
  build: { write: false, rolldownOptions: { input: entry } },
});
const files = built.output;
const script = files.find((item) => item.type === "chunk" && item.isEntry).code;
const css = files.filter((item) => item.fileName.endsWith(".css")).map((item) => item.source).join("\n");
const browser = await chromium.launch({ channel: "chrome", chromiumSandbox: true });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const card = "/clients/client/mcp-connections";
  const proposal = { id: "p1", name: "Chef", pageId: "home", expiresAt: "2030-01-01" };
  const connection = { id: "test", ownerId: "owner", name: "Chef", expiresAt: "2030-01-01",
    scopes: ["site:zip:client:tenant:upload:custom-editor:chef.test", "zip:prepare"],
    redirectUri: "https://chatgpt.com/connector_platform_oauth_redirect" };
  let editable = true, accepted = false, revoked = false, requestBody;
  await page.addInitScript(() => {
    if (window !== window.top) return;
    localStorage.setItem("sellup.user", JSON.stringify({ id: "owner" }));
    localStorage.setItem("sellup.session", JSON.stringify({ refreshTokenExpiresAt: "2030-01-01" }));
  });
  await page.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    const path = url.pathname;
    const json = (value) => route.fulfill({ json: value });
    if (url.origin !== "https://console.test") return route.abort();
    if (req.resourceType() === "document") return route.fulfill({ contentType: "text/html",
      body: '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>' +
        css + '</style><div id="root"></div><script type="module" src="/test.js"></script>' });
    if (path === "/test.js") return route.fulfill({ body: script, contentType: "application/javascript" });
    if (path === "/mcp-connections") return json({ items: [connection], oauth: true });
    if (path === "/clients/client/zip-mcp" && req.method() === "POST") {
      requestBody = req.postDataJSON();
      return json({ ...requestBody, url:"https://admin.test/zip-mcp", expiresAt:"2030-01-01" });
    }
    if (path === card && req.method() === "GET") return json({ items: [], state: "ready", oauth: true,
      zip: { readScope: editable ? connection.scopes[0] : "site:zip:client:tenant:upload:custom:chef.test", version: 3, host: "chef.test", design: true, editable, mode: "custom" } });
    if (path === card && req.method() === "POST") {
      requestBody = req.postDataJSON();
      return json({ connection, token: "fake-fixture" });
    }
    if (path === card + "/test" && req.method() === "DELETE") {
      revoked = true;
      return route.fulfill({ status: 204 });
    }
    if (path === card + "/proposals") return json(accepted ? [] : [proposal]);
    if (path === card + "/proposals/p1") return json({ proposal,
      changes: proposal.design ? [{key: "1 · index.html", before: "<div>Old</div>", after: "<section>Layout</section>"}] : [{ key: "shared/header/title/text", before: "Меню", after: "Новое меню" }],
      pages: [{ pageId: "home", title: "Главная", file: "index.html" }, { pageId: "more", title: "Ещё", file: "more.html" }],
      preview: url.search ? "<h1>Новое меню</h1><script>document.body.innerText='bad'</script>" : "" });
    if (path === card + "/proposals/p1/accept" && req.method() === "POST") {
      accepted = true;
      if (proposal.design) return json({ bundleVersion: 18 });
      return route.fulfill({ status: 204 });
    }
    return route.abort();
  });
  const click = (name) => page.getByRole("button", { name, exact: true }).click();
  const open = () => page.goto("https://console.test/clients/client/mcp");
  const checkWidth = async () => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.goto("https://console.test/setup");
  await page.getByLabel("Название подключения").fill("Chef");
  assert.equal(await page.getByRole("checkbox").count(), 1);
  await click("Создать подключение");
  await page.getByRole("link", {name:"https://admin.test/zip-mcp"}).waitFor();
  assert.deepEqual(requestBody, {name:"Chef", redirectUri:connection.redirectUri, operator:false, release:false});
  assert.equal(await page.getByText("fake-fixture").count(), 0);
  await open();
  await page.getByText("https://console.test/mcp/zip").waitFor();
  await click("Подключить");
  await page.getByLabel("Название подключения").fill("Chef");
  await page.getByLabel("Адрес возврата OAuth").fill(connection.redirectUri);
  assert.equal(await page.getByLabel("Редактирование HTML и CSS").isChecked(), false);
  await page.getByLabel("Разрешить предлагать изменения полей").check();
  await click("Создать подключение ChatGPT");
  await page.getByText("fake-fixture").waitFor();
  assert.deepEqual(requestBody.scopes, connection.scopes);
  assert.equal(requestBody.redirectUri, connection.redirectUri);
  await click("Ключ сохранён");
  await page.getByRole("button", { name: /home · Chef/ }).click();
  await page.getByText("Затронутые страницы · 2").waitFor();
  await click("Главная · index.html");
  await page.frameLocator("iframe").getByRole("heading", { name: "Новое меню" }).waitFor();
  assert.equal(await page.locator("iframe").getAttribute("sandbox"), "");
  const previewFrame = page.frames().find((frame) => frame.parentFrame());
  assert.equal(await previewFrame.evaluate(() => {
    try { return window.localStorage.length; } catch (error) { return error.name; }
  }), "SecurityError");
  await checkWidth();
  if (process.env.ZIP_QA_DIR) await page.screenshot({path: resolve(process.env.ZIP_QA_DIR,"desktop.png"),fullPage:true});
  await page.setViewportSize({ width: 360, height: 780 });
  await checkWidth();
  if (process.env.ZIP_QA_DIR) await page.screenshot({path: resolve(process.env.ZIP_QA_DIR,"mobile.png"),fullPage:true});
  await click("Принять в черновик");
  await page.getByText(/Изменения сохранены/).waitFor();
  assert.ok(accepted);
  page.once("dialog", (d) => d.accept());
  await click("Отозвать");
  await page.getByText(/Доступ отозван/).waitFor();
  assert.ok(revoked);
  editable = false;
  await open();
  await click("Подключить");
  await click("Ключ Bearer");
  assert.equal(await page.getByRole("checkbox").count(), 1);
  assert.equal(await page.getByLabel("Редактирование HTML и CSS").isChecked(), false);
  await page.getByLabel("Название подключения").fill("Reader");
  await click("Создать ключ");
  await page.getByText("fake-fixture").waitFor();
  assert.deepEqual(requestBody.scopes, ["site:zip:client:tenant:upload:custom:chef.test"]);
  assert.equal(requestBody.redirectUri, "");
  accepted = false;
  proposal.design = true;
  proposal.pageId = "index.html";
  await open();
  await click("Подключить");
  await click("Ключ Bearer");
  await page.getByLabel("Название подключения").fill("Design");
  await page.getByLabel("Редактирование HTML и CSS").check();
  await click("Создать ключ");
  await page.getByText("fake-fixture").waitFor();
  assert.deepEqual(requestBody.scopes, ["site:zip:client:tenant:upload:custom:chef.test", "zip:design"]);
  await click("Ключ сохранён");
  await page.getByRole("button", { name: /index.html · Chef/ }).click();
  await page.getByText("<section>Layout</section>", { exact: true }).waitFor();
  await click("Главная · index.html");
  await click("Телефон · 390");
  assert.equal((await page.locator("iframe").boundingBox()).width, 390);
  await checkWidth();
  await click("Компьютер · 1440");
  assert.equal((await page.locator("iframe").boundingBox()).width, 1440);
  await checkWidth();
  await click("По ширине");
  if (process.env.ZIP_QA_DIR) await page.screenshot({path: resolve(process.env.ZIP_QA_DIR,"design.png"),fullPage:true});
  page.once("dialog", (d) => d.dismiss());
  await click("Сохранить отдельную сборку ZIP");
  assert.equal(accepted, false);
  page.once("dialog", (d) => d.accept());
  await click("Сохранить отдельную сборку ZIP");
  await page.getByText(/Сборка №18 готова/).waitFor();
  assert.equal(await page.getByRole("link", { name: "Открыть сборки сайта" }).getAttribute("href"), "/clients/client/site");
  assert.ok(accepted);
  const auth = new URLSearchParams({ client_id: "test", redirect_uri: connection.redirectUri });
  await page.goto("https://console.test/integrations?mcp=" + encodeURIComponent(auth.toString()));
  await page.getByText("Разрешить доступ к сайту из ZIP?").waitFor();
  await page.getByText(/ZIP · chef.test/).waitFor();
  assert.deepEqual(errors, []);
  console.log("ZIP Console passed: OAuth, Bearer, review, sandbox, 1280/360, design 390/1440, acceptance, revoke, consent");
} finally {
  await browser.close();
}
