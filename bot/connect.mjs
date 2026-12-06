import { readFile, writeFile } from 'node:fs/promises';

const token = process.env.TELEGRAM_BOT_TOKEN;
const secret = process.env.TELEGRAM_WEBHOOK_SECRET;

async function call(method, body) {
  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(10_000),
    body: JSON.stringify(body)
  });
  const result = await response.json();
  if (!response.ok || !result.ok) throw new Error(`${method}: код ответа Telegram ${result.error_code || response.status}.`);
  return result.result;
}

async function connect() {
  const worker = new URL(process.argv[2] || '');
  if (worker.protocol !== 'https:' || worker.username || worker.password) {
    throw new Error('Укажите HTTPS-адрес Worker.');
  }
  if (!/^[1-9]\d*:[A-Za-z0-9_-]+$/.test(token || '') || !/^[A-Za-z0-9_-]{32,256}$/.test(secret || '')) {
    throw new Error('Укажите TELEGRAM_BOT_TOKEN и TELEGRAM_WEBHOOK_SECRET в .dev.vars.');
  }
  const webhook = new URL('/telegram', worker).href;
  const bot = await call('getMe', {});
  const current = await call('getWebhookInfo', {});
  if (current.url && current.url !== webhook) {
    throw new Error('У этого токена уже настроен другой webhook. Используйте отдельного бота мастерской.');
  }
  await call('setWebhook', { url: webhook, secret_token: secret, allowed_updates: ['message'], max_connections: 1 });
  if ((await call('getWebhookInfo', {})).url !== webhook) throw new Error('Telegram не подтвердил webhook.');
  console.log(`Бот @${bot.username} подключён к Worker.`);

  if (process.argv.includes('--connect-site')) {
    const response = await fetch(new URL('/health', worker), { signal: AbortSignal.timeout(5000) });
    if (!response.ok || !(await response.json()).ready) {
      throw new Error('Для связи с сайтом укажите ADMIN_CHAT_ID в секретах Worker.');
    }
    const settingsPath = new URL('../site-settings.json', import.meta.url);
    const settings = JSON.parse(await readFile(settingsPath, 'utf8'));
    settings.telegramBot = { username: bot.username, draftEndpoint: new URL('/drafts', worker).href };
    await writeFile(settingsPath, JSON.stringify(settings, null, 2) + '\n');
    console.log('Адрес бота сохранён в site-settings.json.');
  }
}

try {
  await connect();
} catch (error) {
  // Network errors may include a URL containing the Bot API token.
  console.error(error.cause || error instanceof TypeError
    ? 'Не удалось подключиться. Проверьте адрес Worker и доступ к Telegram.'
    : error.message);
  process.exitCode = 1;
}
