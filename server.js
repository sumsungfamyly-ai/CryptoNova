'use strict';
/**
 * ColdShop — Telegram Mini App магазин услуг.
 * Чистый Node.js, без внешних зависимостей.
 * Данные: локально — data/db.json; на Vercel — Upstash Redis (REST), см. README.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// ───────────────────────── Настройки ─────────────────────────
const PORT = Number(process.env.PORT) || 3000;
const BOT_TOKEN = process.env.BOT_TOKEN || '';
const ADMIN_IDS = (process.env.ADMIN_IDS || '')
  .split(',').map((s) => s.trim()).filter(Boolean).map(Number).filter(Number.isFinite);
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, 'data', 'db.json');
const PUBLIC_DIR = path.join(__dirname, 'public');
const DEFAULT_CONTACT = (process.env.CONTACT_USERNAME || 'coldchest').replace(/^@/, '');
const DEFAULT_PROMO = { enabled: true, percent: 50, start: '2026-12-01', end: '2027-03-01', snow: true }; // конец — не включительно: акция до 28 февраля
const ON_VERCEL = Boolean(process.env.VERCEL);
// Хранилище для Vercel: Upstash Redis через REST (подходят оба набора имён переменных).
const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '';
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '';
const USE_REDIS = Boolean(REDIS_URL && REDIS_TOKEN);
const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET || '';
const REDIS_KEY = process.env.REDIS_KEY || 'coldshop:db';
// Без BOT_TOKEN локально сервер работает в режиме разработки: подпись Telegram не проверяется.
// На Vercel режим разработки отключён всегда — без BOT_TOKEN API закрыт.
const DEV = !BOT_TOKEN && !ON_VERCEL;

if (DEV) console.warn('⚠️  BOT_TOKEN не задан — РЕЖИМ РАЗРАБОТКИ (авторизация Telegram отключена). Не используйте в проде.');
else if (!BOT_TOKEN) console.warn('⚠️  BOT_TOKEN не задан — API закрыт.');
else if (!ADMIN_IDS.length) console.warn('⚠️  ADMIN_IDS пуст — админ-панель никому не будет доступна.');

const isAdmin = (id) => ADMIN_IDS.includes(id) || (DEV && ADMIN_IDS.length === 0 && id === 1);

const COLORS = ['blue', 'red', 'green', 'orange', 'purple', 'gray'];
const BTN_TYPES = ['reply', 'link', 'service'];
const STATUSES = ['new', 'progress', 'done', 'cancelled'];
const STATUS_RU = { new: 'Новый', progress: 'В работе', done: 'Выполнен', cancelled: 'Отменён' };

// ───────────────────────── База данных (JSON) ─────────────────────────
const DEFAULT_RATES = { rub: 90, stars: 50 }; // сколько ₽ и ⭐ в одном долларе (меняется в админ-панели)
const DEFAULT_WELCOME = 'Мы делаем не только ботов и сайты, но и самые разные услуги: Telegram-боты, сайты и портфолио, Mini App, деф (защита) и многое другое под заказ.';
const DEFAULT_INFO = [
  'Делаем под заказ не только Telegram-ботов и сайты, но и другие услуги: портфолио, Mini App, деф (защита) и многое другое.',
  '',
  '• Услуги и цены — в приложении (кнопка «Открыть магазин»)',
  '• Детали и оплату согласуем лично после заявки',
  '• Статусы заказов приходят сюда, в бот',
  '',
  'Связь: {contact}',
].join('\n');
const DEFAULT_FAQ = [
  { q: 'Как сделать заказ?', a: 'Откройте магазин, выберите услугу и нажмите «Купить». Заявка сразу уйдёт менеджеру, а ответ придёт в чат приложения и уведомлением в Telegram.' },
  { q: 'Сколько это стоит?', a: 'Цена указана в карточке каждой услуги (чаще всего «от …»). Точную стоимость назовём после обсуждения задачи.' },
  { q: 'Какие сроки?', a: 'Ориентировочный срок указан в карточке услуги. Точные сроки согласуем до начала работы.' },
  { q: 'Как оплатить?', a: 'Оплата в приложении не принимается. Условия и способ оплаты согласуем лично в чате после утверждения задачи.' },
  { q: 'Как узнать статус заказа?', a: 'Нажмите «Мои заказы» в меню бота или откройте вкладку «Заказы» в магазине. При смене статуса бот пришлёт уведомление.' },
  { q: 'Как связаться с поддержкой?', a: 'Нажмите «Поддержка» в меню бота и напишите сообщение — ответ придёт сюда.' },
];


// Расширение каталога (v2): дизайн и больше услуг с сайтами. Добавляется один раз в существующие базы.
function catalogV2(db) {
  const cid = (emoji, name) => { let c = db.categories.find((x) => x.name === name); if (!c) { c = { id: ++db.seq.category, emoji, name }; db.categories.push(c); } return c.id; };
  const design = cid('🖌', 'Дизайн');
  const sites = (db.categories.find((x) => x.name === 'Сайты') || { id: cid('🌐', 'Сайты') }).id;
  const add = (categoryId, emoji, title, price, days, popular, description, features, priceFrom = true) => {
    if (db.services.some((x) => x.title === title)) return;
    db.services.push({ id: ++db.seq.service, categoryId, emoji, title, price, priceFrom, days, popular, active: true, description, features, createdAt: Date.now() });
  };
  add(design, '👤', 'Аватарка с вашим ником', 5, '1 день', true,
    'Уникальная аватарка с вашим ником и в вашем стиле — для Telegram, Discord, игр и соцсетей.',
    ['Ваш ник в авторском оформлении', 'Выбор стиля и цветов', '2 правки бесплатно', 'Файл PNG в высоком качестве'], false);
  add(design, '🎞', 'Живая аватарка', 12, '2–3 дня', true,
    'Живая аватарка, которая двигается: свечение, частицы, переливы. Подходит для видео-аватара в Telegram.',
    ['Ваш ник или логотип в анимации', 'Зацикленное видео MP4 / GIF', 'Оптимизация под Telegram', '2 правки бесплатно']);
  add(design, '🏞', 'Обложка и баннер для канала', 10, '1–2 дня', false,
    'Оформление шапки канала, группы или профиля: баннер, обложка, превью.',
    ['Размеры под нужную площадку', 'Ваш фирменный стиль', 'Исходник в подарок']);
  add(design, '🏷', 'Логотип', 25, '3–5 дней', true,
    'Запоминающийся логотип для проекта, канала или бренда в нескольких вариантах.',
    ['3 концепции на выбор', 'Версии для тёмного и светлого фона', 'Векторные файлы SVG и PNG', 'Мини-гайд по использованию']);
  add(design, '🎭', 'Стикерпак для Telegram', 30, '5–7 дней', false,
    'Набор из 10 уникальных стикеров с вашим персонажем или фирменным стилем.',
    ['10 стикеров в одном стиле', 'Готовая публикация набора', 'Статичные или анимированные', 'Правки по каждому стикеру']);
  add(design, '🪄', 'Шаблоны постов и сторис', 20, '2–4 дня', false,
    'Единый стиль для ленты: шаблоны постов, сторис и обложек, в которых остаётся менять только текст.',
    ['5–10 шаблонов', 'Фирменные цвета и шрифты', 'Исходники для редактирования']);
  add(design, '🎬', 'Видео-заставка и интро', 35, '3–6 дней', false,
    'Короткая анимированная заставка для канала, видео или презентации.',
    ['5–10 секунд анимации', 'Ваш логотип и звук', 'Форматы 16:9 и 9:16']);
  add(design, '📐', 'Дизайн-макет Mini App', 60, '5–8 дней', false,
    'Продуманный макет мини-приложения для Telegram: экраны, состояния и компоненты.',
    ['До 10 экранов', 'Тёмная и светлая темы', 'Анимации переходов', 'Передача разработчику']);
  add(sites, '🚀', 'Лендинг под рекламу', 45, '4–6 дней', true,
    'Конверсионная страница под трафик: сильный оффер, блоки доверия и форма заявки.',
    ['Структура под ваш оффер', 'Быстрая загрузка', 'Подключение аналитики', 'A/B-вариант заголовка']);
  add(sites, '🍽', 'Сайт для кафе и ресторана', 55, '5–8 дней', false,
    'Сайт с меню, фото, адресом и бронированием столика.',
    ['Меню с фото и ценами', 'Бронирование и контакты', 'Карта и часы работы', 'Адаптивный дизайн']);
  add(sites, '📸', 'Сайт фотографа и студии', 50, '5–7 дней', false,
    'Эффектная галерея работ с запросом на съёмку.',
    ['Галерея с плавными анимациями', 'Прайс и пакеты услуг', 'Форма записи', 'Быстрая загрузка фото']);
  add(sites, '🎓', 'Сайт для курса или школы', 70, '7–10 дней', false,
    'Страница курса: программа, преподаватели, отзывы и оплата.',
    ['Программа и тарифы', 'Отзывы и FAQ', 'Приём заявок или оплат', 'Интеграция с Telegram']);
  add(sites, '🔍', 'SEO-оптимизация сайта', 30, '3–5 дней', false,
    'Приводим сайт в порядок для поисковых систем: скорость, теги, структура.',
    ['Технический аудит', 'Мета-теги и разметка', 'Карта сайта и robots', 'Отчёт с рекомендациями']);
  add(sites, '🔧', 'Доработка и правки сайта', 10, '1–3 дня', false,
    'Исправим ошибки, обновим дизайн или добавим нужный блок на уже готовый сайт.',
    ['Правки по списку задач', 'Ускорение и адаптивность', 'Без переписывания с нуля']);
}

function seed() {
  const categories = [
    { id: 1, emoji: '🤖', name: 'Telegram-боты' },
    { id: 2, emoji: '🌐', name: 'Сайты' },
    { id: 3, emoji: '🎨', name: 'Портфолио' },
    { id: 4, emoji: '📱', name: 'Mini App' },
  ];
  const S = (id, categoryId, emoji, title, price, days, popular, description, features) => ({
    id, categoryId, emoji, title, price, priceFrom: true, days, popular, active: true, description, features,
    createdAt: Date.now(),
  });
  const services = [
    S(1, 1, '🤖', 'Telegram-бот', 20, '2–4 дня', true,
      'Бот под вашу задачу: меню, команды, ответы на вопросы, рассылки.',
      ['Меню и кнопки', 'Команды и FAQ', 'Рассылка подписчикам', 'Панель владельца']),
    S(2, 1, '🛒', 'Бот-магазин', 60, '5–8 дней', false,
      'Каталог, корзина и приём заказов прямо в Telegram.',
      ['Каталог и карточки товаров', 'Корзина и оформление', 'Уведомления о заказах', 'Управление товарами']),
    S(3, 1, '💳', 'Бот с оплатой и подписками', 90, '7–10 дней', false,
      'Платные подписки, доступ в закрытые каналы и приём платежей.',
      ['Платежи и тарифы', 'Автовыдача доступа', 'Напоминания о продлении', 'Статистика']),
    S(4, 2, '🌐', 'Сайт / лендинг', 25, '3–5 дней', true,
      'Одностраничный сайт для продукта, услуги или события.',
      ['Адаптивная вёрстка', 'Форма заявок', 'Базовое SEO', 'Подключение домена']),
    S(5, 2, '🗂️', 'Многостраничный сайт', 80, '7–12 дней', false,
      'Сайт компании или проекта с несколькими разделами.',
      ['До 8 страниц', 'Адаптивный дизайн', 'Формы и аналитика', 'Простое редактирование']),
    S(6, 2, '🛍️', 'Интернет-магазин', 150, '14–21 день', false,
      'Полноценный магазин: каталог, корзина, оплата и админка.',
      ['Каталог и фильтры', 'Корзина и оплата', 'Админ-панель', 'Интеграции']),
    S(7, 3, '🖼️', 'Сайт-портфолио', 35, '4–6 дней', true,
      'Лаконичный сайт, который показывает ваши работы и приводит клиентов.',
      ['Галерея работ', 'Страница «Обо мне»', 'Контакты и соцсети', 'Быстрая загрузка']),
    S(8, 3, '🪪', 'Сайт-визитка', 20, '2–3 дня', false,
      'Короткая страница-визитка: кто вы, чем занимаетесь, как связаться.',
      ['Один экран', 'Ссылки на соцсети', 'QR-код', 'Адаптивность']),
    S(9, 3, '🧩', 'Портфолио с админкой', 70, '7–10 дней', false,
      'Портфолио, в котором вы сами добавляете проекты без разработчика.',
      ['Панель управления', 'Проекты и категории', 'Форма заявок', 'Хостинг на старте']),
    S(10, 4, '📱', 'Mini App', 120, '7–14 дней', true,
      'Мини-приложение внутри Telegram с нужным вам функционалом.',
      ['Дизайн под Telegram', 'Авторизация через Telegram', 'Серверная часть', 'Публикация']),
    S(11, 4, '🏪', 'Mini App-магазин', 200, '10–18 дней', false,
      'Магазин товаров или услуг в формате Mini App.',
      ['Каталог и корзина', 'Профиль и заказы', 'Админ-панель', 'Чат поддержки']),
    S(12, 4, '⚙️', 'Mini App с оплатой и админкой', 300, '14–25 дней', false,
      'Сложный проект: платежи, роли, поддержка и аналитика.',
      ['Оплата TON / Stars', 'Роли и права', 'Админ-панель', 'Уведомления в Telegram']),
  ];
  return {
    seq: { category: 4, service: 12, order: 0, msg: 0, template: 0, broadcast: 0, news: 0, promocode: 0, announcement: 0, topup: 0 },
    categories, services, orders: [], users: {}, threads: {}, news: [],
    settings: { contact: DEFAULT_CONTACT, banner: '', info: DEFAULT_INFO, faq: DEFAULT_FAQ, promo: DEFAULT_PROMO, rates: DEFAULT_RATES, welcome: DEFAULT_WELCOME },
    promocodes: [],
    bot: {},
    templates: [
      { id: 1, label: '👋 Привет', color: 'blue', text: 'Здравствуйте! Чем могу помочь?' },
      { id: 2, label: '📝 Детали', color: 'orange', text: 'Опишите, пожалуйста, задачу подробнее: что должно получиться, какие сроки и бюджет?' },
      { id: 3, label: '💳 Оплата', color: 'green', text: 'Оплату согласуем после утверждения задачи и сроков. Напишу реквизиты отдельным сообщением.' },
      { id: 4, label: '⏳ Скоро отвечу', color: 'gray', text: 'Принял, скоро вернусь с ответом.' },
    ],
    broadcasts: [],
  };
}
function withDefaults(d) {
  const s = seed();
  d.seq = { ...s.seq, ...(d.seq || {}) };
  d.settings = { ...s.settings, ...(d.settings || {}) };
  d.settings.promo = { ...DEFAULT_PROMO, ...(d.settings.promo || {}) };
  d.settings.rates = { ...DEFAULT_RATES, ...(d.settings.rates || {}) };
  if (!d.settings.welcome) d.settings.welcome = DEFAULT_WELCOME;
  d.promocodes ||= [];
  d.announcements ||= [];
  d.topups ||= [];
  // старые скидочные коды (процент / сумма) больше не работают: отключаем их, чтобы не стали пополнением
  for (const p of d.promocodes) if (p.type !== 'balance') { p.type = 'balance'; p.active = false; p.legacy = true; }
  d.templates ||= s.templates;
  d.broadcasts ||= [];
  d.news ||= [];
  d.bot ||= {};
  d.orders ||= []; d.users ||= {}; d.threads ||= {};
  if ((d.catalogV || 1) < 2) { catalogV2(d); d.catalogV = 2; }
  return d;
}

function loadDb() {
  try { return withDefaults(JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'))); } catch (_) { /* первый запуск */ }
  const fresh = withDefaults(seed());
  persist(fresh);
  return fresh;
}
function persist(data) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  const tmp = DATA_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data));
  fs.renameSync(tmp, DATA_FILE);
}

