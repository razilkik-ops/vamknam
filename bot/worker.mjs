import { DurableObject } from 'cloudflare:workers';

const DAY_MS = 24 * 60 * 60 * 1000;
const START_ID = /^[a-f0-9]{32}$/;
const RECIPIENT = /^Клиент #([1-9]\d{0,15})\n/;
const encoder = new TextEncoder();

class TelegramError extends Error {
  constructor(method, code) {
    super(`Telegram ${method}: ${code}`);
    this.code = code;
  }
}

async function telegram(env, method, data) {
  const response = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(10_000),
    body: JSON.stringify(data)
  });
  const result = await response.json();
  if (!response.ok || !result.ok) throw new TelegramError(method, result.error_code || response.status);
  return result.result;
}

function send(env, chatId, text, replyTo) {
  return telegram(env, 'sendMessage', {
    chat_id: chatId, text,
    link_preview_options: { is_disabled: true },
    ...(replyTo ? { reply_parameters: { message_id: replyTo, allow_sending_without_reply: true } } : {})
  });
}

function copy(env, message, chatId, caption) {
  return telegram(env, 'copyMessage', {
    chat_id: chatId,
    from_chat_id: message.chat.id,
    message_id: message.message_id,
    ...(caption === undefined ? {} : { caption })
  });
}

function clientHeading(message) {
  const name = [message.from.first_name, message.from.last_name].filter(Boolean).join(' ')
    .replace(/\s+/gu, ' ').slice(0, 100).toWellFormed();
  return `Клиент #${message.chat.id}\n${name || 'Посетитель'}\n\n`;
}

function mediaMessage(message) {
  return message.photo || message.video || message.document || message.voice || message.audio || message.animation;
}

function chunkEnd(text, limit) {
  const next = text.charCodeAt(limit);
  return next >= 0xDC00 && next <= 0xDFFF ? limit - 1 : limit;
}

function secureMatch(received, expected) {
  if (!expected || !received || received.length !== expected.length) return false;
  const left = encoder.encode(received);
  const right = encoder.encode(expected);
  return left.byteLength === right.byteLength && crypto.subtle.timingSafeEqual(left, right);
}

async function readJson(request, limit) {
  if (!request.body) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let length = 0;
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > limit) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
  try {
    return JSON.parse(text + decoder.decode());
  } catch {
    return null;
  }
}

function ready(env) {
  const adminId = Number(env.ADMIN_CHAT_ID);
  return /^[1-9]\d*:[A-Za-z0-9_-]+$/.test(env.TELEGRAM_BOT_TOKEN || '') &&
    /^[A-Za-z0-9_-]{32,256}$/.test(env.TELEGRAM_WEBHOOK_SECRET || '') &&
    Number.isSafeInteger(adminId) && adminId !== 0;
}

async function createDraft(request, env) {
  if (request.headers.get('Origin') !== env.SITE_ORIGIN) return new Response(null, { status: 403 });
  const cors = {
    'Access-Control-Allow-Origin': env.SITE_ORIGIN,
    'Access-Control-Allow-Methods': 'POST',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'no-store',
    'Vary': 'Origin'
  };
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: cors });
  if (!ready(env)) return new Response(null, { status: 503, headers: cors });
  const { success } = await env.DRAFT_LIMIT.limit({ key: request.headers.get('CF-Connecting-IP') || 'local' });
  if (!success) return new Response(null, { status: 429, headers: cors });
  const data = await readJson(request, 8_192);
  const text = typeof data?.text === 'string' ? data.text.trim().toWellFormed() : '';
  if (!text || text.length > 2000) return new Response(null, { status: 400, headers: cors });
  const id = crypto.randomUUID().replaceAll('-', '');
  await env.BOT_STATE.getByName(`draft:${id}`).saveDraft(text);
  return Response.json({ start: id }, { status: 201, headers: cors });
}

async function webhook(request, env) {
  if (request.method !== 'POST') return new Response(null, { status: 405 });
  if (!secureMatch(request.headers.get('X-Telegram-Bot-Api-Secret-Token'), env.TELEGRAM_WEBHOOK_SECRET)) {
    return new Response(null, { status: 403 });
  }
  const update = await readJson(request, 128 * 1024);
  const message = update?.message;
  if (!Number.isSafeInteger(update?.update_id) || !Number.isSafeInteger(message?.from?.id) ||
      message.from.is_bot || !Number.isSafeInteger(message.chat?.id)) {
    return new Response(null, { status: 204 });
  }
  const { id, type } = message.chat;
  const privateChat = type === 'private' && id === message.from.id;
  const inboxGroup = (type === 'group' || type === 'supergroup') && id === Number(env.ADMIN_CHAT_ID);
  if (!privateChat && !inboxGroup) return new Response(null, { status: 204 });
  await env.BOT_STATE.getByName(`update:${update.update_id}`).deliver(message);
  return new Response(null, { status: 204 });
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    try {
      if (pathname === '/drafts') return await createDraft(request, env);
      if (pathname === '/telegram') return await webhook(request, env);
      if (pathname === '/health' && request.method === 'GET') {
        return Response.json({ ready: ready(env) }, { headers: { 'Cache-Control': 'no-store' } });
      }
      return new Response(null, { status: 404 });
    } catch (error) {
      console.error(JSON.stringify({ route: pathname, error: error instanceof TelegramError ? error.message : 'Service error' }));
      const origin = request.headers.get('Origin');
      const headers = pathname === '/drafts' && origin === env.SITE_ORIGIN
        ? { 'Access-Control-Allow-Origin': origin, 'Vary': 'Origin' } : {};
      return new Response(null, { status: 503, headers });
    }
  }
};

