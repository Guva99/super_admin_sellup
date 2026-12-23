const channels = [
  ["MAX", "MAX"],
  ["VK", "ВКонтакте"],
  ["TELEGRAM", "Telegram"],
  ["WHATSAPP", "WhatsApp"],
  ["TELEGRAM_BOT", "Telegram-бот"],
] as const;

/** Тариф даёт право на подключение, но не подтверждает авторизацию канала. */
export function formatChatChannels(keys: string[]): string {
  return channels.filter(([key]) => keys.includes(key)).map(([, label]) => label).join(", ");
}