// Локально данные лежат в файле и читаются один раз. На Vercel процесс «одноразовый»,
// поэтому база целиком хранится в Redis: читаем в начале запроса, пишем в конце.
let db = USE_REDIS ? null : loadDb();
let dirty = false;
function save() { if (USE_REDIS) dirty = true; else persist(db); }

async function redis(cmd) {
  const r = await fetch(REDIS_URL, {
    method: 'POST',
    headers: { authorization: `Bearer ${REDIS_TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify(cmd),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(`Redis: ${j.error || r.status}`);
  return j.result;
}
async function refreshDb() {
  const raw = await redis(['GET', REDIS_KEY]);
  if (raw) db = withDefaults(JSON.parse(raw));
  else { db = withDefaults(seed()); dirty = true; }
}
async function flushDb() {
  if (!dirty) return;
  dirty = false;
  try { await redis(['SET', REDIS_KEY, JSON.stringify(db)]); } catch (e) { dirty = true; throw e; }
}

// Исходящие сообщения в Telegram: на Vercel после ответа функцию «замораживают»,
// поэтому перед ответом дожидаемся всех отправок.
const pending = new Set();
function track(p) { pending.add(p); p.finally(() => pending.delete(p)); return p; }
async function settle() {
  while (pending.size) await Promise.allSettled([...pending]);
  await flushDb();
}

// Запросы к базе в одном процессе идут по очереди, чтобы не затирать изменения друг друга.
let chain = Promise.resolve();
const exclusive = (fn) => { const run = chain.then(fn, fn); chain = run.catch(() => {}); return run; };

// ───────────────────────── Telegram ─────────────────────────
function verifyInitData(initData) {
  if (!initData) return null;
  const p = new URLSearchParams(initData);
  const hash = p.get('hash');
  if (!hash) return null;
  p.delete('hash');
  const check = [...p.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([k, v]) => `${k}=${v}`).join('\n');
  const secret = crypto.createHmac('sha256', 'WebAppData').update(BOT_TOKEN).digest();
  const calc = crypto.createHmac('sha256', secret).update(check).digest();
  let given;
  try { given = Buffer.from(hash, 'hex'); } catch (_) { return null; }
  if (given.length !== calc.length || !crypto.timingSafeEqual(calc, given)) return null;
  const age = Date.now() / 1000 - Number(p.get('auth_date') || 0);
  if (!(age >= 0 && age < 86400)) return null; // подпись старше суток
  try { return JSON.parse(p.get('user') || 'null'); } catch (_) { return null; }
}

function tgSend(chatId, msg, extra = {}) {
  if (!BOT_TOKEN) return Promise.resolve(false);
  return track(fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text: String(msg).slice(0, 4000), ...extra }),
  }).then((r) => r.ok).catch((e) => { console.error('Не удалось отправить сообщение:', e.message); return false; }));
}
// Вызов любого метода Bot API. Возвращает ответ Telegram ({ ok, result }) или null.
function tgCall(method, params) {
  if (!BOT_TOKEN) return Promise.resolve(null);
  return track(fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(params),
  }).then((r) => r.json()).catch((e) => { console.error(`Telegram ${method}:`, e.message); return null; }));
}
// Кнопки: style — 'primary' (синяя), 'danger' (красная). Работает в свежих клиентах Telegram.
const B = (text, data, style) => ({ text, callback_data: data, ...(style ? { style } : {}) });
const kb = (rows) => ({ reply_markup: { inline_keyboard: rows } });
const closeKb = () => kb([[B('✖ Закрыть', 'del', 'danger')]]);
const hx = (v) => String(v ?? '').replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const fill = (v) => String(v ?? '').replace(/\{contact\}/g, '@' + db.settings.contact);
const botState = (uid) => (db.bot[uid] ||= { menu: 0, support: false });

// Уведомление клиенту. slot — «ячейка»: новое уведомление удаляет предыдущее из той же ячейки.
function notifyUser(uid, body, extra, slot) {
  return track((async () => {
    try {
      const r = await tgCall('sendMessage', { chat_id: uid, text: String(body).slice(0, 4000), ...(extra || {}) });
      if (r && r.ok && slot) {
        const bs = botState(uid), old = bs[slot];
        bs[slot] = r.result.message_id; save();
        if (old) tgCall('deleteMessage', { chat_id: uid, message_id: old });
      }
      return Boolean(r && r.ok);
    } catch (e) { console.error(e); return false; }
  })());
}
const notifyAdmins = (msg, extra) => ADMIN_IDS.forEach((id) => tgSend(id, msg, extra));
const tgProfileUrl = (u) => (u && /^[A-Za-z0-9_]{4,32}$/.test(u.username || '') ? `https://t.me/${u.username}` : '');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ───────────────────────── Фото для новостей ─────────────────────────
// Фото хранятся отдельно от основной базы: локально — файлы data/img/, на Vercel — ключи Redis.
const IMG_DIR = path.join(path.dirname(DATA_FILE), 'img');
const imgKey = (id) => `${REDIS_KEY}:img:${id}`;
async function imgPut(id, buf) {
  if (USE_REDIS) return redis(['SET', imgKey(id), buf.toString('base64')]);
  fs.mkdirSync(IMG_DIR, { recursive: true });
  fs.writeFileSync(path.join(IMG_DIR, id + '.jpg'), buf);
}
async function imgGet(id) {
  if (USE_REDIS) { const b64 = await redis(['GET', imgKey(id)]); return b64 ? Buffer.from(b64, 'base64') : null; }
  try { return fs.readFileSync(path.join(IMG_DIR, id + '.jpg')); } catch (_) { return null; }
}
async function imgDel(id) {
  try {
    if (USE_REDIS) await redis(['DEL', imgKey(id)]);
    else fs.unlinkSync(path.join(IMG_DIR, id + '.jpg'));
  } catch (_) { /* уже удалено */ }
}

// ───────────────────────── Утилиты ─────────────────────────
const MAX_BODY = 100 * 1024;
const MAX_UPLOAD = 700 * 1024;

const text = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const bad = (msg, code = 400) => Object.assign(new Error(msg), { code });

function send(res, code, body) {
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(JSON.stringify(body));
}

function readJson(req, limit = MAX_BODY) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > limit) { reject(bad('Слишком большой запрос', 413)); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); } catch (_) { reject(bad('Некорректный JSON')); }
    });
    req.on('error', reject);
  });
}

