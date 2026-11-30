import { useState, type ComponentPropsWithRef } from "react";
import { Eye, EyeOff } from "lucide-react";

type PasswordInputProps = Omit<ComponentPropsWithRef<"input">, "type">;

/**
 * Поле пароля с кнопкой «показать». Все пропсы и ref уходят во внутренний
 * `<input>`, поэтому поле подменяет обычный `<input type="password">` один к одному;
 * `className` — классы самого поля, справа к ним добавляется место под кнопку.
 */
export function PasswordInput({ className = "", ref, ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input {...props} ref={ref} type={visible ? "text" : "password"} className={`${className} pr-9`} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Скрыть пароль" : "Показать пароль"}
        title={visible ? "Скрыть пароль" : "Показать пароль"}
        // Без tabIndex=-1 Tab из поля пароля уходил бы на кнопку, а не на следующее поле формы.
        tabIndex={-1}
        className="absolute inset-y-0 right-0 flex items-center px-2.5 text-ink-400 hover:text-ink-600"
      >
        {visible ? <EyeOff size={15} /> : <Eye size={15} />}
      </button>
    </div>
  );
}
