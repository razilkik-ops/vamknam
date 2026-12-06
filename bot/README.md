# Бот заявок vamknam.by

У клиента и мастера отдельные личные чаты с ботом. Клиент нажимает «Запустить» по ссылке с сайта, а мастер получает заявку в Telegram. Для ответа мастер нажимает «Ответить» на нужное сообщение клиента в своём чате с ботом. Можно обмениваться текстом, фото, видео, файлами и голосовыми сообщениями.

## Подключение

1. Создайте отдельного бота через [@BotFather](https://t.me/BotFather). В корне проекта создайте локальный файл `.dev.vars` и добавьте `TELEGRAM_BOT_TOKEN` и `TELEGRAM_WEBHOOK_SECRET` в формате `ИМЯ=значение`. Для секрета вебхука подойдёт случайная строка из 64 шестнадцатеричных символов. Файл игнорируется Git.
2. Выполните `npm ci`, войдите в Cloudflare через `npx wrangler login` и разверните Worker командой `npx wrangler deploy --secrets-file .dev.vars`.
3. Подключите вебхук командой `node --env-file=.dev.vars bot/connect.mjs <HTTPS-адрес Worker>`.
4. С аккаунта мастера откройте бота, нажмите «Запустить» и отправьте `/id`. Добавьте полученное число в `.dev.vars` как `ADMIN_CHAT_ID`, затем выполните `npx wrangler secret bulk .dev.vars`.
5. Выполните `node --env-file=.dev.vars bot/connect.mjs <HTTPS-адрес Worker> --connect-site`. Скрипт проверит настройки Worker и запишет в `site-settings.json` публичное имя бота и адрес приёма черновиков. Соберите сайт командой `npm run build` и опубликуйте его обычным способом на GitHub Pages.

Текст заявки хранится во временном хранилище Worker до передачи мастеру или до истечения 24 часов. Сообщения после передачи остаются в Telegram. Локальная история сайта по-прежнему зависит от согласия посетителя.

[Telegram Bot API](https://core.telegram.org/bots/api) · [Секреты Cloudflare Workers](https://developers.cloudflare.com/workers/configuration/secrets/)