// Лимит частоты записи: 60 запросов в минуту с пользователя
const hits = new Map();
function rateLimit(userId) {
  const now = Date.now();
  const arr = (hits.get(userId) || []).filter((t) => now - t < 60000);
  if (arr.length >= 60) throw bad('Слишком часто. Подождите минуту.', 429);
  arr.push(now); hits.set(userId, arr);
}

function authenticate(req) {
  if (DEV) {
    const id = Number(req.headers['x-dev-user']) || 1;
    return { id, first_name: id === 1 ? 'Админ (dev)' : `Пользователь ${id}`, username: `dev${id}` };
  }
  if (!BOT_TOKEN) return null;
  return verifyInitData(String(req.headers['x-init-data'] || ''));
}

function upsertUser(tgUser) {
  const id = tgUser.id;
  const name = [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ') || 'Без имени';
  const photo = typeof tgUser.photo_url === 'string' && tgUser.photo_url.startsWith('https://') ? tgUser.photo_url : '';
  const u = db.users[id] || { id, createdAt: Date.now() };
  Object.assign(u, { name, username: tgUser.username || '', photo, lastSeen: Date.now() });
  db.users[id] = u;
  return u;
}

const publicUser = (u) => ({ id: u.id, name: u.name, username: u.username, photo: u.photo });
const thread = (uid) => (db.threads[uid] ||= { messages: [], unreadAdmin: 0, unreadUser: 0, updatedAt: 0 });
const userOrders = (uid) => db.orders.filter((o) => o.userId === uid);
const openOrder = (uid) => [...userOrders(uid)].reverse().find((o) => o.status === 'new' || o.status === 'progress');

function pushMessage(uid, from, body, buttons = []) {
  const t = thread(uid);
  const msg = { id: ++db.seq.msg, from, text: body, ts: Date.now() };
  if (buttons.length) msg.buttons = buttons;
  t.messages.push(msg);
  if (t.messages.length > 500) t.messages.splice(0, t.messages.length - 500);
  t.updatedAt = Date.now();
  if (from === 'user') t.unreadAdmin += 1; else t.unreadUser += 1;
  return msg;
}

// Смена статуса заказа: запись в чат клиента + уведомление в Telegram
const statusLine = (o, st) => ({
  new: `🟡 Заказ #${o.id} «${o.title}» ожидает обработки.`,
  progress: `🔵 Заказ #${o.id} «${o.title}» взят в работу.`,
  done: `🟢 Заказ #${o.id} «${o.title}» выполнен. Спасибо!`,
  cancelled: `🔴 Заказ #${o.id} «${o.title}» отменён. Если это ошибка — напишите нам.`,
}[st]);
function applyStatus(o, status) {
  if (!STATUSES.includes(status) || o.status === status) return false;
  o.status = status;
  pushMessage(o.userId, 'admin', statusLine(o, status));
  notifyUser(o.userId, `📦 Заказ #${o.id} «${o.title}»: ${STATUS_RU[status]}`, closeKb(), 'note');
  return true;
}

// Мгновенные ответы на быстрые кнопки клиента (без ожидания менеджера)
function quickReply(uid, key) {
  const svcs = db.services.filter((s) => s.active);
  const popular = () => (svcs.filter((s) => s.popular).length ? svcs.filter((s) => s.popular) : svcs);
  const svcBtns = (list) => list.slice(0, 4).map((s) => ({ label: `${s.emoji} ${s.title}`.slice(0, 30), color: 'gray', type: 'service', value: s.id, pressed: false }));
  if (key === 'price') {
    const blocks = db.categories.map((c) => {
      const l = svcs.filter((s) => s.categoryId === c.id);
      return l.length ? `${c.name}\n` + l.map((s) => `• ${s.title} — ${svcPriceLabel(s)}${s.days ? ' · ' + s.days : ''}`).join('\n') : '';
    }).filter(Boolean);
    return { notify: false, buttons: svcBtns(popular()), text: blocks.length ? `Цены и сроки\n\n${blocks.join('\n\n')}\n\nНажмите на услугу, чтобы открыть описание.` : 'Прайс скоро появится. Напишите, что вам нужно, — подскажем цену.' };
  }
  if (key === 'status') {
    const os = userOrders(uid).slice(-3).reverse();
    if (!os.length) return { notify: false, buttons: svcBtns(popular()), text: 'У вас пока нет заказов. Выберите услугу ниже.' };
    return { notify: false, buttons: [], text: `Ваши последние заказы\n\n${os.map((o) => `#${o.id} · ${o.title} — ${STATUS_RU[o.status]}`).join('\n')}\n\nПри смене статуса мы пришлём уведомление.` };
  }
  if (key === 'order') return { notify: true, buttons: svcBtns(popular()), text: 'Выберите услугу — откроется карточка, останется нажать «Купить». Менеджер уже получил ваш запрос.' };
  if (key === 'project') return { notify: true, buttons: [], text: 'Расскажите о проекте: что нужно сделать, сроки и бюджет. Менеджер ответит здесь.' };
  if (key === 'problem') return { notify: true, buttons: [], text: 'Обращение передано менеджеру. Опишите, что случилось, — так ответим быстрее.' };
  return null;
}

// ───────── Зимняя акция ─────────
// Даты считаются по московскому времени: акция идёт с 1 декабря до конца февраля (до весны).
const MSK = 3 * 3600e3;
const dayTs = (str) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str || ''));
  return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) - MSK : NaN;
};
function promoInfo(now = Date.now()) {
  const p = db.settings.promo, start = dayTs(p.start), end = dayTs(p.end);
  let phase = 'off';
  if (p.enabled && p.percent > 0 && Number.isFinite(start) && Number.isFinite(end)) phase = now < start ? 'before' : now < end ? 'active' : 'off';
  return { phase, percent: p.percent, start, end, now, snow: p.snow !== false };
}
const salePriceOf = (s, pi = promoInfo()) => (pi.phase === 'active' && s.price > 0 && !s.free ? Math.round(s.price * (100 - pi.percent)) / 100 : null);
function svcPriceLabel(s) {
  const sp = salePriceOf(s);
  return sp === null ? priceLabel(s) : `${s.priceFrom ? 'от ' : ''}$${sp} (−${db.settings.promo.percent}%)`;
}

const priceLabel = (s) => (s.free ? 'бесплатно' : s.price > 0 ? `${s.priceFrom ? 'от ' : ''}$${s.price}` : 'договорная');

// ───────── Промокоды ─────────
const promoNorm = (c) => String(c || '').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24);
const promoLabel = (p) => `+$${p.value} на баланс`;
// Активация промокода-пополнения: деньги сразу попадают на баланс клиента (хранится в $)
function promoRedeem(rawCode, user) {
  const code = promoNorm(rawCode);
  if (!code) throw bad('Введите промокод');
  const p = db.promocodes.find((x) => x.code === code);
  if (!p || !p.active) throw bad('Такого промокода нет');
  if (p.type !== 'balance') throw bad('Этот промокод больше не действует');
  if (p.expires && Date.now() >= dayTs(p.expires) + 864e5) throw bad('Срок действия промокода истёк');
  if (p.maxUses > 0 && p.used >= p.maxUses) throw bad('Промокод закончился');
  if (p.oncePerUser !== false && (p.usedBy || []).includes(user.id)) throw bad('Вы уже активировали этот промокод');
  user.balance = Math.round(((user.balance || 0) + p.value) * 100) / 100;
  p.used = (p.used || 0) + 1; (p.usedBy ||= []).push(user.id);
  return p;
}
function parsePromo(b, selfId) {
  const code = promoNorm(b.code);
  if (code.length < 3) throw bad('Код — от 3 символов: латиница, цифры, _ и -');
  if (db.promocodes.some((x) => x.code === code && x.id !== selfId)) throw bad('Такой промокод уже есть');
  const type = 'balance'; // все промокоды пополняют баланс
  const value = Number(b.value);
  if (!Number.isFinite(value) || value <= 0) throw bad('Укажите сумму пополнения');
  if (value > 1e5) throw bad('Слишком большая сумма');
  const maxUses = Math.max(0, Math.min(1e6, Math.round(Number(b.maxUses) || 0)));
  const expires = text(b.expires, 10);
  if (expires && !Number.isFinite(dayTs(expires))) throw bad('Некорректная дата');
  return { code, type, value: Math.round(value * 100) / 100, maxUses, expires, active: b.active === undefined ? true : Boolean(b.active), oncePerUser: b.oncePerUser === undefined ? true : Boolean(b.oncePerUser), note: text(b.note, 80) };
}

// ───────── Пополнение баланса звёздами (Telegram Stars) ─────────
const TOPUP_MIN = 1, TOPUP_MAX = 10000;
const starsToUsd = (stars) => Math.round((stars / (db.settings.rates.stars || 50)) * 100) / 100;
// Зачисление идемпотентно: повторное событие по тому же платежу баланс не меняет
function topupCredit(t, chargeId) {
  if (t.status === 'paid') return false;
  const u = db.users[t.userId]; if (!u) return false;
  t.status = 'paid'; t.paidAt = Date.now(); t.chargeId = chargeId || '';
  u.balance = Math.round(((u.balance || 0) + t.usd) * 100) / 100;
  return true;
}
async function onPreCheckout(q) {
  const t = (db.topups || []).find((x) => x.payload === q.invoice_payload);
  let err = '';
  if (!t || t.userId !== q.from.id) err = 'Платёж не найден. Создайте его заново в приложении.';
  else if (t.status !== 'pending') err = 'Этот платёж уже обработан.';
  else if (q.currency !== 'XTR' || q.total_amount !== t.stars) err = 'Сумма платежа не совпала. Создайте платёж заново.';
  await tgCall('answerPreCheckoutQuery', { pre_checkout_query_id: q.id, ok: !err, ...(err ? { error_message: err } : {}) });
}
function onPaymentDone(m) {
  const p = m.successful_payment;
  if (!p || p.currency !== 'XTR') return;
  const t = (db.topups || []).find((x) => x.payload === p.invoice_payload);
  if (!t || t.userId !== m.from.id || p.total_amount !== t.stars) return;
  if (!topupCredit(t, p.telegram_payment_charge_id)) return;
  save();
  const u = db.users[t.userId];
  notifyUser(t.userId, `⭐ Баланс пополнен: +${t.stars} ⭐ (≈ $${t.usd})\nТеперь на балансе: $${u.balance}`, closeKb(), 'note');
  notifyAdmins(`⭐ Пополнение звёздами\nОт: ${u.name}${u.username ? ' @' + u.username : ''}\n+${t.stars} ⭐ = $${t.usd}`);
}

