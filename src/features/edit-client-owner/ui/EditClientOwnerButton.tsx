import { AlertCircle, Pencil, X } from "lucide-react";
import { ModalOverlay, useModalClose } from "@/shared/ui";
import type { EditClientOwnerController } from "../model/useEditClientOwner";

const INPUT =
  "w-full px-3 py-2 text-sm border border-ink-200 rounded-lg outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-50 transition-colors placeholder:text-ink-300";
const LABEL = "text-xs font-medium text-ink-600 block mb-1.5";

/** Карандаш у блока «Владелец» в шапке карточки и окно правки. */
export function EditClientOwnerButton({ controller }: { controller: EditClientOwnerController }) {
  if (!controller.canEdit) return null;
  return (
    <>
      <button
        type="button"
        onClick={controller.open}
        title="Изменить владельца"
        aria-label="Изменить владельца"
        className="text-ink-300 hover:text-brand-500 transition-colors"
      >
        <Pencil size={11} />
      </button>

      {controller.isOpen && (
        <ModalOverlay onClose={controller.close} unsaved={controller.isDirty}>
          <OwnerForm controller={controller} />
        </ModalOverlay>
      )}
    </>
  );
}

function OwnerForm({ controller }: { controller: EditClientOwnerController }) {
  const { draft, emailChanged, isSaving, error, patch, save } = controller;
  // Крестик и «Отмена» — через ту же проверку несохранённого, что Esc и клик мимо.
  const close = useModalClose(controller.close);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
      noValidate
      className="w-full max-w-sm bg-surface rounded-2xl shadow-2xl border border-ink-200 overflow-hidden"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between px-5 py-4 border-b border-ink-100">
        <h2 className="text-sm font-semibold text-ink-900">Владелец</h2>
        <button type="button" onClick={close} aria-label="Закрыть" className="text-ink-400 hover:text-ink-600">
          <X size={16} />
        </button>
      </div>

      <div className="p-5 space-y-4">
        <div>
          <label htmlFor="owner-name" className={LABEL}>Имя</label>
          <input id="owner-name" autoFocus type="text" value={draft.name} onChange={(e) => patch({ name: e.target.value })} placeholder="Иван Петров" className={INPUT} />
        </div>
        <div>
          <label htmlFor="owner-email" className={LABEL}>Email</label>
          <input id="owner-email" type="email" value={draft.email} onChange={(e) => patch({ email: e.target.value })} placeholder="owner@company.ru" className={INPUT} />
          {emailChanged && (
            <p className="text-[11px] text-amber-600 mt-1">
              Это и логин владельца: войти он сможет только с новой почтой, текущие сессии закончатся. Пароль прежний.
            </p>
          )}
        </div>
        <div>
          <label htmlFor="owner-phone" className={LABEL}>Телефон</label>
          <input id="owner-phone" type="tel" value={draft.phone} onChange={(e) => patch({ phone: e.target.value })} placeholder="+7 900 000-00-00" className={INPUT} />
        </div>

        {error && (
          <div role="alert" className="flex items-start gap-2 px-3 py-2 rounded-lg bg-red-50 border border-red-100 text-xs text-red-600">
            <AlertCircle size={13} className="flex-shrink-0 mt-px" />
            <span>{error}</span>
          </div>
        )}
      </div>

      <div className="px-5 pb-5 flex gap-2 justify-end border-t border-ink-100 pt-4">
        <button type="button" onClick={close} className="px-4 py-2 text-xs text-ink-500 hover:text-ink-700 rounded-lg hover:bg-ink-50 transition-colors">
          Отмена
        </button>
        <button
          type="submit"
          disabled={isSaving}
          className="px-5 py-2 text-xs font-medium bg-brand-500 hover:bg-brand-600 disabled:bg-ink-200 disabled:text-ink-400 text-white rounded-lg transition-colors"
        >
          {isSaving ? "Сохраняем…" : "Сохранить"}
        </button>
      </div>
    </form>
  );
}
