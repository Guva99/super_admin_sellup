export type RoleKey = "OWNER" | "ADMIN" | "MANAGER" | "DEVELOPER" | "SUPPORT";

/** Сотрудник SellUp — пользователь админки (`User` в Swagger). */
export interface User {
  id: string;
  email: string;
  fullName: string;
  roleId: string;
  roleKey: RoleKey;
  status: "ACTIVE" | "DISABLED";
  createdAt: string;
}

export interface Role {
  id: string;
  key: RoleKey;
  name: string;
}

/** Данные формы «Добавить сотрудника». */
export interface NewUserInput {
  email: string;
  fullName: string;
  password: string;
  roleId: string;
}

export const ROLE_LABEL: Record<RoleKey, string> = {
  OWNER: "Владелец",
  ADMIN: "Администратор",
  MANAGER: "Менеджер",
  DEVELOPER: "Разработчик",
  SUPPORT: "Поддержка",
};

/** Добавлять и удалять сотрудников бэкенд разрешает владельцу и администратору. */
export const canManageTeam = (roleKey: string | undefined): boolean => roleKey === "OWNER" || roleKey === "ADMIN";

/** Платежи вносит и удаляет тот же круг, что ведёт команду: владелец и администратор. */
export const canRecordPayments = canManageTeam;

/** Посещаемость сайта бэкенд отдаёт владельцу и администратору (/analytics/*). */
export const canViewSiteTraffic = canManageTeam;

/** Статьи блога лендинга бэкенд даёт писать владельцу и администратору (/blog/*). */
export const canEditBlog = canManageTeam;

/** Модули клиента включают владелец, администратор и менеджер (RolesManageOps). */
export const canManageClientModules = (roleKey: string | undefined): boolean =>
  roleKey === "OWNER" || roleKey === "ADMIN" || roleKey === "MANAGER";

/** Состав совпадает с ZIPProjectRoles в Control Plane. */
export const canManageZIPProject = (roleKey: string | undefined): boolean =>
  canManageTeam(roleKey) || roleKey === "DEVELOPER";

/** Владелец: удаление бизнеса и переименование ключа задач — только он. */
export const isOwner = (roleKey: string | undefined): boolean => roleKey === "OWNER";