// ───────── Объявления (шторка сверху, карточка на главной, всплывающее окно) ─────────
const ANN_STYLES = ['info', 'warning', 'danger', 'success', 'promo', 'gift'];
const ANN_PLACES = ['top', 'home', 'popup'];
function parseAnn(b) {
  const title = text(b.title, 60), body = text(b.text, 400);
  if (!title && !body) throw bad('Напишите заголовок или текст объявления');
  const link = text(b.link, 300);
  if (link && !/^https:\/\/[^\s]+$/i.test(link)) throw bad('Ссылка должна начинаться с https://');
  const until = text(b.until, 10);
  if (until && !Number.isFinite(dayTs(until))) throw bad('Некорректная дата');
  return {
    title, text: body,
    style: ANN_STYLES.includes(b.style) ? b.style : 'info',
    placement: ANN_PLACES.includes(b.placement) ? b.placement : 'top',
    emoji: text(b.emoji, 8), link, linkLabel: text(b.linkLabel, 30) || 'Подробнее', until,
    dismissible: b.dismissible === undefined ? true : Boolean(b.dismissible),
    active: b.active === undefined ? true : Boolean(b.active),
  };
}
const annLive = (a) => a.active && !(a.until && Date.now() >= dayTs(a.until) + 864e5);
const annPublic = () => db.announcements.filter(annLive).map((a) => ({ id: a.id, title: a.title, text: a.text, style: a.style, placement: a.placement, emoji: a.emoji, link: a.link, linkLabel: a.linkLabel, dismissible: a.dismissible, v: a.updatedAt || a.createdAt }));

const promoChecks = new Map(); // защита от подбора: 12 проверок в минуту на клиента
function promoThrottle(uid) {
  const now = Date.now(), arr = (promoChecks.get(uid) || []).filter((t) => now - t < 60000);
  if (arr.length >= 12) throw bad('Слишком много попыток. Подождите минуту.', 429);
  arr.push(now); promoChecks.set(uid, arr);
}

// ───────────────────────── Валидация ─────────────────────────
function parseService(b) {
  const out = {};
  const title = text(b.title, 80);
  if (!title) throw bad('Укажите название услуги');
  out.title = title;
  out.emoji = text(b.emoji, 8) || '✨';
  out.description = text(b.description, 1000);
  out.days = text(b.days, 30);
  out.free = Boolean(b.free);
  const raw = Number(b.price);
  const price = out.free ? 0 : raw;
  if (!Number.isFinite(price) || price < 0 || price > 1e6) throw bad('Некорректная цена');
  out.price = Math.round(price * 100) / 100;
  // обычная цена запоминается, пока услуга бесплатная — чтобы вернуть её одним нажатием
  out.paidPrice = out.free ? Math.max(0, Math.round((raw > 0 ? raw : Number(b.paidPrice) || 0) * 100) / 100) : 0;
  out.priceFrom = out.free ? false : Boolean(b.priceFrom);
  out.popular = Boolean(b.popular);
  out.active = b.active === undefined ? true : Boolean(b.active);
  const catId = Number(b.categoryId);
  if (!db.categories.some((c) => c.id === catId)) throw bad('Выберите категорию');
  out.categoryId = catId;
  out.features = (Array.isArray(b.features) ? b.features : [])
    .map((f) => text(f, 120)).filter(Boolean).slice(0, 10);
  return out;
}

function parseNews(b) {
  const title = text(b.title, 100);
  if (!title) throw bad('Укажите заголовок новости');
  const images = (Array.isArray(b.images) ? b.images : []).filter((x) => typeof x === 'string' && /^[a-f0-9]{16}$/.test(x)).slice(0, 6);
  const body = text(b.text, 4000);
  if (!body && !images.length) throw bad('Добавьте текст или фото');
  return { title, text: body, images, pinned: Boolean(b.pinned), active: b.active === undefined ? true : Boolean(b.active) };
}

function parseButtons(arr) {
  if (!Array.isArray(arr)) return [];
  return arr.slice(0, 4).map((b) => {
    const label = text(b && b.label, 30);
    if (!label) return null;
    const color = COLORS.includes(b.color) ? b.color : 'blue';
    const type = BTN_TYPES.includes(b.type) ? b.type : 'reply';
    let value = '';
    if (type === 'link') {
      value = text(b.value, 300);
      if (!/^https:\/\/[^\s]+$/i.test(value)) throw bad(`Ссылка кнопки «${label}» должна начинаться с https://`);
    }
    if (type === 'service') {
      value = Number(b.value);
      if (!db.services.some((s) => s.id === value)) throw bad(`Для кнопки «${label}» выберите услугу`);
    }
    return { label, color, type, value, pressed: false };
  }).filter(Boolean);
}

// Вопросы и ответы: блоки через пустую строку; первая строка блока — вопрос, остальное — ответ.
function parseFaq(raw) {
  return String(raw || '').split(/\r?\n\s*\r?\n/).map((blk) => {
    const lines = blk.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    return { q: lines[0] ? lines[0].slice(0, 100) : '', a: lines.slice(1).join('\n').slice(0, 1000) };
  }).filter((x) => x.q && x.a).slice(0, 10);
}

function parseTemplate(b) {
  const label = text(b.label, 30);
  const body = text(b.text, 2000);
  if (!label || !body) throw bad('Заполните название и текст шаблона');
  return { label, text: body, color: COLORS.includes(b.color) ? b.color : 'blue' };
}

function overview() {
  const by = (s) => db.orders.filter((o) => o.status === s);
  const sum = (a) => a.reduce((x, o) => x + o.price, 0);
  const now = Date.now(), day = 864e5;
  const days = [...Array(7)].map((_, i) => {
    const ts = now - (6 - i) * day;
    const key = new Date(ts).toDateString();
    return { ts, n: db.orders.filter((o) => new Date(o.createdAt).toDateString() === key).length };
  });
  const counts = {};
  for (const o of db.orders) { const c = (counts[o.serviceId] ||= { title: o.title, emoji: o.emoji, n: 0 }); c.n += 1; }
  const users = Object.values(db.users);
  return {
    orders: { new: by('new').length, progress: by('progress').length, done: by('done').length, cancelled: by('cancelled').length, total: db.orders.length },
    revenue: sum(by('done')), pipeline: sum(by('new')) + sum(by('progress')),
    users: users.length, newUsers7d: users.filter((u) => now - u.createdAt < 7 * day).length, banned: users.filter((u) => u.banned).length,
    unreadChats: Object.values(db.threads).filter((t) => t.unreadAdmin > 0).length,
    days, top: Object.values(counts).sort((a, b) => b.n - a.n).slice(0, 5),
  };
}

let broadcasting = false;
// Кому уходит рассылка: all — все, buyers — оформлявшие заявку, active — заходившие за последние 30 дней
function broadcastTargets(audience, me) {
  const buyers = new Set(db.orders.map((o) => o.userId));
  const since = Date.now() - 30 * 864e5;
  return Object.values(db.users).filter((u) => !u.banned && u.id !== me.id
    && (audience === 'all' || (audience === 'buyers' && buyers.has(u.id)) || (audience === 'active' && (u.lastSeen || 0) >= since)));
}

