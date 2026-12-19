import { ArrowLeft, ExternalLink, Mail, Phone, Plus } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ClientAvatar, CLIENT_NICHE_LABEL, StatusBadge, useClient, type Client } from "@/entities/client";
import { useSession } from "@/entities/session";
import { canManageTeam, canManageZIPProject } from "@/entities/user";
import { McpPanel, useMcp, ProvisionZip, useProvisionZip } from "@/features/manage-mcp";
import { TaskPriorityIcon, useTasks, type Task } from "@/entities/task";
import { DeleteClientButton } from "@/features/delete-client";
import { EditClientOwnerButton, useEditClientOwner } from "@/features/edit-client-owner";
import { ClientTaskKey } from "@/features/edit-client-task-key";
import { useOnboardingActions } from "@/features/manage-onboarding";
import { OpenClientAdminButton, useOpenClientAdmin } from "@/features/open-client-admin";
import { ClientAccess, ClientInstallation, ClientRequestSummary } from "@/features/send-client-access";
import { AdvancedBuilderSwitch, ClientModules, useToggleClientModules, type ToggleClientModulesController } from "@/features/toggle-client-module";
import { ClientSite, useConnectClientSite } from "@/features/connect-client-site";
import { ClientSiteArticles, useClientSiteArticlesBlock } from "@/features/client-site-articles";
import { ClientDomains, useConnectClientDomain } from "@/features/connect-client-domain";
import { formatMoney, useUiActions } from "@/shared/lib";
import { ClientOverview } from "@/widgets/client-overview";
import { ClientOnboarding } from "@/widgets/client-onboarding";
import { ClientBilling } from "@/widgets/client-billing";
import { ClientUsage } from "@/widgets/client-usage";
import { ClientTasks } from "@/widgets/client-tasks";
import { ClientHistory } from "@/widgets/client-history";

const TABS = [
  { id: "connection", label: "Подключение" },
  { id: "site", label: "Сайт" },
  { id: "mcp", label: "MCP" },
  { id: "overview", label: "Обзор" },
  { id: "onboarding", label: "Онбординг" },
  { id: "billing", label: "Биллинг" },
  { id: "usage", label: "Использование" },
  { id: "tasks", label: "Задачи" },
  { id: "history", label: "История" },
] as const;

type TabId = (typeof TABS)[number]["id"];

/**
 * Первая вкладка — то, ради чего менеджер чаще всего открывает клиента:
 * установка, доступ и модули админки.
 */
const DEFAULT_TAB: TabId = "connection";

const isTabId = (value: string | undefined): value is TabId =>
  TABS.some((tab) => tab.id === value);

const CARD = "bg-surface border border-ink-200 rounded-xl p-5";