export class BotState extends DurableObject {
  submission = null;
  delivery = null;

  async saveDraft(text) {
    const expiresAt = Date.now() + DAY_MS;
    this.ctx.storage.kv.put('draft', { text, expiresAt });
    await this.ctx.storage.setAlarm(expiresAt);
  }

  async submitDraft(message, adminId) {
    const draft = this.ctx.storage.kv.get('draft');
    const customer = message.chat.id;
    if (!draft || draft.expiresAt <= Date.now() || (draft.customer && draft.customer !== customer)) return false;
    if (!draft.text) return true;
    if (!this.submission) {
      this.ctx.storage.kv.put('draft', { ...draft, customer });
      this.submission = send(this.env, adminId, clientHeading(message) + 'Заявка с сайта\n\n' + draft.text)
        .then(() => this.ctx.storage.kv.put('draft', { customer, expiresAt: draft.expiresAt }))
        .finally(() => { this.submission = null; });
    }
    await this.submission;
    return true;
  }

  async deliver(message) {
    if (this.ctx.storage.kv.get('complete')) return;
    if (!this.delivery) {
      this.delivery = this.process(message).then(() => this.ctx.storage.kv.put('complete', true))
        .finally(() => { this.delivery = null; });
    }
    await this.delivery;
  }

  async process(message) {
    await this.ctx.storage.setAlarm(Date.now() + DAY_MS);
    const clientId = message.chat.id;
    const body = message.text || '';
    const adminId = Number(this.env.ADMIN_CHAT_ID);
    const fromAdmin = clientId === adminId;

    if (/^\/id(?:@[A-Za-z0-9_]+)?$/.test(body)) {
      await send(this.env, clientId, `ID чата — ${clientId}.`);
      return;
    }
    if (!ready(this.env)) {
      await send(this.env, clientId, 'Мастерская ещё подключает бот. Попробуйте позже.');
      return;
    }
    if (fromAdmin) {
      if (message.chat.type === 'private' || message.reply_to_message?.from?.id === this.botUserId()) {
        await this.replyToClient(message);
      }
      return;
    }
    const start = /^\/start(?: (\S+))?$/.exec(body);
    if (start) {
      const id = start[1];
      if (!id) {
        await send(this.env, clientId, 'Здравствуйте! Напишите, какое изделие хотите обсудить. Можно приложить фото или файл. Ваше сообщение увидит мастер.');
        return;
      }
      const accepted = START_ID.test(id) && await this.env.BOT_STATE.getByName(`draft:${id}`).submitDraft(message, adminId);
      await send(this.env, clientId, accepted
        ? 'Заявка передана мастеру. Можете написать здесь, если хотите что-то добавить.'
        : 'Эта ссылка больше не действует. Сформируйте заявку на сайте или напишите мастеру прямо здесь.');
      return;
    }
    const heading = clientHeading(message);
    if (body) {
      await this.sendClientText(adminId, heading, body);
    } else if (mediaMessage(message)) {
      const caption = message.caption || '';
      const offset = chunkEnd(caption, 1024 - heading.length);
      await this.once('media', () => copy(this.env, message, adminId, heading + caption.slice(0, offset)));
      if (caption.length > offset) await this.sendClientText(adminId, heading, caption.slice(offset));
    } else if (message.sticker || message.location || message.contact || message.poll || message.video_note) {
      await send(this.env, clientId, 'Пришлите текст, фото, видео, файл или голосовое сообщение.');
    }
  }

  async sendClientText(adminId, heading, text) {
    const capacity = 4096 - heading.length;
    for (let offset = 0; offset < text.length;) {
      const end = chunkEnd(text, offset + capacity);
      const part = text.slice(offset, end).toWellFormed();
      await this.once(`text:${offset}`, () => send(this.env, adminId, heading + part));
      offset = end;
    }
  }

  botUserId() {
    return Number(this.env.TELEGRAM_BOT_TOKEN.split(':')[0]);
  }

  async replyToClient(message) {
    const original = message.reply_to_message;
    const recipient = Number(RECIPIENT.exec(original?.text || original?.caption || '')?.[1]);
    if (original?.from?.id !== this.botUserId() || !Number.isSafeInteger(recipient) || recipient === message.chat.id) {
      await send(this.env, message.chat.id, 'Чтобы ответить клиенту, выберите «Ответить» на его заявку или сообщение в этом чате.');
      return;
    }
    if (!message.text && !mediaMessage(message)) {
      await send(this.env, message.chat.id, 'Для ответа используйте текст, фото, видео, файл или голосовое сообщение.');
      return;
    }
    try {
      await this.once('reply', () => copy(this.env, message, recipient));
    } catch (error) {
      if (!(error instanceof TelegramError) || ![400, 403].includes(error.code)) throw error;
      await send(this.env, message.chat.id, 'Telegram не смог доставить ответ. Возможно, клиент отключил бота.', message.message_id);
      return;
    }
    await send(this.env, message.chat.id, 'Ответ передан клиенту.', message.message_id);
  }

  async once(key, deliver) {
    if (this.ctx.storage.kv.get(key)) return;
    await deliver();
    this.ctx.storage.kv.put(key, true);
  }

  async alarm() {
    await this.ctx.storage.deleteAll();
  }
}
