import { useState } from "react";
import { useClients, type Client, type ClientOwner } from "@/entities/client";
import { useSession } from "@/entities/session";
import { canManageClientModules } from "@/entities/user";
import { describeApiError } from "@/shared/api";

export type OwnerDraft = ClientOwner;

export interface EditClientOwnerController {
  /** Править карточку бэкенд даёт владельцу, администратору и менеджеру (RolesManageOps). */
  canEdit: boolean;
  isOpen: boolean;
  draft: OwnerDraft;
  /** В форме есть изменения, которые не сохранены. */
  isDirty: boolean;
  /** Почта поменялась — владельцу придётся входить с новой. */
  emailChanged: boolean;
  isSaving: boolean;
  error: string | null;
  open: () => void;
  close: () => void;
  patch: (patch: Partial<OwnerDraft>) => void;
  save: () => void;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const normaliseEmail = (email: string) => email.trim().toLowerCase();

/**
 * Правка владельца бизнеса в шапке карточки: имя, почта, телефон.
 * Почта владельца — это и его логин в кабинет и админку, поэтому бэкенд
 * меняет вход вместе с карточкой и не пускает почту, занятую другим входом.
 * На сервер уходят только изменённые поля.
 */
export function useEditClientOwner(client: Client): EditClientOwnerController {
  const { updateOwner } = useClients();
  const { user } = useSession();
  const canEdit = canManageClientModules(user?.roleKey);
  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState<OwnerDraft>(client.owner);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const changes: Partial<OwnerDraft> = {};
  if (draft.name.trim() !== client.owner.name) changes.name = draft.name;
  if (normaliseEmail(draft.email) !== normaliseEmail(client.owner.email)) changes.email = normaliseEmail(draft.email);
  if (draft.phone.trim() !== client.owner.phone) changes.phone = draft.phone;
  const isDirty = Object.keys(changes).length > 0;

  const save = async () => {
    if (isSaving) return;
    if (!isDirty) {
      setIsOpen(false);
      return;
    }
    if (changes.email !== undefined && !EMAIL_RE.test(changes.email)) {
      setError("Укажите корректный email");
      return;
    }
    setIsSaving(true);
    setError(null);
    const result = await updateOwner(client.id, changes);
    setIsSaving(false);
    if (!result.ok) {
      setError(describeApiError(result.error));
      return;
    }
    setIsOpen(false);
  };

  return {
    canEdit,
    isOpen,
    draft,
    isDirty,
    emailChanged: changes.email !== undefined,
    isSaving,
    error,
    open: () => {
      setDraft(client.owner);
      setError(null);
      setIsOpen(true);
    },
    close: () => setIsOpen(false),
    patch: (next) => setDraft((prev) => ({ ...prev, ...next })),
    save,
  };
}
