import type { ApiError } from "./result";

/**
 * Перевод сообщений бэкенда для показа пользователю. Бэкенд отдаёт
 * стабильные английские тексты (backend/internal/http/respond.go) —
 * сопоставляем по тексту, остальное — общий текст по коду ошибки.
 */
const MESSAGES: Record<string, string> = {
  "invalid credentials": "Неверный email или пароль",
  "email and password are required": "Введите email и пароль",
  forbidden: "Недостаточно прав для этого действия",
  "companyName is required": "Укажите название бизнеса",
  "companyName is too long": "Название бизнеса слишком длинное",
  "ownerEmail must be a valid email": "Укажите корректный email владельца",
  "planId must reference an active plan": "Выбранный тариф недоступен — выберите другой",
  "customPrice must be greater than 0 for a custom plan": "Укажите сумму в месяц для кастомного тарифа",
  "onboarding step title is required": "У каждого этапа онбординга должно быть название",
  "client in this status can't be moved in the pipeline": "Клиента в этом статусе нельзя двигать по воронке",
  "plan name is required": "Укажите название тарифа",
  "plan prices can't be negative": "Цены тарифа не могут быть отрицательными",
  "task title is required": "Укажите название задачи",
  "clientId must reference an existing client": "Бизнес не найден — возможно, его удалили",
  "assigneeId must reference an existing user": "Исполнитель не найден — выберите другого",
  "onboardingStepId must reference a step of the task's client": "Этап онбординга не найден",
  "this onboarding step already has a task": "Этот этап уже есть в задачах",
  "task key must be 1 to 10 English letters": "Ключ — до 10 английских букв, без цифр",
  "this task key is reserved for tasks without a business": "Ключ SC занят внутренними задачами — выберите другой",
  "this task key is already used by another business": "Такой ключ уже занят другим бизнесом",
  "only an owner can change the task key of a business that already has tasks": "Менять ключ у бизнеса с задачами может только владелец",
  "can't derive a free task key from this company name": "Не удалось подобрать свободный ключ — задайте его вручную",
  "taskKey can't be combined with other fields": "Ключ сохраняется отдельно от других полей",
  "a comment needs text or at least one file": "Напишите текст или прикрепите файл",
  "only the author can change a comment": "Менять и удалять комментарий может только его автор",
  "a file is larger than 10 MB": "Файл больше 10 МБ",
  "upload is larger than 25 MB": "Файлы вместе больше 25 МБ",
  "this file type is not allowed": "Такой тип файла прикрепить нельзя",
  "a valid email is required": "Укажите корректный email",
  "password must be between 8 and 72 characters": "Пароль — от 8 до 72 символов",
  "fullName is required": "Укажите имя",
  "a user with this email already exists": "Сотрудник с таким email уже есть",
  "you cannot delete your own account": "Нельзя удалить свой аккаунт",
  "only an owner can delete owners": "Удалить владельца может только владелец",
  "cannot delete the last active owner": "Нельзя удалить последнего владельца",
  "amount must be greater than 0": "Сумма должна быть больше нуля",
  "amount must be a number": "Сумма должна быть числом",
  "paidAt must be a date in YYYY-MM-DD format": "Укажите дату платежа",
  "a receipt must be an image or a PDF": "Чек — картинка или PDF",
  "file content does not match its extension": "Содержимое файла не совпадает с расширением",
  "attachmentIds must be your own files that are not attached yet": "Вложения черновика устарели — прикрепите файлы заново",
  // Регистрация бизнеса и кабинет.
  "this address is already taken": "Этот адрес уже занят — выберите другой",
  "an account with this email already exists": "Кабинет с этой почтой уже есть — войдите или восстановите пароль",
  "address must be 3–30 Latin letters, digits or hyphens, starting and ending with a letter or digit":
    "Адрес — от 3 до 30 латинских букв, цифр или дефисов",
  "this address is reserved": "Этот адрес зарезервирован — выберите другой",
  "planCode must be one of the tariffs on the site": "Выберите тариф",
  "phone must have 10 to 15 digits": "Телефон — от 10 до 15 цифр",
  "the link is invalid or expired": "Ссылка недействительна или устарела — запросите новую",
  "opening the admin from the cabinet is not configured": "Вход в админку из кабинета пока не настроен — напишите менеджеру",
  "the shop has no address yet": "У магазина ещё нет адреса — он появится перед запуском",
  "the shop is not available": "Магазин сейчас недоступен — напишите менеджеру",
  "only the owner can open the shop's admin": "Открыть админку из кабинета может только владелец",
  "the business has an external installation — detach it first": "У клиента привязана существующая установка — сначала отвяжите её",
  "external installation needs an https admin address and a name of 3–30 Latin letters, digits or hyphens":
    "Нужен адрес админки с https:// и имя установки — 3–30 латинских букв, цифр или дефисов",
  "no cell is registered": "Нет ни одной ячейки — зарегистрируйте сервер (POST /cells)",
  "no release is published": "Нет опубликованного релиза — сначала опубликуйте релиз",
  "the latest release has no admin or storefront image": "В последнем релизе нет образа админки или витрины",
  "set the business's address before creating the installation": "Сначала задайте адрес магазина",
  "an installation task is already in progress for this client": "Установка уже создаётся — дождитесь результата",
  "set the business's address before sending access": "Сначала задайте адрес магазина",
  "the business has no owner email to send access to": "У бизнеса не указана почта владельца",
  "slug can't be combined with other fields": "Адрес сохраняется отдельно от других полей",
  // Владелец бизнеса, смена пароля в кабинете, вход оператора в админку клиента.
  EMAIL_TAKEN: "Эта почта уже используется",
  "this email is already taken": "Эта почта уже используется",
  WRONG_PASSWORD: "Текущий пароль неверный",
  "current password is wrong": "Текущий пароль неверный",
  VALIDATION: "Проверьте введённые данные",
  "the shop is not installed yet": "Установка магазина ещё не работает",
  "too many requests, try again later": "Слишком много попыток — подождите минуту",
  // Свой сайт клиента (архив готовой сборки).
  SITE_BUNDLES_OFF: "Загрузка сайтов не настроена на сервере",
  NOT_PRO: "Свой сайт доступен только на тарифе Pro",
  CUSTOM_SITE_OFF: "Модуль «Свой сайт» у клиента выключен",
  NO_INSTALLATION: "У клиента нет установки на сервере — сначала создайте её",
  BUNDLE_TOO_LARGE: "Архив больше 100 МБ",
  NOT_ZIP: "Это не zip-архив",
  RATE_LIMITED: "Слишком много загрузок за сутки — попробуйте завтра",
  BUNDLE_NOT_READY: "Эту версию нельзя опубликовать: она не прошла проверку или уже публикуется",
  BUNDLE_PURGED: "Архив этой версии больше не хранится — загрузите его заново",
  NO_PREVIOUS_BUNDLE: "Откатываться не на что — это первая опубликованная версия",
  NO_BUNDLE: "Сначала опубликуйте архив",
  INVALID_MODE: "Неизвестный режим сайта",
};

const BY_CODE: Record<ApiError["code"], string> = {
  bad_request: "Проверьте введённые данные",
  unauthorized: "Сессия закончилась, войдите снова",
  forbidden: "Недостаточно прав",
  not_found: "Не найдено",
  conflict: "Конфликт с текущими данными",
  network: "Не удалось связаться с сервером",
  unknown: "Что-то пошло не так. Попробуйте ещё раз",
};

export function describeApiError(error: ApiError): string {
  return MESSAGES[error.message] ?? BY_CODE[error.code];
}