// ───────────────────────── API ─────────────────────────
async function handleApi(req, res, url) {
  const tgUser = authenticate(req);
  if (!tgUser || !Number.isFinite(tgUser.id)) throw bad('Откройте приложение через Telegram', 401);
  const me = upsertUser(tgUser);
  const admin = isAdmin(me.id);
  const route = `${req.method} ${url.pathname.replace(/\/+$/, '')}`;
  const body = req.method === 'GET' ? {} : await readJson(req, admin && route === 'POST /api/admin/upload' ? MAX_UPLOAD : MAX_BODY);
  if (req.method !== 'GET') rateLimit(me.id);
  let m;

  // ── пользователь ──
  if (route === 'GET /api/bootstrap') {
    save();
    const mine = userOrders(me.id), pi = promoInfo();
    return send(res, 200, {
      me: { ...publicUser(me), isAdmin: admin, createdAt: me.createdAt, balance: me.balance || 0 },
      categories: db.categories,
      services: db.services.filter((s) => s.active).map((s) => ({ ...s, salePrice: salePriceOf(s, pi) })),
      settings: { contact: db.settings.contact, banner: db.settings.banner, promo: pi, rates: db.settings.rates },
      announcements: annPublic(),
      stats: {
        orders: mine.length,
        spent: mine.filter((o) => o.status !== 'cancelled').reduce((a, o) => a + o.price, 0),
      },
    });
  }

  if (route === 'GET /api/news') {
    const list = db.news.filter((n) => n.active)
      .sort((a, b) => (b.pinned - a.pinned) || (b.createdAt - a.createdAt)).slice(0, 40);
    return send(res, 200, { news: list });
  }

  if (route === 'GET /api/counters') {
    const out = { unreadSupport: db.threads[me.id]?.unreadUser || 0, newsLast: db.news.reduce((a, n) => (n.active && n.id > a ? n.id : a), 0) };
    if (admin) {
      out.adminNew = db.orders.filter((o) => o.status === 'new').length;
      out.adminUnread = Object.values(db.threads).filter((t) => t.unreadAdmin > 0).length;
    }
    return send(res, 200, out);
  }

  if (route === 'GET /api/orders') {
    return send(res, 200, { orders: userOrders(me.id).reverse() });
  }

  if (route === 'POST /api/topup/stars') {
    if (me.banned) throw bad('Доступ ограничен', 403);
    const stars = Math.floor(Number(body.stars));
    if (!Number.isFinite(stars) || stars < TOPUP_MIN || stars > TOPUP_MAX) throw bad(`Сумма — от ${TOPUP_MIN} до ${TOPUP_MAX} ⭐`);
    promoThrottle(me.id);
    const pending = db.topups.filter((x) => x.userId === me.id && x.status === 'pending');
    if (pending.length > 20) db.topups = db.topups.filter((x) => !(x.userId === me.id && x.status === 'pending' && Date.now() - x.createdAt > 36e5));
    const t = { id: ++db.seq.topup, userId: me.id, stars, usd: starsToUsd(stars), status: 'pending', payload: `tu${db.seq.topup}_${crypto.randomBytes(6).toString('hex')}`, createdAt: Date.now() };
    if (!(t.usd > 0)) throw bad('Слишком маленькая сумма');
    db.topups.push(t);
    if (db.topups.length > 2000) db.topups.splice(0, db.topups.length - 2000);
    if (!BOT_TOKEN) { save(); return send(res, 200, { id: t.id, usd: t.usd, dev: true }); } // режим разработки: без Telegram
    const r = await tgCall('createInvoiceLink', {
      title: 'Пополнение баланса', description: `Пополнение баланса ColdShop на ${stars} ⭐ (≈ $${t.usd})`, payload: t.payload,
      currency: 'XTR', prices: [{ label: 'Пополнение', amount: stars }],
    });
    if (!r || !r.ok) { db.topups.splice(db.topups.indexOf(t), 1); throw bad('Не удалось создать платёж. Попробуйте позже.', 502); }
    save();
    return send(res, 200, { id: t.id, usd: t.usd, link: r.result });
  }
  if (route === 'POST /api/topup/dev') { // только режим разработки: имитация успешной оплаты
    if (!DEV || BOT_TOKEN) throw bad('Недоступно', 404);
    const t = db.topups.find((x) => x.id === Number(body.id) && x.userId === me.id);
    if (!t) throw bad('Платёж не найден', 404);
    topupCredit(t, 'dev'); save();
    return send(res, 200, { balance: me.balance });
  }
  if (route === 'GET /api/topup/status') {
    const t = db.topups.find((x) => x.id === Number(url.searchParams.get('id')) && x.userId === me.id);
    if (!t) throw bad('Платёж не найден', 404);
    return send(res, 200, { status: t.status, balance: me.balance || 0, stars: t.stars, usd: t.usd });
  }

  if (route === 'POST /api/promo/redeem') {
    if (me.banned) throw bad('Доступ ограничен', 403);
    promoThrottle(me.id);
    const p = promoRedeem(body.code, me);
    save();
    notifyAdmins(`🎟 Промокод ${p.code} активирован\nОт: ${me.name}${me.username ? ' @' + me.username : ''}\n+$${p.value} на баланс`);
    return send(res, 200, { added: p.value, balance: me.balance, code: p.code });
  }

  if (route === 'POST /api/orders') {
    if (me.banned) throw bad('Доступ ограничен', 403);
    const svc = db.services.find((s) => s.id === Number(body.serviceId) && s.active);
    if (!svc) throw bad('Услуга не найдена', 404);
    // повторное нажатие «Купить» в течение 10 минут не плодит дубли
    const dup = userOrders(me.id).find((o) => o.serviceId === svc.id && o.status === 'new' && Date.now() - o.createdAt < 600000);
    if (dup) return send(res, 200, { order: dup, dup: true });
    if (userOrders(me.id).filter((o) => o.status === 'new').length >= 5) throw bad('У вас уже 5 необработанных заявок. Дождитесь ответа.');
    const sale = salePriceOf(svc);
    const order = {
      id: ++db.seq.order, userId: me.id, userName: me.name, username: me.username,
      serviceId: svc.id, title: svc.title, emoji: svc.emoji, price: sale ?? svc.price, priceFrom: svc.priceFrom,
      ...(svc.free ? { free: true } : {}),
      ...(sale !== null ? { listPrice: svc.price } : {}),
      ...(sale !== null ? { discount: db.settings.promo.percent } : {}),
      note: text(body.note, 1000), status: 'new', adminNote: '', createdAt: Date.now(),
    };
    db.orders.push(order);
    // заявка сразу попадает в чат клиента: админ видит заказ и комментарий в переписке
    const um = pushMessage(me.id, 'user', [`🛒 Заявка #${order.id}`, `${svc.emoji} ${svc.title} — ${svcPriceLabel(svc)}`, ...(order.note ? ['', `Комментарий: ${order.note}`] : [])].join('\n'));
    um.orderId = order.id;
    const am = pushMessage(me.id, 'admin', `Спасибо! Заявка #${order.id} принята ✅\nМенеджер ответит здесь, в чате, — вам придёт уведомление в Telegram.`);
    am.auto = true; am.orderId = order.id;
    const th = thread(me.id); th.unreadUser = Math.max(0, th.unreadUser - 1);
    save();
    const prof = tgProfileUrl(me);
    notifyAdmins(`🛒 Новая заявка #${order.id}\n${svc.title} (${svcPriceLabel(svc)})\nОт: ${me.name}${me.username ? ' @' + me.username : ''}${order.note ? '\n\n💬 ' + order.note : ''}`, kb([
      [B('📋 Открыть заявку', `a:od:${order.id}`, 'primary'), B('▶️ В работу', `a:os:${order.id}:progress`)],
      [B('✉️ Ответить', `a:wr:${me.id}`, 'primary'), ...(prof ? [{ text: '✈️ Telegram клиента', url: prof }] : [])],
    ]));
    return send(res, 201, { order });
  }

  if (route === 'GET /api/support') {
    const t = thread(me.id);
    if (t.unreadUser) { t.unreadUser = 0; save(); }
    return send(res, 200, { messages: t.messages });
  }

  if (route === 'POST /api/support') {
    if (me.banned) throw bad('Доступ ограничен', 403);
    const msg = text(body.text, 2000);
    if (!msg) throw bad('Пустое сообщение');
    if (body.pressed) { // клиент нажал кнопку в сообщении админа
      const pm = thread(me.id).messages.find((x) => x.id === Number(body.pressed.msgId) && x.from === 'admin');
      const bt = pm && pm.buttons && pm.buttons[Number(body.pressed.idx)];
      if (bt) bt.pressed = true;
    }
    pushMessage(me.id, 'user', msg);
    const qr = typeof body.quick === 'string' ? quickReply(me.id, body.quick) : null;
    if (qr) {
      const am = pushMessage(me.id, 'admin', qr.text, qr.buttons);
      am.auto = true;
      const t = thread(me.id);
      t.unreadUser = 0; // клиент уже видит ответ
      if (!qr.notify) t.unreadAdmin = Math.max(0, t.unreadAdmin - 1);
    }
    save();
    if (!qr || qr.notify) notifyAdmins(`💬 Сообщение в поддержку\nОт: ${me.name}${me.username ? ' @' + me.username : ''}\n\n${msg}`);
    return send(res, 201, { messages: thread(me.id).messages });
  }

  // ── администратор ──
  if (url.pathname.startsWith('/api/admin/')) {
    if (!admin) throw bad('Нет доступа', 403);

    if (route === 'GET /api/admin/overview') return send(res, 200, overview());

    // заявки
    if (route === 'GET /api/admin/orders') return send(res, 200, { orders: [...db.orders].reverse().slice(0, 300) });

    if ((m = url.pathname.match(/^\/api\/admin\/orders\/(\d+)$/))) {
      const o = db.orders.find((x) => x.id === Number(m[1]));
      if (!o) throw bad('Заказ не найден', 404);
      if (req.method === 'PATCH') {
        if (body.status !== undefined) {
          if (!STATUSES.includes(body.status)) throw bad('Неверный статус');
          applyStatus(o, body.status);
        }
        if (body.adminNote !== undefined) o.adminNote = text(body.adminNote, 500);
        save();
        return send(res, 200, { order: o });
      }
      if (req.method === 'DELETE') { db.orders.splice(db.orders.indexOf(o), 1); save(); return send(res, 200, { ok: true }); }
    }

    // клиенты
    if (route === 'GET /api/admin/users') {
      const list = Object.values(db.users).map((u) => {
        const os = userOrders(u.id);
        return {
          ...publicUser(u), createdAt: u.createdAt, lastSeen: u.lastSeen, banned: Boolean(u.banned),
          orders: os.length, spent: os.filter((o) => o.status === 'done').reduce((a, o) => a + o.price, 0),
          unread: db.threads[u.id]?.unreadAdmin || 0,
        };
      }).sort((a, b) => b.lastSeen - a.lastSeen).slice(0, 500);
      return send(res, 200, { users: list });
    }

    if ((m = url.pathname.match(/^\/api\/admin\/users\/(\d+)$/)) && req.method === 'PATCH') {
      const u = db.users[Number(m[1])];
      if (!u) throw bad('Пользователь не найден', 404);
      if (isAdmin(u.id)) throw bad('Нельзя заблокировать администратора');
      u.banned = Boolean(body.banned);
      save();
      return send(res, 200, { user: { ...publicUser(u), banned: u.banned } });
    }

    // чаты
    if (route === 'GET /api/admin/chats') {
      const chats = Object.entries(db.threads)
        .filter(([, t]) => t.messages.length)
        .map(([uid, t]) => {
          const u = db.users[uid] || { id: Number(uid), name: `ID ${uid}`, username: '', photo: '' };
          return { user: publicUser(u), last: t.messages[t.messages.length - 1], unread: t.unreadAdmin, updatedAt: t.updatedAt, banned: Boolean(u.banned) };
        })
        .sort((a, b) => b.updatedAt - a.updatedAt);
      return send(res, 200, { chats });
    }

    if ((m = url.pathname.match(/^\/api\/admin\/chats\/(\d+)$/))) {
      const uid = Number(m[1]);
      const u = db.users[uid];
      if (!u) throw bad('Пользователь не найден', 404);
      if (req.method === 'GET') {
        const t = thread(uid);
        if (t.unreadAdmin) { t.unreadAdmin = 0; save(); }
        return send(res, 200, {
          user: { ...publicUser(u), banned: Boolean(u.banned) }, messages: t.messages,
          orders: userOrders(uid).reverse().slice(0, 10), templates: db.templates,
        });
      }
      if (req.method === 'POST') {
        const msg = text(body.text, 2000);
        if (!msg) throw bad('Пустое сообщение');
        const buttons = parseButtons(body.buttons);
        pushMessage(uid, 'admin', msg, buttons);
        thread(uid).unreadAdmin = 0;
        save();
        botState(uid).support = true; save(); // клиент может сразу ответить прямо в боте
        notifyUser(uid, `💬 Ответ поддержки:\n\n${msg}${buttons.length ? '\n\nВарианты ответа — в приложении: ' + buttons.map((b) => b.label).join(' / ') : ''}`,
          kb([[B('💬 Ответить', 'reply', 'primary'), B('✖ Закрыть', 'del', 'danger')]]));
        return send(res, 201, { messages: thread(uid).messages });
      }
      if (req.method === 'DELETE') {
        db.threads[uid] = { messages: [], unreadAdmin: 0, unreadUser: 0, updatedAt: 0 };
        save();
        return send(res, 200, { ok: true });
      }
    }

    // быстрая смена статуса актуального заказа клиента прямо из чата
    if ((m = url.pathname.match(/^\/api\/admin\/chats\/(\d+)\/status$/)) && req.method === 'POST') {
      const uid = Number(m[1]);
      if (!db.users[uid]) throw bad('Пользователь не найден', 404);
      if (!['progress', 'done', 'cancelled'].includes(body.status)) throw bad('Неверный статус');
      const o = openOrder(uid);
      if (!o) throw bad('У клиента нет активных заказов');
      o.status = body.status;
      const line = {
        progress: `🔵 Заказ #${o.id} «${o.title}» взят в работу.`,
        done: `🟢 Заказ #${o.id} «${o.title}» выполнен. Спасибо!`,
        cancelled: `🔴 Заказ #${o.id} «${o.title}» отменён. Если это ошибка — напишите нам.`,
      }[body.status];
      pushMessage(uid, 'admin', line);
      thread(uid).unreadAdmin = 0;
      save();
      notifyUser(uid, line, closeKb(), 'note');
      return send(res, 200, { order: o, messages: thread(uid).messages, orders: userOrders(uid).reverse().slice(0, 10) });
    }

    // услуги
    if (route === 'GET /api/admin/services') return send(res, 200, { services: db.services });

    if (route === 'POST /api/admin/services') {
      const s = { id: ++db.seq.service, ...parseService(body), createdAt: Date.now() };
      db.services.push(s); save();
      return send(res, 201, { service: s });
    }

    if ((m = url.pathname.match(/^\/api\/admin\/services\/(\d+)\/(move|duplicate)$/)) && req.method === 'POST') {
      const s = db.services.find((x) => x.id === Number(m[1]));
      if (!s) throw bad('Услуга не найдена', 404);
      if (m[2] === 'duplicate') {
        const copy = { ...s, features: [...s.features], id: ++db.seq.service, title: (s.title + ' (копия)').slice(0, 80), active: false, popular: false, createdAt: Date.now() };
        db.services.splice(db.services.indexOf(s) + 1, 0, copy); save();
        return send(res, 201, { service: copy });
      }
      const same = db.services.filter((x) => x.categoryId === s.categoryId);
      const i = same.indexOf(s);
      const other = same[body.dir === 'up' ? i - 1 : i + 1];
      if (other) {
        const a = db.services.indexOf(s), b = db.services.indexOf(other);
        [db.services[a], db.services[b]] = [db.services[b], db.services[a]];
        save();
      }
      return send(res, 200, { services: db.services });
    }

    if ((m = url.pathname.match(/^\/api\/admin\/services\/(\d+)$/))) {
      const s = db.services.find((x) => x.id === Number(m[1]));
      if (!s) throw bad('Услуга не найдена', 404);
      if (req.method === 'PUT') { Object.assign(s, parseService(body)); save(); return send(res, 200, { service: s }); }
      if (req.method === 'DELETE') { db.services.splice(db.services.indexOf(s), 1); save(); return send(res, 200, { ok: true }); }
    }

    // новости и фото
    if (route === 'POST /api/admin/upload') {
      const mt = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(body.data || ''));
      if (!mt) throw bad('Нужно фото в формате JPEG');
      const buf = Buffer.from(mt[1], 'base64');
      if (buf.length < 100 || buf.length > 500 * 1024 || buf[0] !== 0xff || buf[1] !== 0xd8) throw bad('Фото слишком большое или повреждено');
      const id = crypto.randomBytes(8).toString('hex');
      await imgPut(id, buf);
      return send(res, 201, { id });
    }

    if (route === 'GET /api/admin/news') {
      return send(res, 200, { news: [...db.news].sort((a, b) => (b.pinned - a.pinned) || (b.createdAt - a.createdAt)) });
    }

    if (route === 'POST /api/admin/news') {
      if (db.news.length >= 100) throw bad('Слишком много новостей — удалите старые');
      const n = { id: ++db.seq.news, ...parseNews(body), createdAt: Date.now() };
      db.news.push(n); save();
      return send(res, 201, { news: n });
    }

    if ((m = url.pathname.match(/^\/api\/admin\/news\/(\d+)$/))) {
      const n = db.news.find((x) => x.id === Number(m[1]));
      if (!n) throw bad('Новость не найдена', 404);
      if (req.method === 'PUT') {
        const next = parseNews(body);
        const dropped = n.images.filter((i) => !next.images.includes(i));
        Object.assign(n, next); save();
        await Promise.all(dropped.map(imgDel));
        return send(res, 200, { news: n });
      }
      if (req.method === 'DELETE') {
        db.news.splice(db.news.indexOf(n), 1); save();
        await Promise.all(n.images.map(imgDel));
        return send(res, 200, { ok: true });
      }
    }

    // категории
    if (route === 'POST /api/admin/categories') {
      const name = text(body.name, 40);
      if (!name) throw bad('Укажите название');
      const c = { id: ++db.seq.category, emoji: text(body.emoji, 8) || '📁', name };
      db.categories.push(c); save();
      return send(res, 201, { category: c });
    }

    if ((m = url.pathname.match(/^\/api\/admin\/categories\/(\d+)$/)) && req.method === 'PUT') {
      const c = db.categories.find((x) => x.id === Number(m[1]));
      if (!c) throw bad('Вид услуги не найден', 404);
      const name = text(body.name, 40);
      if (!name) throw bad('Укажите название');
      c.name = name; c.emoji = text(body.emoji, 8) || '📁'; save();
      return send(res, 200, { category: c });
    }

    if ((m = url.pathname.match(/^\/api\/admin\/categories\/(\d+)$/)) && req.method === 'DELETE') {
      const id = Number(m[1]);
      if (db.services.some((s) => s.categoryId === id)) throw bad('В этом виде есть услуги — сначала перенесите или удалите их');
      db.categories = db.categories.filter((c) => c.id !== id); save();
      return send(res, 200, { ok: true });
    }

    // настройки, шаблоны, рассылка
    if (route === 'GET /api/admin/settings') {
      const audiences = Object.fromEntries(['all', 'buyers', 'active'].map((a) => [a, broadcastTargets(a, me).length]));
      return send(res, 200, { settings: db.settings, templates: db.templates, broadcasts: db.broadcasts.slice(0, 5), canBroadcast: !DEV, audiences });
    }

    if (route === 'PUT /api/admin/settings') {
      const contact = text(body.contact, 33).replace(/^@/, '');
      if (!/^[A-Za-z0-9_]{4,32}$/.test(contact)) throw bad('Юзернейм: 4–32 символа, латиница, цифры и _');
      db.settings.contact = contact;
      db.settings.banner = text(body.banner, 300);
      if (body.info !== undefined) db.settings.info = text(body.info, 1500);
      if (body.faq !== undefined) db.settings.faq = parseFaq(body.faq);
      if (body.welcome !== undefined) db.settings.welcome = text(body.welcome, 800) || DEFAULT_WELCOME;
      if (body.rates && typeof body.rates === 'object') {
        const rub = Number(body.rates.rub), stars = Number(body.rates.stars);
        if (!(rub > 0 && rub <= 1e6) || !(stars > 0 && stars <= 1e6)) throw bad('Курс — положительное число');
        db.settings.rates = { rub: Math.round(rub * 100) / 100, stars: Math.round(stars * 100) / 100 };
      }
      if (body.promo && typeof body.promo === 'object') {
        const pr = body.promo, percent = Number(pr.percent);
        if (!Number.isFinite(percent) || percent < 1 || percent > 90) throw bad('Скидка — от 1 до 90%');
        if (!Number.isFinite(dayTs(pr.start)) || !Number.isFinite(dayTs(pr.end))) throw bad('Укажите даты начала и конца акции');
        if (dayTs(pr.end) <= dayTs(pr.start)) throw bad('Конец акции должен быть позже начала');
        db.settings.promo = { enabled: Boolean(pr.enabled), percent: Math.round(percent), start: pr.start, end: pr.end, snow: Boolean(pr.snow) };
      }
      save();
      return send(res, 200, { settings: db.settings });
    }

    // объявления
    if (route === 'GET /api/admin/announcements') return send(res, 200, { announcements: db.announcements });
    if (route === 'POST /api/admin/announcements') {
      if (db.announcements.length >= 30) throw bad('Слишком много объявлений — удалите старые');
      const a = { id: ++db.seq.announcement, ...parseAnn(body), createdAt: Date.now() };
      db.announcements.unshift(a); save();
      return send(res, 201, { announcement: a });
    }
    if ((m = url.pathname.match(/^\/api\/admin\/announcements\/(\d+)$/))) {
      const a = db.announcements.find((x) => x.id === Number(m[1]));
      if (!a) throw bad('Объявление не найдено', 404);
      if (req.method === 'PUT') { Object.assign(a, parseAnn({ ...a, ...body }), { updatedAt: Date.now() }); save(); return send(res, 200, { announcement: a }); }
      if (req.method === 'DELETE') { db.announcements.splice(db.announcements.indexOf(a), 1); save(); return send(res, 200, { ok: true }); }
    }

    if (route === 'GET /api/admin/promocodes') return send(res, 200, { promocodes: db.promocodes });
    if (route === 'POST /api/admin/promocodes') {
      const p = { id: ++db.seq.promocode, ...parsePromo(body, 0), used: 0, usedBy: [], createdAt: Date.now() };
      db.promocodes.unshift(p); save();
      return send(res, 201, { promocode: p });
    }
    if ((m = url.pathname.match(/^\/api\/admin\/promocodes\/(\d+)$/))) {
      const p = db.promocodes.find((x) => x.id === Number(m[1]));
      if (!p) throw bad('Промокод не найден', 404);
      if (req.method === 'PUT') { Object.assign(p, parsePromo({ ...p, ...body }, p.id)); save(); return send(res, 200, { promocode: p }); }
      if (req.method === 'DELETE') { db.promocodes.splice(db.promocodes.indexOf(p), 1); save(); return send(res, 200, { ok: true }); }
    }

    if (route === 'POST /api/admin/templates') {
      const t = { id: ++db.seq.template, ...parseTemplate(body) };
      db.templates.push(t); save();
      return send(res, 201, { template: t });
    }

    if ((m = url.pathname.match(/^\/api\/admin\/templates\/(\d+)$/))) {
      const t = db.templates.find((x) => x.id === Number(m[1]));
      if (!t) throw bad('Шаблон не найден', 404);
      if (req.method === 'PUT') { Object.assign(t, parseTemplate(body)); save(); return send(res, 200, { template: t }); }
      if (req.method === 'DELETE') { db.templates.splice(db.templates.indexOf(t), 1); save(); return send(res, 200, { ok: true }); }
    }

    if (route === 'POST /api/admin/broadcast') {
      const msg = text(body.text, 3500);
      if (!msg) throw bad('Введите текст рассылки');
      if (!BOT_TOKEN) throw bad('Рассылка работает только с настроенным BOT_TOKEN');
      const shopUrl = appUrl || `https://${req.headers.host}/`;
      const extra = body.shop ? kb([[{ text: '🛍 Открыть магазин', web_app: { url: shopUrl }, style: 'primary' }], [B('✖ Закрыть', 'del', 'danger')]]) : closeKb();
      // тест: сообщение уходит только самому администратору
      if (body.test) {
        const ok = await tgSend(me.id, msg, extra);
        if (!ok) throw bad('Не удалось отправить тест. Сначала запустите бота: откройте его и нажмите /start');
        return send(res, 200, { ok: true });
      }
      if (broadcasting) throw bad('Предыдущая рассылка ещё идёт');
      const audience = ['buyers', 'active'].includes(body.audience) ? body.audience : 'all';
      const targets = broadcastTargets(audience, me);
      if (!targets.length) throw bad('В этой группе пока нет получателей');
      const rec = { id: ++db.seq.broadcast, ts: Date.now(), text: msg, audience, total: targets.length, sent: 0, failed: 0, done: false };
      db.broadcasts.unshift(rec); db.broadcasts.length = Math.min(db.broadcasts.length, 20);
      save();
      broadcasting = true;
      const job = (async () => {
        for (const u of targets) {
          (await tgSend(u.id, msg, extra)) ? rec.sent++ : rec.failed++;
          await sleep(50); // ≈20 сообщений в секунду, в пределах лимитов Telegram
        }
        rec.done = true; broadcasting = false; save();
      })().catch((e) => { console.error(e); broadcasting = false; });
      if (USE_REDIS) await job; // на Vercel фоновая работа после ответа не выживает
      return send(res, 202, { broadcast: rec });
    }
  }

  throw bad('Не найдено', 404);
}

