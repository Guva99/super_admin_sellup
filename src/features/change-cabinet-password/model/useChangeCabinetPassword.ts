import { useState } from "react";
import { cabinetApi } from "@/entities/cabinet";
import { describeApiError } from "@/shared/api";

export interface ChangeCabinetPasswordController {
  current: string;
  next: string;
  repeat: string;
  isSubmitting: boolean;
  error: string | null;
  /** Пароль только что сменён. */
  isDone: boolean;
  setCurrent: (value: string) => void;
  setNext: (value: string) => void;
  setRepeat: (value: string) => void;
  submit: () => void;
}

// Те же границы, что у бэкенда: bcrypt не смотрит дальше 72 байт.
const MIN_LENGTH = 8;
const MAX_LENGTH = 72;

/**
 * «Сменить пароль» в кабинете бизнеса (`POST /cabinet/password`). Текущий
 * пароль проверяет бэкенд; другие устройства после смены выходят, это — нет.
 */
export function useChangeCabinetPassword(): ChangeCabinetPasswordController {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [repeat, setRepeat] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDone, setIsDone] = useState(false);

  const edit = (setter: (value: string) => void) => (value: string) => {
    setter(value);
    setIsDone(false);
  };

  const submit = async () => {
    if (isSubmitting) return;
    if (!current) {
      setError("Введите текущий пароль");
      return;
    }
    if (next.length < MIN_LENGTH || next.length > MAX_LENGTH) {
      setError(`Новый пароль — от ${MIN_LENGTH} до ${MAX_LENGTH} символов`);
      return;
    }
    if (next !== repeat) {
      setError("Пароли не совпадают");
      return;
    }
    setIsSubmitting(true);
    setError(null);
    const result = await cabinetApi.changePassword(current, next);
    setIsSubmitting(false);
    if (!result.ok) {
      setError(describeApiError(result.error));
      return;
    }
    setCurrent("");
    setNext("");
    setRepeat("");
    setIsDone(true);
  };

  return {
    current,
    next,
    repeat,
    isSubmitting,
    error,
    isDone,
    setCurrent: edit(setCurrent),
    setNext: edit(setNext),
    setRepeat: edit(setRepeat),
    submit: () => void submit(),
  };
}