export default function ClientDetailPage() {
  // Вкладка — часть адреса (/clients/:clientId/:tab), поэтому на конкретную
  // вкладку конкретного клиента можно дать ссылку.
  const { clientId, tab } = useParams<{ clientId: string; tab?: string }>();
  const navigate = useNavigate();
  const client = useClient(clientId);
  const { user } = useSession();
  const staffMcp = canManageTeam(user?.roleKey);
  const canManageMcp = staffMcp || canManageZIPProject(user?.roleKey);
  const { tasks, updateTask, deleteTask } = useTasks();
  const { openCreateTask } = useUiActions();
  const { updateStep, addStepToTasks, removeStepFromTasks } = useOnboardingActions();
  const modules = useToggleClientModules(clientId ?? "");

  const activeTab: TabId = isTabId(tab) ? tab : DEFAULT_TAB;
  const goToTab = (next: TabId) =>
    navigate(next === DEFAULT_TAB ? `/clients/${clientId}` : `/clients/${clientId}/${next}`);

  if (!client) return <div className="p-8 text-ink-400">Клиент не найден</div>;

  // Подзадачи живут внутри своих задач, в списке бизнеса им места нет.
  const clientTasks = tasks.filter((t) => t.clientId === clientId && t.parentId === null);
  const openTasks = clientTasks.filter((t) => t.status !== "done");

  return (
    <div className="h-full overflow-y-auto">
      <ClientHeader
        client={client}
        onAddTask={() => openCreateTask({ clientId })}
        onDeleted={() => navigate("/clients")}
      />

      <div className="sticky top-0 z-10 bg-surface border-b border-ink-200 px-6">
        <nav className="flex gap-0 overflow-x-auto">
          {TABS.filter((t) => t.id !== "mcp" || canManageMcp).map((t) => (
            <button
              key={t.id}
              aria-current={activeTab === t.id ? "page" : undefined}
              onClick={() => goToTab(t.id)}
              className={`px-4 py-3.5 text-xs font-medium whitespace-nowrap border-b-2 transition-colors ${
                activeTab === t.id
                  ? "border-brand-500 text-brand-600"
                  : "border-transparent text-ink-500 hover:text-ink-700 hover:border-ink-300"
              }`}
            >
              {t.label}
              {t.id === "tasks" && openTasks.length > 0 && (
                <span className="ml-1.5 px-1.5 py-0.5 text-[9px] bg-brand-100 text-brand-500 rounded-full font-semibold">
                  {openTasks.length}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>

      <div className="p-6">
        {activeTab === "connection" && (
          <div className="space-y-8">
            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              <div className={CARD}>
                <ClientInstallation client={client} />
              </div>
              <div className={CARD}>
                <ClientAccess client={client} />
              </div>
              <div className={`${CARD} md:col-span-2 xl:col-span-1`}>
                {client.request ? (
                  <ClientRequestSummary request={client.request} />
                ) : (
                  <OpenTasks tasks={openTasks} onOpenAll={() => goToTab("tasks")} />
                )}
              </div>
            </div>
            <ClientModules controller={modules} />
          </div>
        )}
        {activeTab === "site" && <ClientSiteTab client={client} modules={modules} />}
        {activeTab === "mcp" && (canManageMcp
          ? (staffMcp ? <ClientMcpTab key={client.id} projectId={client.id} />
            : <ZipSetup key={client.id} projectId={client.id} allowOperator={false} />)
          : <p role="alert" className="text-sm text-ink-600">Управлять MCP могут владелец и администратор Console.</p>)}
        {activeTab === "overview" && <ClientOverview client={client} />}
        {activeTab === "onboarding" && (
          <ClientOnboarding
            client={client}
            tasks={tasks}
            onUpdateStep={(stepId, patch) => updateStep(client.id, stepId, patch)}
            onAddToTasks={(step) => addStepToTasks(client.id, step)}
            onRemoveFromTasks={removeStepFromTasks}
          />
        )}
        {activeTab === "billing" && <ClientBilling client={client} />}
        {activeTab === "usage" && <ClientUsage client={client} />}
        {activeTab === "tasks" && (
          <ClientTasks
            tasks={clientTasks}
            onAddTask={() => openCreateTask({ clientId })}
            onOpenTask={(id) => navigate(`/tasks/${id}`)}
            onStatusChange={(id, status) => updateTask(id, { status })}
            onDeleteTask={deleteTask}
          />
        )}
        {activeTab === "history" && <ClientHistory client={client} onOpenTask={(id) => navigate(`/tasks/${id}`)} />}
      </div>
    </div>
  );
}

// Ключ по клиенту сбрасывает форму и одноразовый секрет при смене карточки.
function ZipSetup({ projectId, allowOperator }: { projectId: string; allowOperator: boolean }) {
  const controller = useProvisionZip(projectId, allowOperator);
  return <ProvisionZip controller={controller} />;
}

function ClientMcpTab({ projectId }: { projectId: string }) {
  const controller = useMcp(projectId);
  if (!controller.zip) return <div className="max-w-5xl"><McpPanel controller={controller} /></div>;
  return (
    <div className="max-w-5xl space-y-4">
      <ZipSetup projectId={projectId} allowOperator />
      {controller.list.length > 0 && (
        <details open={new URLSearchParams(location.search).has("proposal")}>
          <summary className="mb-3 cursor-pointer text-sm text-ink-600">Служебные подключения Console</summary>
          <McpPanel controller={controller} />
        </details>
      )}
    </div>
  );
}

/** Вкладка «Сайт»: хук живёт здесь, чтобы опрос шёл только пока вкладка открыта. */
function ClientSiteTab({ client, modules }: { client: Client; modules: ToggleClientModulesController }) {
  const controller = useConnectClientSite(client);
  const domains = useConnectClientDomain(client);
  // Сводку статей перечитываем, когда меняется сайт: прошла проверка
  // загрузки (статьи пришли), опубликовали, откатили, выкладка закончилась.
  const site = controller.site;
  const siteKey = site
    ? [site.desiredBundleId, site.liveBundleId, site.deploy?.taskId, site.deploy?.status, ...site.bundles.map((b) => b.status)].join(":")
    : "";
  const articles = useClientSiteArticlesBlock(client, siteKey);
  const openAdmin = useOpenClientAdmin(client);
  return (
    <div className="max-w-5xl space-y-5">
      <AdvancedBuilderSwitch controller={modules} />
      <ClientSite controller={controller} />
      <ClientSiteArticles
        controller={articles}
        openAdmin={<OpenClientAdminButton controller={openAdmin} label="Открыть статьи клиента" />}
      />
      <ClientDomains controller={domains} />
    </div>
  );
}

/** Шапка клиента на всю ширину: кто это, в каком он статусе и ключевые цифры. */
function ClientHeader({
  client,
  onAddTask,
  onDeleted,
}: {
  client: Client;
  onAddTask: () => void;
  onDeleted: () => void;
}) {
  const editOwner = useEditClientOwner(client);
  const openAdmin = useOpenClientAdmin(client);
  const connected = new Date(client.connectedAt).toLocaleDateString("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <header className="bg-surface border-b border-ink-200 px-6 pt-4 pb-5">
      <Link
        to="/clients"
        className="inline-flex items-center gap-1.5 text-xs text-ink-400 hover:text-ink-600 mb-4 transition-colors"
      >
        <ArrowLeft size={13} />
        Все клиенты
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <ClientAvatar client={client} className="w-14 h-14 rounded-2xl text-base flex-shrink-0" />
          <div className="min-w-0">
            <h1 className="text-xl font-semibold text-ink-900 leading-tight truncate">{client.name}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <StatusBadge status={client.status} className="text-[11px]" />
              {client.planName && (
                <span
                  className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                    client.planCode === "early_access"
                      ? "bg-violet-50 text-violet-700 border border-violet-200"
                      : client.planCode === "custom"
                        ? "bg-amber-50 text-amber-700"
                        : "bg-ink-100 text-ink-600"
                  }`}
                >
                  {client.planName}
                </span>
              )}
              {client.fixedPrice && (
                <span className="px-1.5 py-0.5 rounded text-[11px] font-medium bg-orange-50 text-orange-600 border border-orange-200">
                  Fix
                </span>
              )}
              <ClientTaskKey client={client} />
            </div>
          </div>
        </div>

        <div className="flex flex-shrink-0 items-center gap-2">
          <OpenClientAdminButton controller={openAdmin} />
          <button
            onClick={onAddTask}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-brand-500 hover:bg-brand-600 rounded-lg transition-colors"
          >
            <Plus size={13} />
            Добавить задачу
          </button>
          {/* Кнопки нет ни у кого, кроме владельца. */}
          <div className="w-28">
            <DeleteClientButton client={client} onDeleted={onDeleted} />
          </div>
        </div>
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <Stat label="MRR" value={client.mrr > 0 ? formatMoney(client.mrr) : "—"} mono />
        <Stat label="Ниша" value={client.niche ? CLIENT_NICHE_LABEL[client.niche] : "—"} />
        <Stat label="Размер" value={client.size || "—"} />
        <Stat label="Подключён" value={connected} />
        <Stat label="Менеджер" value={client.manager || "—"} />
        <div className="rounded-lg bg-ink-50 px-3 py-2.5 min-w-0">
          <dt className="flex items-center justify-between gap-2 text-[10px] text-ink-400 uppercase tracking-wide font-medium">
            Владелец
            <EditClientOwnerButton controller={editOwner} />
          </dt>
          <dd className="mt-1 text-sm font-medium text-ink-800 truncate">{client.owner.name || "—"}</dd>
          {client.owner.email && (
            <dd className="mt-0.5 flex items-center gap-1.5 text-[11px] text-ink-500 truncate">
              <Mail size={11} className="flex-shrink-0" />
              <span className="truncate">{client.owner.email}</span>
            </dd>
          )}
          {client.owner.phone && (
            <dd className="mt-0.5 flex items-center gap-1.5 text-[11px] text-ink-500">
              <Phone size={11} className="flex-shrink-0" />
              {client.owner.phone}
            </dd>
          )}
        </div>
      </dl>
    </header>
  );
}

function Stat({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="rounded-lg bg-ink-50 px-3 py-2.5 min-w-0">
      <dt className="text-[10px] text-ink-400 uppercase tracking-wide font-medium">{label}</dt>
      <dd className={`mt-1 text-sm font-semibold text-ink-800 truncate ${mono ? "font-mono" : ""}`}>{value}</dd>
    </div>
  );
}

/** Открытые задачи клиента — когда заявки с лендинга нет. */
function OpenTasks({ tasks, onOpenAll }: { tasks: Task[]; onOpenAll: () => void }) {
  return (
    <div>
      <button onClick={onOpenAll} className="group mb-3 flex w-full items-center justify-between">
        <h2 className="text-sm font-semibold text-ink-900">Открытые задачи</h2>
        <ExternalLink size={12} className="text-ink-300 group-hover:text-brand-500 transition-colors" />
      </button>
      {tasks.length === 0 ? (
        <p className="text-xs text-ink-400">Открытых задач нет</p>
      ) : (
        <div className="space-y-2">
          {tasks.slice(0, 5).map((t) => (
            <div key={t.id} className="flex items-center gap-2 text-xs text-ink-600">
              <TaskPriorityIcon priority={t.priority} size={12} />
              <span className="truncate">{t.title}</span>
            </div>
          ))}
          {tasks.length > 5 && <p className="text-[11px] text-ink-400">+{tasks.length - 5} ещё</p>}
        </div>
      )}
    </div>
  );
}