// ───────────────────────── Статика ─────────────────────────
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.json': 'application/json',
};
const CSP = [
  "default-src 'self'",
  "script-src 'self' https://telegram.org",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' https: data:",
  "connect-src 'self'",
  "base-uri 'none'",
].join('; ');

function serveStatic(req, res, url) {
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
  let rel;
  try { rel = decodeURIComponent(url.pathname); } catch (_) { res.writeHead(400); return res.end(); }
  if (rel === '/') rel = '/index.html';
  const file = path.normalize(path.join(PUBLIC_DIR, rel));
  if (!file.startsWith(PUBLIC_DIR + path.sep)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Не найдено'); }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file)] || 'application/octet-stream',
      'Cache-Control': path.extname(file) === '.webp' ? 'public, max-age=86400' : 'no-cache',
      'Content-Security-Policy': CSP,
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
    });
    res.end(req.method === 'HEAD' ? undefined : buf);
  });
}

// ───────────────────────── Запуск ─────────────────────────
// ───────────────────────── Бот: меню в чате ─────────────────────────
let appUrl = process.env.APP_URL || '';
const SCREEN_ICON = { new: '🟡', progress: '🔵', done: '🟢', cancelled: '🔴' };

function screenFor(d, uid) {
  if (d.startsWith('a') && (d === 'a' || d.startsWith('a:'))) return isAdmin(uid) ? adminScreen(d, uid) : screenFor('menu', uid);
  const shop = { text: '🛍 Открыть магазин', web_app: { url: appUrl }, style: 'primary' };
  const back = B('⬅️ В меню', 'menu', 'danger');

  if (d === 'info') {
    const info = fill(db.settings.info).trim();
    return { text: `ℹ️ <b>О магазине</b>\n\n${hx(info || 'Информация скоро появится.')}`, rows: [[shop], [back]] };
  }
  if (d === 'faq') {
    const faq = db.settings.faq || [];
    if (!faq.length) return { text: '❓ <b>Вопросы и ответы</b>\n\nПока пусто.', rows: [[back]] };
    return {
      text: '❓ <b>Вопросы и ответы</b>\n\nВыберите вопрос:',
      rows: [...faq.map((f, i) => [B(f.q.slice(0, 60), `faq:${i}`, i % 2 ? 'danger' : 'primary')]), [back]],
    };
  }
  const m = /^faq:(\d+)$/.exec(d);
  if (m) {
    const f = (db.settings.faq || [])[Number(m[1])];
    if (!f) return screenFor('faq', uid);
    return {
      text: `❓ <b>${hx(f.q)}</b>\n\n${hx(fill(f.a))}`,
      rows: [[B('⬅️ К вопросам', 'faq', 'danger'), B('💬 Спросить', 'support', 'primary')]],
    };
  }
  if (d === 'orders') {
    const list = userOrders(uid).slice(-8).reverse();
    const body = list.length
      ? list.map((o) => `${SCREEN_ICON[o.status] || '⚪'} <b>#${o.id}</b> ${hx(o.emoji)} ${hx(o.title)}\n     ${STATUS_RU[o.status]} · ${hx(priceLabel(o))}`).join('\n\n')
      : 'Заказов пока нет. Выберите услугу в магазине и нажмите «Купить».';
    return { text: `📦 <b>Мои заказы</b>\n\n${body}`, rows: [[shop], [back]] };
  }
  if (d === 'support') {
    return {
      text: '💬 <b>Поддержка</b>\n\nНапишите свой вопрос — одним или несколькими сообщениями. Я передам их менеджеру, ответ придёт сюда.\n\n<i>Когда закончите, нажмите «В меню».</i>',
      rows: [[back]],
    };
  }
  // главное меню
  return {
    text: `👋 <b>ColdShop</b>\n${hx(fill(db.settings.welcome || DEFAULT_WELCOME))}\n\nВыберите раздел. Чтобы написать менеджеру — «Поддержка».`,
    rows: [
      [shop],
      [B('ℹ️ О магазине', 'info', 'danger'), B('❓ Вопросы', 'faq', 'primary')],
      [B('📦 Мои заказы', 'orders', 'primary'), B('💬 Поддержка', 'support', 'danger')],
      ...(isAdmin(uid) ? [[B('🛠 Админ-панель', 'a', 'primary')]] : []),
    ],
  };
}


// ───────── Бот: админ-панель в чате ─────────
const money$ = (n) => '$' + (Math.round(Number(n) * 100) / 100);
const ST_ICON = { new: '🟡', progress: '🔵', done: '🟢', cancelled: '🔴' };
const userLabel = (uid) => { const u = db.users[uid]; return u ? `${u.name}${u.username ? ' @' + u.username : ''}` : `ID ${uid}`; };
const shortTs = (ts) => new Date(ts + MSK).toISOString().slice(5, 16).replace('T', ' ');

function setOrderStatus(o, status) { applyStatus(o, status); }
function adminSend(uid, msg) {
  pushMessage(uid, 'admin', msg, []);
  thread(uid).unreadAdmin = 0;
  botState(uid).support = true;
  notifyUser(uid, `💬 Ответ поддержки:\n\n${msg}`, kb([[B('💬 Ответить', 'reply', 'primary'), B('✖ Закрыть', 'del', 'danger')]]));
}

function adminScreen(d, aid) {
  const home = B('⬅️ Админ-панель', 'a', 'danger');
  const o = overview();
  if (d === 'a') {
    return {
      text: `🛠 <b>Админ-панель</b>\n\n🟡 Новых заявок: <b>${o.orders.new}</b>\n🔵 В работе: <b>${o.orders.progress}</b>\n🟢 Выполнено: <b>${o.orders.done}</b>\n💬 Непрочитанных чатов: <b>${o.unreadChats}</b>\n\n💰 Выручка: <b>${money$(o.revenue)}</b>\n⏳ В работе на сумму: <b>${money$(o.pipeline)}</b>\n👥 Клиентов: <b>${o.users}</b> (+${o.newUsers7d} за неделю)`,
      rows: [
        [B(`📋 Заявки${o.orders.new ? ` (${o.orders.new})` : ''}`, 'a:o:new', 'primary'), B(`💬 Чаты${o.unreadChats ? ` (${o.unreadChats})` : ''}`, 'a:c', 'primary')],
        [B('🎟 Промокоды', 'a:p', 'danger'), B('🛍 Услуги', 'a:s', 'danger')],
        [{ text: '🖥 Полная панель', web_app: { url: appUrl } }, B('🔄 Обновить', 'a', 'primary')],
        [B('⬅️ В меню', 'menu', 'danger')],
      ],
    };
  }
  let m;
  if ((m = /^a:o:(new|progress|done|all)$/.exec(d))) {
    const f = m[1];
    const list = [...db.orders].reverse().filter((x) => f === 'all' || x.status === f).slice(0, 8);
    const tabs = [['new', '🟡 Новые'], ['progress', '🔵 В работе'], ['done', '🟢 Готово'], ['all', 'Все']].map(([k, l]) => B(k === f ? `• ${l}` : l, `a:o:${k}`, k === f ? 'primary' : undefined));
    return {
      text: `📋 <b>Заявки</b>${list.length ? '' : '\n\nЗдесь пока пусто.'}`,
      rows: [tabs.slice(0, 2), tabs.slice(2), ...list.map((x) => [B(`${ST_ICON[x.status]} #${x.id} ${x.title} · ${money$(x.price)}`.slice(0, 60), `a:od:${x.id}`)]), [home]],
    };
  }
  if ((m = /^a:od:(\d+)$/.exec(d))) {
    const x = db.orders.find((y) => y.id === Number(m[1]));
    if (!x) return adminScreen('a:o:new', aid);
    return {
      text: `${ST_ICON[x.status]} <b>Заявка #${x.id}</b>\n${hx(x.emoji)} ${hx(x.title)} · ${hx(priceLabel(x))}\nСтатус: <b>${STATUS_RU[x.status]}</b>\nКлиент: ${hx(userLabel(x.userId))}\nСоздана: ${shortTs(x.createdAt)} (МСК)${x.note ? `\n\n💬 ${hx(x.note)}` : ''}${x.adminNote ? `\n📝 ${hx(x.adminNote)}` : ''}`,
      rows: [
        [B('▶️ В работу', `a:os:${x.id}:progress`, 'primary'), B('✅ Готово', `a:os:${x.id}:done`, 'primary')],
        [B('✖ Отмена', `a:os:${x.id}:cancelled`, 'danger'), B('✉️ Написать', `a:wr:${x.userId}`, 'primary')],
        ...(tgProfileUrl(db.users[x.userId]) ? [[{ text: '✈️ Открыть Telegram клиента', url: tgProfileUrl(db.users[x.userId]) }]] : []),
        [B('⬅️ К заявкам', 'a:o:new', 'danger')],
      ],
    };
  }
  if (d === 'a:c') {
    const list = Object.entries(db.threads).filter(([, t]) => t.messages.length).sort((a, b) => b[1].updatedAt - a[1].updatedAt).slice(0, 8);
    return {
      text: `💬 <b>Чаты</b>${list.length ? '\n\nВыберите диалог:' : '\n\nПереписок пока нет.'}`,
      rows: [...list.map(([uid, t]) => [B(`${t.unreadAdmin ? '🔴' : '⚪'} ${userLabel(uid)}${t.unreadAdmin ? ` (${t.unreadAdmin})` : ''}`.slice(0, 60), `a:cd:${uid}`, t.unreadAdmin ? 'primary' : undefined)]), [home]],
    };
  }
  if ((m = /^a:cd:(\d+)$/.exec(d))) {
    const uid = Number(m[1]), t = thread(uid);
    if (t.unreadAdmin) t.unreadAdmin = 0;
    const last = t.messages.slice(-6).map((x) => `${x.from === 'admin' ? '🛠 Вы' : '👤'}: ${hx(x.text).slice(0, 300)}`).join('\n\n') || 'Сообщений нет.';
    const u = db.users[uid];
    return {
      text: `💬 <b>${hx(userLabel(uid))}</b>\n\n${last}`,
      rows: [
        [B('✉️ Ответить', `a:wr:${uid}`, 'primary'), B(u && u.banned ? '🔓 Разблокировать' : '🚫 Блок', `a:ban:${uid}`, 'danger')],
        [B('⬅️ К чатам', 'a:c', 'danger')],
      ],
    };
  }
  if ((m = /^a:wr:(\d+)$/.exec(d))) {
    return {
      text: `✉️ <b>Ответ клиенту</b>\n${hx(userLabel(Number(m[1])))}\n\nНапишите сообщение в этот чат — я отправлю его клиенту.`,
      rows: [[B('✖ Отмена', `a:cd:${m[1]}`, 'danger')]],
    };
  }
  if (d === 'a:p') {
    const list = db.promocodes.slice(0, 8);
    return {
      text: `🎟 <b>Промокоды</b>\nКаждый код пополняет баланс клиента.${list.length ? '' : '\n\nПока нет ни одного.'}\n\n${list.map((p) => `${p.active ? '🟢' : '⚪'} <code>${hx(p.code)}</code> · +${money$(p.value)} · ${p.used || 0}${p.maxUses ? '/' + p.maxUses : ''} исп.`).join('\n')}`,
      rows: [...list.map((p) => [B(`${p.active ? '⏸ Выключить' : '▶️ Включить'} ${p.code}`, `a:pt:${p.id}`, p.active ? 'danger' : 'primary')]), [B('➕ Создать код', 'a:pn', 'primary')], [home]],
    };
  }
  if (d === 'a:pn') {
    return {
      text: '🎟 <b>Новый промокод</b>\n\nОтправьте сообщением:\n<code>КОД СУММА [ЛИМИТ]</code>\n\nНапример: <code>WELCOME 5 100</code> — код даёт $5, всего 100 активаций. Лимит можно не указывать.',
      rows: [[B('✖ Отмена', 'a:p', 'danger')]],
    };
  }
  if (d === 'a:s') {
    const list = db.services.slice(0, 14);
    return {
      text: `🛍 <b>Услуги</b>\nСлева — показать или скрыть услугу, справа — сделать бесплатной (🎁) или вернуть цену.`,
      rows: [...list.map((x) => [B(`${x.active ? '🟢' : '⚪'} ${x.title} · ${x.free ? 'бесплатно' : money$(x.price)}`.slice(0, 60), `a:st:${x.id}`), B(x.free ? '🎁 Вернуть цену' : '🎁 Бесплатно', `a:sf:${x.id}`, x.free ? 'primary' : undefined)]), [home]],
    };
  }
  return adminScreen('a', aid);
}

// Действия админа из бота. Возвращает id экрана, который нужно показать после действия.
function adminAction(d, aid) {
  let m;
  if ((m = /^a:os:(\d+):(\w+)$/.exec(d))) { const o = db.orders.find((x) => x.id === Number(m[1])); if (o) { setOrderStatus(o, m[2]); save(); } return `a:od:${m[1]}`; }
  if ((m = /^a:ban:(\d+)$/.exec(d))) { const u = db.users[m[1]]; if (u && !isAdmin(u.id)) { u.banned = !u.banned; save(); } return `a:cd:${m[1]}`; }
  if ((m = /^a:pt:(\d+)$/.exec(d))) { const p = db.promocodes.find((x) => x.id === Number(m[1])); if (p) { p.active = !p.active; save(); } return 'a:p'; }
  if ((m = /^a:st:(\d+)$/.exec(d))) { const x = db.services.find((y) => y.id === Number(m[1])); if (x) { x.active = !x.active; save(); } return 'a:s'; }
  if ((m = /^a:sf:(\d+)$/.exec(d))) {
    const x = db.services.find((y) => y.id === Number(m[1]));
    if (x) {
      if (!x.free) { x.paidPrice = x.price; x.free = true; x.price = 0; x.priceFrom = false; }
      else if (x.paidPrice > 0) { x.free = false; x.price = x.paidPrice; x.paidPrice = 0; }
      save();
    }
    return 'a:s';
  }
  return d;
}

// Текст от админа, пока бот ждёт ответ клиенту или новый промокод. Возвращает экран или null.
function adminText(bs, body, aid) {
  const st = bs.adm; bs.adm = null;
  if (!st) return null;
  if (st.mode === 'reply') {
    const msg = text(body, 2000);
    if (!msg || !db.users[st.uid]) return null;
    adminSend(st.uid, msg); save();
    return `a:cd:${st.uid}`;
  }
  if (st.mode === 'promo') {
    const [code, val, lim] = body.split(/\s+/);
    try {
      const p = { id: ++db.seq.promocode, ...parsePromo({ code, value: Number(String(val).replace(',', '.')), maxUses: Number(lim) || 0 }, 0), used: 0, usedBy: [], createdAt: Date.now() };
      db.promocodes.unshift(p); save();
    } catch (e) {
      bs.adm = st; save();
      tgCall('sendMessage', { chat_id: aid, text: `⚠️ ${e.message || 'Не получилось'}. Формат: КОД СУММА [ЛИМИТ]` });
      return 'keep';
    }
    return 'a:p';
  }
  return null;
}

// Показать экран: правим текущее сообщение меню; если нельзя — шлём новое, а старое удаляем.
async function showScreen(chatId, scr, editId) {
  const bs = botState(chatId);
  const payload = { text: scr.text, parse_mode: 'HTML', link_preview_options: { is_disabled: true }, ...kb(scr.rows) };
  if (editId) {
    const r = await tgCall('editMessageText', { chat_id: chatId, message_id: editId, ...payload });
    if (r && (r.ok || /not modified/i.test(r.description || ''))) { bs.menu = editId; save(); return; }
  }
  const old = bs.menu;
  const r = await tgCall('sendMessage', { chat_id: chatId, ...payload });
  if (r && r.ok) { bs.menu = r.result.message_id; save(); }
  if (old && old !== bs.menu) tgCall('deleteMessage', { chat_id: chatId, message_id: old });
}

async function onBotMessage(m) {
  if (!m.chat || m.chat.type !== 'private' || !m.from || m.from.is_bot) return;
  const uid = m.from.id;
  const me = upsertUser(m.from);
  if (me.banned) return;
  try { rateLimit(uid); } catch (_) { return; }
  const bs = botState(uid);
  const body = typeof m.text === 'string' ? m.text.trim() : '';
  const isCommand = body.startsWith('/');

  if (bs.adm && isAdmin(uid) && !isCommand && body) {
    tgCall('deleteMessage', { chat_id: uid, message_id: m.message_id });
    const next = adminText(bs, body, uid);
    if (next === 'keep') return;
    return showScreen(uid, screenFor(next || 'a', uid));
  }
  if (bs.adm) { bs.adm = null; save(); }

  if (bs.support && !isCommand) {
    if (!body) { // фото, стикеры и т.п.
      tgCall('sendMessage', { chat_id: uid, text: 'Пока принимаю только текст ✍️', reply_parameters: { message_id: m.message_id } });
      return;
    }
    const msg = text(body, 2000);
    pushMessage(me.id, 'user', msg);
    save();
    notifyAdmins(`💬 Сообщение в поддержку\nОт: ${me.name}${me.username ? ' @' + me.username : ''}\n\n${msg}`);
    // сообщение остаётся в чате, а «галочка» показывает, что оно дошло
    tgCall('setMessageReaction', { chat_id: uid, message_id: m.message_id, reaction: [{ type: 'emoji', emoji: '👍' }] });
    return;
  }

  // команда или посторонний текст: убираем сообщение клиента и показываем свежее меню
  bs.support = false; save();
  tgCall('deleteMessage', { chat_id: uid, message_id: m.message_id });
  await showScreen(uid, screenFor('menu', uid));
}

async function onBotCallback(q) {
  tgCall('answerCallbackQuery', { callback_query_id: q.id });
  const msg = q.message;
  if (!msg || !msg.chat || msg.chat.type !== 'private' || !q.from) return;
  const uid = q.from.id;
  const me = upsertUser(q.from);
  if (me.banned) return;
  try { rateLimit(uid); } catch (_) { return; }
  const d = String(q.data || '');
  if (d === 'del') { tgCall('deleteMessage', { chat_id: uid, message_id: msg.message_id }); return; }
  const bs = botState(uid);
  if (d === 'reply') { // «Ответить» под сообщением поддержки: открываем экран поддержки новым меню
    bs.support = true; save();
    return showScreen(uid, screenFor('support', uid));
  }
  if (d === 'a' || d.startsWith('a:')) {
    if (!isAdmin(uid)) return;
    bs.support = false;
    let m;
    if ((m = /^a:wr:(\d+)$/.exec(d))) bs.adm = { mode: 'reply', uid: Number(m[1]) };
    else if (d === 'a:pn') bs.adm = { mode: 'promo' };
    else bs.adm = null;
    const to = adminAction(d, uid);
    save();
    return showScreen(uid, screenFor(to, uid), msg.message_id);
  }
  bs.adm = null;
  bs.support = d === 'support'; save();
  await showScreen(uid, screenFor(d, uid), msg.message_id);
}

const hookAuthorized = (req) => Boolean(BOT_TOKEN && WEBHOOK_SECRET && req.headers['x-telegram-bot-api-secret-token'] === WEBHOOK_SECRET);

async function handleWebhook(req, res) {
  const upd = await readJson(req);
  if (!process.env.APP_URL) appUrl = `https://${req.headers.host}/`;
  try {
    if (upd.pre_checkout_query) await onPreCheckout(upd.pre_checkout_query);
    else if (upd.message && upd.message.successful_payment) onPaymentDone(upd.message);
    else if (upd.callback_query) await onBotCallback(upd.callback_query);
    else if (upd.message) await onBotMessage(upd.message);
  } catch (e) { console.error('webhook:', e); } // всегда отвечаем 200, чтобы Telegram не слал повторы
  send(res, 200, { ok: true });
}

function fail(res, e) {
  if (!e.code) console.error(e);
  send(res, e.code || 500, { error: e.code ? e.message : 'Внутренняя ошибка сервера' });
}

async function handle(req, res) {
  try {
    const url = new URL(req.url, 'http://localhost');
    if (!url.pathname.startsWith('/api/')) return serveStatic(req, res, url);
    const im = req.method === 'GET' && url.pathname.match(/^\/api\/img\/([a-f0-9]{16})$/);
    if (im) {
      const buf = await imgGet(im[1]);
      if (!buf) throw bad('Фото не найдено', 404);
      res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' });
      return res.end(buf);
    }
    const hook = url.pathname === '/api/webhook' && req.method === 'POST';
    if (hook && !hookAuthorized(req)) throw bad('Нет доступа', 403);
    const run = hook ? handleWebhook : handleApi;
    if (!USE_REDIS) {
      if (ON_VERCEL) throw bad('Не подключена база Redis (Upstash) — см. README, раздел «Vercel».', 503);
      return await run(req, res, url);
    }
    return await exclusive(async () => {
      // Откладываем отправку ответа до тех пор, пока база и уведомления не сохранены.
      const realHead = res.writeHead.bind(res), realEnd = res.end.bind(res);
      let head = null, end = null;
      res.writeHead = (...a) => { head = a; return res; };
      res.end = (...a) => { end = a; return res; };
      try { await refreshDb(); await run(req, res, url); } catch (e) { fail(res, e); }
      let saved = true;
      try { await settle(); } catch (e) { console.error(e); saved = false; }
      res.writeHead = realHead; res.end = realEnd;
      if (!saved) return send(res, 500, { error: 'Не удалось сохранить данные. Попробуйте ещё раз.' });
      if (head) realHead(...head);
      if (end) realEnd(...end);
    });
  } catch (e) {
    fail(res, e);
  }
}

const server = http.createServer(handle);

if (require.main === module) {
  server.listen(PORT, () => console.log(`ColdShop запущен: http://localhost:${PORT}${DEV ? '  (dev, админ: ?uid=1, клиент: ?uid=2)' : ''}`));
}
module.exports = { server, handle, verifyInitData, _bot: { onPreCheckout, onPaymentDone, screenFor, onBotCallback, onBotMessage, getDb: () => db } };
