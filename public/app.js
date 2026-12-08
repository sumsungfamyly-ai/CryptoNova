(() => {
  'use strict';

  const tg = window.Telegram && window.Telegram.WebApp;
  if (tg) {
    tg.ready();
    tg.expand();
  }

  // ───────── тема и настройки отображения ─────────
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (_) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (_) { /* нет хранилища */ } };
  const themePref = () => { const v = lsGet('cs_theme', 'dark'); return ['dark', 'light', 'auto'].includes(v) ? v : 'dark'; };
  const themeNow = () => {
    const p = themePref();
    if (p !== 'auto') return p;
    if (tg && tg.colorScheme) return tg.colorScheme === 'light' ? 'light' : 'dark';
    return window.matchMedia && matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  };
  const animOn = () => lsGet('cs_anim', '1') !== '0';
  const APP_VERSION = '2.1.0';
  const CURRENCIES = [['usd', '$', 'Доллары'], ['rub', '₽', 'Рубли'], ['stars', '⭐', 'Stars']];
  const curPref = () => { const v = lsGet('cs_cur', 'usd'); return ['usd', 'rub', 'stars'].includes(v) ? v : 'usd'; };
  function applyTheme() {
    const t = themeNow(), root = document.documentElement;
    root.dataset.theme = t;
    root.classList.toggle('noanim', !animOn());
    const m = document.querySelector('meta[name=color-scheme]'); if (m) m.content = t;
    const c = t === 'light' ? '#f2f2f7' : '#0b0b0d';
    if (tg) { try { tg.setHeaderColor(c); tg.setBackgroundColor(c); } catch (_) { /* старые клиенты */ } }
  }
  applyTheme();
  if (tg && tg.onEvent) tg.onEvent('themeChanged', () => { if (themePref() === 'auto') applyTheme(); });

  // Клавиатура и размер экрана: чат поддержки живёт ровно в видимой области и не «ездит»
  (function watchViewport() {
    const vv = window.visualViewport, root = document.documentElement;
    const sync = () => {
      root.style.setProperty('--vh', (vv ? vv.height : window.innerHeight) + 'px');
      root.style.setProperty('--vt', (vv ? vv.offsetTop : 0) + 'px');
    };
    sync();
    if (vv) { vv.addEventListener('resize', sync); vv.addEventListener('scroll', sync); }
    window.addEventListener('resize', sync);
  })();

  // ───────── утилиты ─────────
  const $ = (s) => document.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const plural = (n, f) => { const a = Math.abs(n) % 100, b = a % 10; if (a > 10 && a < 20) return f[2]; if (b > 1 && b < 5) return f[1]; if (b === 1) return f[0]; return f[2]; };
  const fmtDate = (ts) => new Date(ts).toLocaleDateString('ru-RU');
  const fmtTime = (ts) => {
    const d = new Date(ts), t = d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    return d.toDateString() === new Date().toDateString() ? t : `${d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' })} ${t}`;
  };
  const buzz = (t = 'light') => { try { tg && tg.HapticFeedback.impactOccurred(t); } catch (_) { /* нет вибро */ } };
  const buzzOk = () => { try { tg && tg.HapticFeedback.notificationOccurred('success'); } catch (_) { /* нет вибро */ } };

  const ICON = {
    home: '<path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 10v9.5h13V10"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="3"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7"/><path d="M3 13h18"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 5-5.5 8-5.5s6.5 1.5 8 5.5"/>',
    chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z"/>',
    news: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><path d="M8 9h8M8 12.5h8M8 16h4.5"/>',
    shield: '<path d="M12 3 4.5 6v5.5c0 4.5 3.2 8 7.5 9.5 4.3-1.5 7.5-5 7.5-9.5V6L12 3Z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
    chev: '<path d="m9 6 6 6-6 6"/>',
    back: '<path d="m15 6-6 6 6 6"/>',
    send: '<path d="M12 19V5M5 12l7-7 7 7"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="m13.5 6.5 4 4"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    eyeoff: '<path d="M3 3l18 18M10.6 5.1A9.6 9.6 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.3 6.4A17 17 0 0 0 2 12s3.6 7 10 7c1.6 0 3-.4 4.3-1"/>',
  };
  const svg = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;

  const STATUS = { new: 'Новый', progress: 'В работе', done: 'Выполнен', cancelled: 'Отменён' };
  const COLOR_OPTS = [['blue', '🔵 Синяя'], ['red', '🔴 Красная'], ['green', '🟢 Зелёная'], ['orange', '🟠 Оранжевая'], ['purple', '🟣 Фиолетовая'], ['gray', '⚪ Серая']];

  // Быстрые кнопки клиента в чате поддержки
  const CLIENT_QUICK = [
    { k: 'price', l: 'Цены', t: 'Подскажите цены и сроки' },
    { k: 'status', l: 'Мой заказ', t: 'Какой статус моего заказа?' },
    { k: 'order', l: 'Заказать', t: 'Хочу оформить заказ' },
    { k: 'project', l: 'Свой проект', t: 'Хочу обсудить индивидуальный проект' },
    { k: 'problem', l: 'Проблема', t: 'У меня возникла проблема, нужна помощь' },
  ];
  // Готовые наборы кнопок для админа
  const PRESETS = {
    yesno: [['Да', 'green'], ['Нет', 'red']],
    agree: [['Согласен', 'green'], ['Нужны правки', 'orange'], ['Отказаться', 'red']],
    pay: [['Как оплатить?', 'blue'], ['Позже', 'gray']],
    menu: [['Узнать цену', 'blue'], ['Сроки', 'purple'], ['Позвать менеджера', 'orange']],
  };

  // ───────── состояние ─────────
  const S = {
    me: null, news: [], cats: [], services: [], stats: { orders: 0, spent: 0 }, settings: { contact: 'coldchest', banner: '' },
    view: 'home', catId: null,
    orders: [], messages: [], counters: {},
    admin: {
      tab: 'overview', ov: null, news: [], promos: null, anns: null, orders: [], ordersFilter: 'all', chats: [], services: [], users: [], usersQ: '',
      cfg: { settings: null, templates: [], broadcasts: [], canBroadcast: false, audiences: {} },
      chatUid: null, chatUser: null, messages: [], chatOrders: [], templates: [],
    },
  };

  // ───────── API / Telegram ─────────
  async function api(method, path, body) {
    const headers = { 'Content-Type': 'application/json' };
    if (tg && tg.initData) headers['X-Init-Data'] = tg.initData;
    else { const u = new URLSearchParams(location.search).get('uid'); if (u) headers['X-Dev-User'] = u; }
    const r = await fetch('/api' + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error || `Ошибка ${r.status}`);
    return data;
  }

  function openTelegram(url) {
    if (tg && tg.openTelegramLink && /^https:\/\/t\.me\//i.test(url)) tg.openTelegramLink(url);
    else if (tg && tg.openLink) tg.openLink(url);
    else window.open(url, '_blank', 'noopener');
  }
  const contactUrl = (msg) => `https://t.me/${S.settings.contact}${msg ? '?text=' + encodeURIComponent(msg) : ''}`;

  let toastTimer;
  function toast(msg, isErr) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.toggle('err', !!isErr);
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
    if (isErr) buzz('heavy');
  }
  const guard = (fn) => async (...a) => { try { return await fn(...a); } catch (e) { toast(e.message, true); } };

  function confirmDlg(msg) {
    return new Promise((ok) => {
      if (tg && tg.showConfirm) tg.showConfirm(msg, (r) => ok(!!r)); else ok(window.confirm(msg));
    });
  }

  // ───────── фрагменты разметки ─────────
  const onSale = (s) => s.salePrice != null && promoPhase() === 'active';
  const priceHtml = (s) => {
    if (s.free) return '<span class="free">Бесплатно</span>';
    if (!(s.price > 0)) return '<small>договорная</small>';
    const from = s.priceFrom ? '<small>от</small> ' : '';
    return onSale(s) ? `${from}<s class="old">${money(s.price)}</s> <span class="sale">${money(s.salePrice)}</span>` : `${from}${money(s.price)}`;
  };
  const priceText = (s) => {
    if (s.free || (s.promoCode && s.price === 0)) return 'бесплатно';
    if (!(s.price > 0)) return 'договорная';
    const from = s.priceFrom ? 'от ' : '';
    if (onSale(s)) return `${from}${money(s.salePrice)} (−${promo().percent}%)`;
    if (s.price === 0) return 'бесплатно';
    return `${from}${money(s.price)}${s.discount ? ` (−${s.discount}%)` : ''}${s.promoCode ? ` · 🎟 ${s.promoCode}` : ''}`;
  };
  const initial = (n) => esc((n || '?').trim().charAt(0).toUpperCase());
  const avatar = (u, cls) => `<div class="${cls}">${u.photo ? `<img src="${esc(u.photo)}" alt="" referrerpolicy="no-referrer">` : initial(u.name)}</div>`;
  const colorOpts = (sel) => COLOR_OPTS.map(([v, l]) => `<option value="${v}" ${v === sel ? 'selected' : ''}>${l}</option>`).join('');
  // Цены хранятся в долларах, а показываются в валюте, которую выбрал клиент (курс задаёт админ)
  const rates = () => ({ rub: 90, stars: 50, ...((S.settings && S.settings.rates) || {}) });
  const grp = (n) => n.toLocaleString('ru-RU');
  function money(usd) {
    const n = Number(usd) || 0, c = curPref();
    if (c === 'rub') return `${grp(Math.round(n * rates().rub))} ₽`;
    if (c === 'stars') return `${grp(Math.ceil(n * rates().stars))} ⭐`;
    return '$' + (Math.round(n * 100) / 100);
  }
  const fmtMoney = money;
  // число и знак отдельно — чтобы считать баланс «наращиванием» в выбранной валюте
  function moneyParts(usd) {
    const n = Number(usd) || 0, c = curPref();
    if (c === 'rub') return { v: Math.round(n * rates().rub), sym: ' ₽', dec: 0 };
    if (c === 'stars') return { v: Math.ceil(n * rates().stars), sym: ' ⭐', dec: 0 };
    return { v: Math.round(n * 100) / 100, sym: '', pre: '$', dec: 2 };
  }
  const fmtParts = (x, v) => `${x.pre || ''}${x.dec ? (Math.round(v * 100) / 100).toLocaleString('ru-RU', { minimumFractionDigits: Number.isInteger(Math.round(v * 100) / 100) ? 0 : 2, maximumFractionDigits: 2 }) : grp(Math.round(v))}${x.sym}`;
  const reduceMotion = () => !animOn() || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  // плавный счётчик: от одной суммы к другой (в $), показ — в выбранной валюте
  function countUp(el, fromUsd, toUsd, ms = 1500) {
    if (!el) return;
    const a = moneyParts(fromUsd), b = moneyParts(toUsd);
    if (reduceMotion()) { el.textContent = fmtParts(b, b.v); return; }
    const t0 = performance.now();
    cancelAnimationFrame(el._raf);
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 4);
      el.textContent = fmtParts(b, a.v + (b.v - a.v) * e);
      if (k < 1 && el.isConnected) el._raf = requestAnimationFrame(tick);
    };
    el._raf = requestAnimationFrame(tick);
  }

  const tile = (s) => `
    <button class="tile" data-action="service" data-id="${s.id}">
      <div><div class="ico">${esc(s.emoji)}</div><div class="t-title">${esc(s.title)}</div></div>
      <div class="t-foot"><div class="price">${priceHtml(s)}</div>${s.days ? `<div class="pill">${esc(s.days)}</div>` : ''}</div>
    </button>`;

  const topBar = (title) => `<div class="top"><button class="circle" data-action="back" aria-label="Назад">${svg('back')}</button><h1>${esc(title)}</h1></div>`;

  const composer = (quickHtml, cls = '') => `
    <div class="chatbar ${cls}">
      ${quickHtml ? `<div class="quick">${quickHtml}</div>` : ''}
      <form data-form="chat" autocomplete="off">
        <input name="text" placeholder="Сообщение…" maxlength="2000" enterkeyhint="send">
        <button type="submit" aria-label="Отправить">${svg('send')}</button>
      </form>
    </div>`;

  // ───────── экраны клиента ─────────
  function viewHome() {
    const popular = S.services.filter((s) => s.popular);
    const cats = S.cats.filter((c) => S.services.some((s) => s.categoryId === c.id));
    const banner = annHome() + (S.settings.banner ? `<div class="banner">${esc(S.settings.banner)}</div>` : '');
    if (!S.services.length) return `${banner}<h1>Магазин</h1><div class="empty">Услуги скоро появятся</div>`;
    return `
      ${banner}
      ${popular.length ? `<h1>Популярное</h1><div class="grid">${popular.map(tile).join('')}</div>` : ''}
      <h3>Категории</h3>
      ${cats.map((c) => {
        const n = S.services.filter((s) => s.categoryId === c.id).length;
        return `<button class="row" data-action="cat" data-id="${c.id}">
          <div class="row-ico">${esc(c.emoji)}</div>
          <div class="row-txt"><b>${esc(c.name)}</b><span>${n} ${plural(n, ['услуга', 'услуги', 'услуг'])}</span></div>
          <div class="circle">${svg('chev')}</div></button>`;
      }).join('')}
      <button class="row" data-action="contact">
        <div class="row-ico">💬</div>
        <div class="row-txt"><b>Написать @${esc(S.settings.contact)}</b><span>Ответим лично в Telegram</span></div>
        <div class="circle">${svg('chev')}</div></button>`;
  }

  // ───────── новости ─────────
  const getSeen = () => { try { return Number(localStorage.getItem('cs_news_seen')) || 0; } catch (_) { return 0; } };
  const setSeen = (n) => { try { localStorage.setItem('cs_news_seen', String(n)); } catch (_) { /* нет хранилища */ } };
  const newsDate = (ts) => new Date(ts).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
  const imgUrl = (id) => `/api/img/${id}`;

  const newsShort = (ts) => new Date(ts).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
  function viewNews() {
    return `<h1>Новости</h1>${S.news.length ? '<div class="news-grid">' + S.news.map((n) => {
      const ex = n.text.replace(/^#+\s*/gm, '').replace(/^[-•]\s+/gm, '').replace(/\s+/g, ' ').slice(0, 90);
      return `<button class="news" style="--i:${S.news.indexOf(n)}" data-action="news-open" data-id="${n.id}">
        <div class="n-cover${n.images[0] ? '' : ' none'}">${n.images[0] ? `<img src="${imgUrl(n.images[0])}" alt="" loading="lazy">${n.images.length > 1 ? `<span>${n.images.length}</span>` : ''}` : '📰'}</div>
        <div class="n-body"><div class="n-meta">${n.pinned ? '📌 ' : ''}${newsShort(n.createdAt)}</div><b>${esc(n.title)}</b>${ex ? `<p>${esc(ex)}</p>` : ''}</div></button>`;
    }).join('') + '</div>' : '<div class="empty">Новостей пока нет</div>'}`;
  }

  // «## Заголовок» — подзаголовок, «- пункт» — список, остальное — абзацы
  function newsBody(t) {
    const out = []; let para = [], list = [];
    const fp = () => { if (para.length) out.push(`<p class="n-p">${esc(para.join('\n'))}</p>`); para = []; };
    const fl = () => { if (list.length) out.push(`<ul class="feat">${list.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`); list = []; };
    for (const line of t.split('\n')) {
      const l = line.trim();
      if (!l) { fp(); fl(); continue; }
      const h = /^#{1,3}\s+(.+)$/.exec(l);
      if (h) { fp(); fl(); out.push(`<h3 class="n-h">${esc(h[1])}</h3>`); continue; }
      const b = /^[-•]\s+(.+)$/.exec(l);
      if (b) { fp(); list.push(b[1]); continue; }
      fl(); para.push(l);
    }
    fp(); fl();
    return out.join('');
  }

  let newsLayer = null;
  function closeNews(instant) {
    const L = newsLayer; if (!L) return;
    newsLayer = null;
    document.removeEventListener('keydown', L.onKey);
    const { wrap, card, origin } = L;
    const done = () => { wrap.remove(); document.body.classList.remove('lock'); if (origin) origin.classList.remove('nz-from'); };
    if (instant || reduceMotion()) { done(); return; }
    wrap.classList.add('closing');
    const r = origin && origin.isConnected ? origin.getBoundingClientRect() : null;
    if (r) { card.style.cssText += `;top:${r.top}px;left:${r.left}px;right:${innerWidth - r.right}px;bottom:${innerHeight - r.bottom}px;border-radius:22px`; }
    else card.style.cssText += ';opacity:0;transform:scale(.94)';
    setTimeout(done, 520);
  }
  function openNews(id, origin) {
    const n = S.news.find((x) => x.id === id);
    if (!n) return;
    buzz();
    closeNews(true);
    const still = reduceMotion();
    let k = 0; const st = () => `style="--k:${k++}"`;
    const wrap = document.createElement('div');
    wrap.className = 'nz-wrap' + (still ? ' still' : '');
    wrap.innerHTML = `
      <div class="nz-back"></div>
      <article class="nz" role="dialog" aria-modal="true">
        <i class="nz-glow"></i><i class="nz-edge"></i>
        <div class="nz-scroll">
          <div class="nz-top"><span class="nz-date">${n.pinned ? '📌 ' : ''}${newsDate(n.createdAt)}</span><button type="button" class="nz-x" aria-label="Закрыть">${svg('x') || '✕'}</button></div>
          ${n.images.length ? `<div class="nz-gal">${n.images.map((i) => `<img class="nz-r" ${st()} src="${imgUrl(i)}" alt="">`).join('')}</div>` : ''}
          <h2 class="nz-title nz-r" ${st()}>${esc(n.title)}</h2>
          <div class="nz-text">${newsBody(n.text).replace(/<(p|h3|ul) /g, () => `<$1 data-r style="--k:${k++}" `)}</div>
          <button type="button" class="btn ghost nz-close nz-r" ${st()}>Закрыть</button>
        </div>
      </article>`;
    document.body.appendChild(wrap);
    document.body.classList.add('lock');
    const card = wrap.querySelector('.nz');
    const onKey = (e) => { if (e.key === 'Escape') closeNews(); };
    document.addEventListener('keydown', onKey);
    newsLayer = { wrap, card, origin, onKey };
    wrap.querySelector('.nz-back').addEventListener('click', () => closeNews());
    wrap.querySelector('.nz-x').addEventListener('click', () => { buzz(); closeNews(); });
    wrap.querySelector('.nz-close').addEventListener('click', () => { buzz(); closeNews(); });
    const top = 'max(env(safe-area-inset-top), 10px) + 10px';
    const fin = `top:calc(${top});left:12px;right:12px;bottom:calc(max(env(safe-area-inset-bottom), 10px) + 10px);border-radius:30px`;
    const r = !still && origin && origin.getBoundingClientRect();
    if (!r) { card.style.cssText = fin; wrap.classList.add('open'); return; }
    // карточка «вырастает» из места, где на неё нажали
    origin.classList.add('nz-from');
    card.style.cssText = `top:${r.top}px;left:${r.left}px;right:${innerWidth - r.right}px;bottom:${innerHeight - r.bottom}px;border-radius:22px`;
    void card.offsetWidth;
    requestAnimationFrame(() => { wrap.classList.add('open'); card.style.cssText = fin; });
  }

  function viewCategory() {
    const c = S.cats.find((x) => x.id === S.catId);
    const list = S.services.filter((s) => s.categoryId === S.catId);
    return `${topBar(c ? `${c.emoji} ${c.name}` : 'Категория')}
      ${list.length ? `<div class="grid" style="margin-top:14px">${list.map(tile).join('')}</div>` : '<div class="empty">В этой категории пока пусто</div>'}`;
  }

  function orderCard(o, adminView) {
    const sBtn = (st, cls, label) => `<button class="cbtn sm ${cls} ${o.status === st ? 'done' : ''}" data-action="ord-status" data-id="${o.id}" data-status="${st}">${label}</button>`;
    const hint = { new: 'Заявка принята — менеджер скоро ответит в чате', progress: 'Заказ в работе — детали обсуждаем в чате', done: 'Готово. Спасибо за заказ!', cancelled: 'Заказ отменён' }[o.status];
    const tgBtn = o.username ? `<button class="btn sm ghost grow" data-action="tg-open" data-username="${esc(o.username)}">✈️ Telegram</button>` : '';
    return `<div class="card ${adminView && o.status === 'new' ? 'fresh' : ''}">
      <div class="card-top"><span class="id">#${o.id} · ${fmtDate(o.createdAt)}</span><span class="chip ${o.status}">${STATUS[o.status]}</span></div>
      <div class="o-title"><div class="ico">${esc(o.emoji)}</div><div><b>${esc(o.title)}</b><span>${priceText(o)}</span></div></div>
      ${adminView ? `<div class="who">${esc(o.userName)}${o.username ? ' · @' + esc(o.username) : ''}</div>` : ''}
      ${o.note ? `<div class="note">${esc(o.note)}</div>` : ''}
      ${adminView && o.adminNote ? `<div class="admin-note">📝 ${esc(o.adminNote)}</div>` : ''}
      ${adminView ? `
        <div class="actions wrap">${sBtn('progress', 'c-blue', '🔵 В работу')}${sBtn('done', 'c-green', '✅ Готово')}${sBtn('cancelled', 'c-red', '✖ Отмена')}</div>
        <div class="actions wrap">
          <button class="btn sm grow" data-action="admin-write" data-uid="${o.userId}">💬 Чат</button>
          ${tgBtn}
          <button class="btn sm ghost grow" data-action="ord-note" data-id="${o.id}">📝 Заметка</button>
          <button class="circle" style="width:40px;height:40px" data-action="ord-del" data-id="${o.id}" aria-label="Удалить">${svg('trash')}</button>
        </div>` : `<div class="o-hint ${o.status}">${hint}</div>
        <div class="actions wrap"><button class="btn sm ghost grow" data-action="tab" data-id="support">💬 Чат по заказу</button></div>`}
    </div>`;
  }

  function viewOrders() {
    return `<h1>Заказы</h1>
      ${S.orders.length ? S.orders.map((o) => orderCard(o, false)).join('') : `
      <div class="empty">Заказов пока нет<br>Самое время заглянуть в магазин<div class="stack"><button class="btn" data-action="tab" data-id="home">В магазин</button></div></div>`}`;
  }

  function viewSupport() {
    const quick = CLIENT_QUICK.map((q, i) => `<button type="button" class="qbtn" data-action="quick" data-i="${i}">${esc(q.l)}</button>`).join('');
    return `<h1 class="sup-h">Поддержка</h1><div id="msgs" class="chat big scroll"></div>${composer(quick, 'big')}`;
  }

  function viewProfile() {
    const me = S.me;
    const days = Math.floor((Date.now() - me.createdAt) / 864e5);
    return `<div class="me">${avatar(me, 'ava')}<h1>${esc(me.name)}</h1>${me.username ? `<div class="un">@${esc(me.username)}</div>` : ''}</div>
      <button class="stat bal" data-action="redeem-open" aria-label="Баланс">
        <i class="bal-glow"></i><i class="bal-shine"></i>
        <div class="bal-top"><span class="bal-coin">💰</span><label>БАЛАНС</label></div>
        <b id="balNum" data-usd="${me.balance || 0}">${money(me.balance || 0)}</b>
        <span class="bal-sub">🎟 Пополнить промокодом</span>
      </button>
      <button class="row topup-row" data-action="topup-open"><div class="row-ico">⭐</div><div class="row-txt"><b>Пополнить звёздами</b><span>Telegram Stars → на баланс</span></div><div class="circle">${svg('chev')}</div></button>
      <div class="stats">
        <div class="stat"><em>🧾</em><label>ЗАКАЗОВ</label><b>${S.stats.orders}</b><span>${S.stats.orders ? 'всего оформлено' : 'пока ни одного'}</span></div>
        <div class="stat"><em>🔥</em><label>НА СУММУ</label><b>${esc(fmtMoney(S.stats.spent))}</b><span>без отменённых</span></div>
        <div class="stat"><em>✨</em><label>С НАМИ</label><b>${days < 1 ? 'Сегодня' : `${days} ${plural(days, ['день', 'дня', 'дней'])}`}</b><span>с ${fmtDate(me.createdAt)}</span></div>
        <button class="stat" data-action="copy-id"><em>⧉</em><label>ID</label><b class="sm">${me.id}</b><span>нужен для поддержки</span></button>
      </div>
      <button class="row" data-action="tab" data-id="orders"><div class="row-ico">🧾</div><div class="row-txt"><b>Мои заказы</b><span>${S.stats.orders ? 'История и статусы' : 'Самое время заглянуть в магазин'}</span></div><div class="circle">${svg('chev')}</div></button>
      <button class="row" data-action="tab" data-id="support"><div class="row-ico">💬</div><div class="row-txt"><b>Поддержка</b><span>Написать нам</span></div><div class="circle">${svg('chev')}</div></button>
      <button class="row" data-action="settings"><div class="row-ico">⚙️</div><div class="row-txt"><b>Настройки</b><span>Тема, снег, анимации</span></div><div class="circle">${svg('chev')}</div></button>`;
  }

  const THEMES = [['dark', '🌙', 'Тёмная'], ['light', '☀️', 'Светлая'], ['auto', '📱', 'Авто']];
  const pickHtml = (action, items, cur) => {
    const i = Math.max(0, items.findIndex(([id]) => id === cur));
    return `<div class="pick" style="--n:${items.length};--i:${i}"><i class="pick-ind"></i>${items.map(([id, e, l]) => `<button type="button" class="${id === cur ? 'on' : ''}" data-action="${action}" data-id="${id}"><span>${e}</span>${l}</button>`).join('')}</div>`;
  };
  const switchRow = (action, emoji, title, sub, on, subId) => `<button class="row set-row" data-action="${action}"><div class="row-ico wig">${emoji}</div><div class="row-txt"><b>${title}</b><span id="${subId}">${sub}</span></div><div class="switch ${on ? 'on' : ''}"><i></i></div></button>`;
  const snowSubText = () => (promoPhase() === 'before' ? `Пойдёт с ${ruDay(promo().start)}` : snowPref() ? 'Включён' : 'Выключен');
  const animSubText = () => (animOn() ? 'Включены' : 'Выключены');

  function openSettings() {
    const snowAvail = promoPhase() !== 'off' && promo().snow;
    openSheet(`
      <h2 class="set-title">Настройки</h2>
      <label class="f">Тема</label>
      ${pickHtml('theme', THEMES, themePref())}
      <label class="f">Валюта цен</label>
      ${pickHtml('cur', CURRENCIES, curPref())}
      <div class="ok-note cur-note" id="curNote">${curNote()}</div>
      <button class="row set-row" data-action="redeem-open"><div class="row-ico wig">🎟</div><div class="row-txt"><b>Промокод</b><span>Баланс: ${money((S.me && S.me.balance) || 0)}</span></div><div class="circle">${svg('chev')}</div></button>
      ${snowAvail ? switchRow('snow-toggle', '❄️', 'Снег на экране', snowSubText(), snowPref(), 'snowSub') : ''}
      ${switchRow('anim-toggle', '✨', 'Анимации', animSubText(), animOn(), 'animSub')}
      <button class="row set-row" data-action="about"><div class="row-ico wig">💠</div><div class="row-txt"><b>О приложении</b><span>Версия ${APP_VERSION}</span></div><div class="circle">${svg('chev')}</div></button>
      <div class="stack"><button class="btn ghost" data-action="close">Готово</button></div>`, false, 'fx');
  }
  function curNote() {
    const c = curPref(), r = rates();
    return c === 'rub' ? `Курс: 1 $ = ${grp(r.rub)} ₽` : c === 'stars' ? `Курс: 1 $ = ${grp(r.stars)} ⭐` : 'Цены показываются в долларах';
  }
  // выбор в сегменте обновляется на месте, чтобы плашка плавно переезжала
  function pickUpdate(el) {
    const pick = el.closest('.pick'), btns = [...pick.querySelectorAll('button')];
    pick.style.setProperty('--i', btns.indexOf(el));
    btns.forEach((b) => b.classList.toggle('on', b === el));
  }
  function switchUpdate(el, on, subId, sub) {
    el.querySelector('.switch').classList.toggle('on', on);
    const s = document.getElementById(subId); if (s) s.textContent = sub;
  }

  // ───────── активация промокода ─────────
  function openRedeem() {
    buzz();
    openSheet(`
      <div class="redeem">
        <div class="rd-ticket"><i class="rd-ring"></i><span>🎟</span></div>
        <h2>Активировать промокод</h2>
        <p class="rd-sub">Введите код — сумма сразу появится на балансе. Баланс сейчас: <b id="rdBal">${money((S.me && S.me.balance) || 0)}</b></p>
        <div class="rd-field"><input id="rdIn" placeholder="КОД" maxlength="24" autocapitalize="characters" autocomplete="off" spellcheck="false"></div>
        <div class="stack">
          <button class="btn buy" id="rdGo" data-action="redeem-go">Активировать</button>
          <button class="btn ghost" data-action="close">Закрыть</button>
        </div>
      </div>`, false, 'fx');
    setTimeout(() => { const i = $('#rdIn'); if (i && !('ontouchstart' in window)) i.focus(); }, 500);
  }

  // ───────── пополнение баланса звёздами ─────────
  const TOPUP_CHIPS = [50, 100, 250, 500, 1000, 2500];
  const TOPUP_MAX = 10000;
  const starIco = () => (window.ICONS ? window.ICONS.html('⭐') : '⭐');
  function topupPreview() {
    const inp = $('#tuIn'), out = $('#tuOut'), btn = $('#tuGo'); if (!inp || !out) return;
    const n = Math.floor(Number(inp.value) || 0), r = rates(), ok = n >= 1 && n <= TOPUP_MAX;
    const usd = Math.round((n / r.stars) * 100) / 100;
    out.innerHTML = ok ? `<span class="tu-get">Зачислим</span> <b>$${usd}</b> <span class="tu-rub">≈ ${grp(Math.round(usd * r.rub))} ₽</span>` : n > TOPUP_MAX ? `Не больше ${grp(TOPUP_MAX)} ${starIco()} за раз` : 'Введите количество звёзд';
    out.classList.toggle('ok', ok);
    btn.disabled = !ok; btn.innerHTML = ok ? `${starIco()}<span>Оплатить ${grp(n)}</span>` : 'Оплатить';
    document.querySelectorAll('.tu-chip').forEach((c) => c.classList.toggle('on', Number(c.dataset.n) === n));
    const fi = document.querySelector('.tu-field-ico');
    if (fi && fi.dataset.last !== String(n)) { fi.dataset.last = String(n); fi.classList.remove('pop'); void fi.offsetWidth; fi.classList.add('pop'); }
  }
  function openTopup() {
    buzz();
    const r0 = rates();
    const orbit = reduceMotion() ? '' : '<i class="tu-orbit o1"><b>⭐</b></i><i class="tu-orbit o2"><b>⭐</b></i><i class="tu-orbit o3"><b>⭐</b></i>';
    openSheet(`
      <div class="redeem topup">
        <div class="tu-bg"><i></i><i></i></div>
        <div class="tu-hero">
          <i class="tu-ring"></i><i class="tu-ring r2"></i>${orbit}
          <div class="tu-orb"><span>⭐</span></div>
        </div>
        <h2 class="tu-h">Пополнить звёздами</h2>
        <p class="rd-sub tu-rise" style="--k:1">Telegram Stars сразу превращаются в баланс магазина. Сейчас: <b>${money((S.me && S.me.balance) || 0)}</b></p>
        <div class="rd-field tu-field tu-rise" style="--k:2"><input id="tuIn" type="number" inputmode="numeric" min="1" max="${TOPUP_MAX}" placeholder="Сколько звёзд" autocomplete="off"><span class="tu-field-ico">⭐</span></div>
        <div class="tu-chips">${TOPUP_CHIPS.map((n, i) => `<button type="button" class="tu-chip" style="--k:${i + 3}" data-action="topup-chip" data-n="${n}"><span class="tu-cn">${starIco()}${grp(n)}</span><em>$${Math.round((n / r0.stars) * 100) / 100}</em></button>`).join('')}</div>
        <div class="tu-out" id="tuOut"></div>
        <div class="stack tu-rise" style="--k:9">
          <button class="btn buy tu-pay" id="tuGo" data-action="topup-go" disabled>Оплатить</button>
          <button class="btn ghost" data-action="close">Закрыть</button>
        </div>
        <div class="ok-note tu-rise" style="text-align:center;--k:10">Курс: 1 $ = ${grp(r0.stars)} ⭐ · оплата проходит внутри Telegram</div>
      </div>`, false, 'fx topup-sheet');
    topupPreview();
    setTimeout(() => { const i = $('#tuIn'); if (i && !('ontouchstart' in window)) i.focus(); }, 600);
  }
  // ждём, пока Telegram подтвердит платёж боту, и показываем зачисление
  async function topupFinish(id) {
    const prev = (S.me && S.me.balance) || 0;
    for (let i = 0; i < 20; i++) {
      const r = await api('GET', `/topup/status?id=${id}`);
      if (r.status === 'paid') {
        S.me.balance = r.balance;
        openStarsWin(r.stars, r.usd, prev, r.balance);
        if (S.view === 'profile') render();
        return;
      }
      await new Promise((ok) => setTimeout(ok, 1000));
    }
    toast('Платёж ещё обрабатывается — баланс обновится в течение минуты');
  }

  // ───────── звук успешной оплаты (в духе Apple Pay) ─────────
  let _ac = null;
  function unlockAudio() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      if (!_ac) _ac = new AC();
      if (_ac.state === 'suspended') _ac.resume();
    } catch (_) { /* без звука */ }
  }
  function payChime() {
    try {
      unlockAudio(); if (!_ac) return;
      const ac = _ac, t0 = ac.currentTime + 0.02;
      const master = ac.createGain(); master.gain.value = 0.55; master.connect(ac.destination);
      // лёгкое «пространство»: короткое эхо
      const dl = ac.createDelay(); dl.delayTime.value = 0.13;
      const fb = ac.createGain(); fb.gain.value = 0.28; const wet = ac.createGain(); wet.gain.value = 0.35;
      dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(master);
      const note = (f, at, dur, vol) => {
        [[1, 1], [2, 0.22], [3, 0.08]].forEach(([m, v]) => {
          const o = ac.createOscillator(), g = ac.createGain();
          o.type = 'sine'; o.frequency.value = f * m;
          g.gain.setValueAtTime(0.0001, t0 + at);
          g.gain.exponentialRampToValueAtTime(vol * v, t0 + at + 0.012);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + dur);
          o.connect(g); g.connect(master); g.connect(dl);
          o.start(t0 + at); o.stop(t0 + at + dur + 0.05);
        });
      };
      note(1318.5, 0, 0.55, 0.3);     // E6
      note(1760, 0.11, 0.9, 0.32);    // A6 — яркий «дзинь»
      note(2637, 0.11, 0.5, 0.08);    // лёгкий блеск
    } catch (_) { /* без звука */ }
  }

  // ───────── зачисление звёзд: золотая звезда, звёздный дождь, счётчик ─────────
  function openStarsWin(stars, usd, prev, now) {
    const still = reduceMotion();
    const rain = still ? '' : Array.from({ length: 26 }, (_, i) => {
      const x = (Math.random() * 300 - 150).toFixed(0), up = (50 + Math.random() * 110).toFixed(0), fall = (150 + Math.random() * 130).toFixed(0);
      const sz = (10 + Math.random() * 16).toFixed(0), rot = (Math.random() * 540 - 270).toFixed(0), d = (Math.random() * 0.5).toFixed(2);
      return `<i class="st-bit" style="--x:${x}px;--u:${up}px;--f:${fall}px;--s:${sz}px;--r:${rot}deg;--d:${d}s">⭐</i>`;
    }).join('');
    const sp = still ? '' : Array.from({ length: 10 }, (_, i) => `<i class="st-spark" style="--a:${i * 36}deg;--d:${(i % 5) * 0.07}s"></i>`).join('');
    openSheet(`
      <div class="rd-win st-win">
        <div class="rd-stage">
          <i class="st-glow"></i><i class="rd-burst b1"></i><i class="rd-burst b2"></i>${sp}${rain}
          <div class="st-big"><span>⭐</span></div>
        </div>
        <div class="rd-label">Пополнение Stars зачислено</div>
        <div class="rd-amount st-amount" id="stAmt">+0 ⭐</div>
        <div class="st-usd">≈ <b>${money(usd)}</b> на баланс</div>
        <div class="rd-total">Новый баланс: <b id="rdTot">${money(prev)}</b></div>
        <div class="stack"><button class="btn buy" data-action="close">Отлично!</button></div>
      </div>`, false, 'rd-sheet');
    buzzOk(); payChime();
    const amt = $('#stAmt'), tot = $('#rdTot');
    if (still) { amt.innerHTML = `+${grp(stars)} ⭐`; tot.textContent = money(now); return; }
    const t0 = performance.now() + 500;
    const tick = (t) => {
      const k = Math.max(0, Math.min(1, (t - t0) / 1400)), e = 1 - Math.pow(1 - k, 4);
      if (!amt.isConnected) return;
      amt.innerHTML = `+${grp(Math.round(stars * e))} ⭐`;
      if (k < 1) requestAnimationFrame(tick); else { amt.classList.add('done'); countUp(tot, prev, now, 900); buzz('medium'); }
    };
    requestAnimationFrame(tick);
  }

  const CONFETTI = ['#ffd24a', '#5df59a', '#4d96ff', '#ff6b9c', '#b58cff', '#ffffff', '#7fd0ff'];
  function openRedeemWin(added, prev, now, code, label) {
    const still = reduceMotion();
    const bits = still ? '' : Array.from({ length: 46 }, (_, i) => {
      const a = (Math.PI * 2 * i) / 46 + Math.random() * 0.4, d = 110 + Math.random() * 190;
      const x = Math.cos(a) * d, y = Math.sin(a) * d - 60 + Math.random() * 40;
      return `<i class="cf" style="--x:${x.toFixed(0)}px;--y:${y.toFixed(0)}px;--g:${(220 + Math.random() * 160).toFixed(0)}px;--r:${(Math.random() * 900 - 450).toFixed(0)}deg;--d:${(Math.random() * 0.25).toFixed(2)}s;--c:${CONFETTI[i % CONFETTI.length]};--w:${6 + Math.round(Math.random() * 6)}px"></i>`;
    }).join('');
    const sp = still ? '' : Array.from({ length: 8 }, (_, i) => `<i class="spark" style="--a:${i * 45}deg;--d:${(i % 4) * 0.08}s"></i>`).join('');
    openSheet(`
      <div class="rd-win">
        <div class="rd-stage">
          <i class="rd-rays"></i><i class="rd-burst b1"></i><i class="rd-burst b2"></i>${sp}${bits}
          <div class="rd-coin"><span>💰</span></div>
        </div>
        <div class="rd-label">${label || `Промокод <b>${esc(code)}</b> активирован`}</div>
        <div class="rd-amount" id="rdAmt">+0</div>
        <div class="rd-total">Новый баланс: <b id="rdTot">${money(prev)}</b></div>
        <div class="stack"><button class="btn buy" data-action="close">Отлично!</button></div>
      </div>`, false, 'rd-sheet');
    buzzOk(); payChime();
    const amt = $('#rdAmt'), tot = $('#rdTot');
    const a = moneyParts(added);
    if (still) { amt.textContent = '+' + fmtParts(a, a.v); tot.textContent = money(now); return; }
    const t0 = performance.now() + 450, from = moneyParts(0);
    const tick = (t) => {
      const k = Math.max(0, Math.min(1, (t - t0) / 1500)), e = 1 - Math.pow(1 - k, 4);
      if (!amt.isConnected) return;
      amt.textContent = '+' + fmtParts(a, from.v + (a.v - from.v) * e);
      if (k < 1) requestAnimationFrame(tick); else { amt.classList.add('done'); countUp(tot, prev, now, 900); buzz('medium'); }
    };
    requestAnimationFrame(tick);
  }

  const ABOUT_TEXT = 'ColdShop — магазин цифровых услуг прямо в Telegram. Здесь можно заказать Telegram-ботов, сайты, портфолио, Mini App и защиту проектов — от идеи до готового результата. Выбираете услугу, оставляете заявку в пару касаний и общаетесь с исполнителем, не выходя из мессенджера.';
  const ABOUT_SERVICES = [
    ['🤖', 'Telegram-боты', 'Боты под вашу задачу: магазины, поддержка, автоматизация.'],
    ['🌐', 'Сайты', 'Аккуратные современные сайты, удобные и на телефоне, и на компьютере.'],
    ['📱', 'Mini App', 'Приложения внутри Telegram — такие же, как этот магазин.'],
    ['🎨', 'Портфолио', 'Красивая витрина ваших работ, которая вызывает доверие.'],
    ['🛡', 'Защита проектов', 'Безопасность ботов и сайтов, чтобы всё работало стабильно.'],
  ];
  const ABOUT_STEPS = [['1', 'Выберите', 'Откройте каталог и найдите нужную услугу'], ['2', 'Закажите', 'Нажмите «Купить» и опишите задачу'], ['3', 'Получите', 'Следите за статусом заказа и общайтесь в чате']];
  const ABOUT_WHY = [
    ['💬', 'Всё в Telegram', 'Заказ, чат и уведомления — без лишних приложений.'],
    ['💱', 'Удобная оплата', 'Доллары, рубли или Telegram Stars — как вам удобнее.'],
    ['⚡', 'Быстрый старт', 'Одно нажатие — и диалог с владельцем уже открыт.'],
  ];
  function openAbout() {
    buzz();
    const still = reduceMotion();
    const words = ABOUT_TEXT.split(' ').map((w, i) => `<span style="--w:${i}">${esc(w)}</span>`).join(' ');
    let n = 0; const rv = () => `class="rv" style="--i:${n++}"`;
    const rvc = (c) => `class="${c} rv" style="--i:${n++}"`;
    openSheet(`
      <div class="about about2${still ? ' still' : ''}">
        <div class="ab-aurora"><i></i><i></i><i></i></div>
        <div class="ab-logo" id="abLogo"><i class="ab-halo"></i><i class="ring r1"></i><i class="ring r2"></i><i class="ring r3"></i><i class="fl f1">❄</i><i class="fl f2">❅</i><i class="fl f3">❆</i><i class="fl f4">❄</i><div class="ab-core">❄️</div></div>
        <h2 class="ab-title">ColdShop</h2>
        <div class="ab-tag">Магазин услуг в Telegram</div>
        <p class="ab-desc" style="margin-top:16px">${words}</p>
        <h3 ${rvc('ab2-h')}>Чем мы занимаемся</h3>
        <div class="ab2-list">${ABOUT_SERVICES.map(([e, t, d]) => `<div ${rvc('ab2-card')}><span class="ab2-ico">${e}</span><div><b>${esc(t)}</b><em>${esc(d)}</em></div></div>`).join('')}</div>
        <h3 ${rvc('ab2-h')}>Как это работает</h3>
        <ol class="ab2-steps">${ABOUT_STEPS.map(([k, t, d]) => `<li ${rv()}><span class="ab-n">${k}</span><div><b>${esc(t)}</b><em>${esc(d)}</em></div></li>`).join('')}</ol>
        <h3 ${rvc('ab2-h')}>Почему ColdShop</h3>
        <div class="ab2-list">${ABOUT_WHY.map(([e, t, d]) => `<div ${rvc('ab2-card')}><span class="ab2-ico">${e}</span><div><b>${esc(t)}</b><em>${esc(d)}</em></div></div>`).join('')}</div>
        <div ${rvc('ab-foot')} style="--i:${n}">Сделано с ❄️ для Telegram</div>
      </div>
      <div class="stack"><button class="btn ghost" data-action="settings">Назад</button></div>`, false, 'fx about-sheet');
    const sheet = document.querySelector('.about-sheet'), root = sheet && sheet.querySelector('.about');
    if (!root) return;
    // плавное появление блоков по мере прокрутки
    const items = [...root.querySelectorAll('.rv')];
    if (still || !('IntersectionObserver' in window)) items.forEach((el) => el.classList.add('in'));
    else {
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { root: sheet, threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
      // блоки, видимые сразу, выезжают каскадом; остальные — при прокрутке
      items.forEach((el, i) => { el.style.setProperty('--d', (Math.min(i, 5) * 0.09 + 0.55).toFixed(2) + 's'); io.observe(el); });
      sheet.addEventListener('scroll', () => items.forEach((el) => el.style.setProperty('--d', '0s')), { passive: true, once: true });
    }
    // подсветка карточек под пальцем
    root.querySelectorAll('.ab2-card').forEach((c) => {
      c.addEventListener('pointermove', (e) => { const r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px'); });
    });
    // параллакс ауры при прокрутке и наклон логотипа
    const aur = root.querySelector('.ab-aurora');
    if (!still && aur) sheet.addEventListener('scroll', () => { aur.style.transform = `translate3d(0, ${(-sheet.scrollTop * 0.25).toFixed(1)}px, 0)`; }, { passive: true });
    const logo = $('#abLogo');
    if (logo && !still) {
      logo.addEventListener('pointermove', (e) => {
        const r = logo.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        logo.style.setProperty('--rx', (-y * 22).toFixed(1) + 'deg'); logo.style.setProperty('--ry', (x * 22).toFixed(1) + 'deg');
      });
      logo.addEventListener('pointerleave', () => { logo.style.setProperty('--rx', '0deg'); logo.style.setProperty('--ry', '0deg'); });
      logo.addEventListener('click', () => { buzz('medium'); logo.classList.remove('spin'); void logo.offsetWidth; logo.classList.add('spin'); });
    }
  }

  function countUpInt(el, n, ms) {
    const t0 = performance.now();
    const tick = (t) => { const k = Math.min(1, (t - t0) / ms); el.textContent = Math.round(n * (1 - Math.pow(1 - k, 3))); if (k < 1 && el.isConnected) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }

  // ───────── админ-панель ─────────
  const ADMIN_TABS = [['overview', 'Обзор'], ['orders', 'Заявки'], ['chats', 'Чаты'], ['users', 'Клиенты'], ['services', 'Услуги'], ['promos', 'Промокоды'], ['news', 'Новости'], ['anns', 'Объявления'], ['more', 'Ещё']];

  function adminTabs() {
    const c = S.counters;
    return `<div class="seg scroll">${ADMIN_TABS.map(([id, label]) => {
      const dot = (id === 'orders' && c.adminNew > 0) || (id === 'chats' && c.adminUnread > 0);
      return `<button class="${S.admin.tab === id ? 'on' : ''}" data-action="admin-tab" data-id="${id}">${label}${dot ? '<i class="dot"></i>' : ''}</button>`;
    }).join('')}</div>`;
  }

  function adminOverview() {
    const o = S.admin.ov;
    if (!o) return '<div class="empty">Загрузка…</div>';
    const st = (emoji, label, val, sub, go) => `<button class="stat tap" data-action="ov-go" data-id="${go}"><em>${emoji}</em><label>${label}</label><b>${val}</b><span>${sub}</span></button>`;
    const max = Math.max(1, ...o.days.map((d) => d.n));
    return `
      <div class="stats">
        ${st('🟠', 'НОВЫЕ', o.orders.new, 'ждут ответа', 'orders:new')}
        ${st('🔵', 'В РАБОТЕ', o.orders.progress, `в процессе · ${fmtMoney(o.pipeline)}`, 'orders:progress')}
        ${st('🟢', 'ВЫПОЛНЕНО', o.orders.done, `всего заявок: ${o.orders.total}`, 'orders:done')}
        ${st('💰', 'ВЫРУЧКА', fmtMoney(o.revenue), 'по выполненным', 'orders:done')}
        ${st('👥', 'КЛИЕНТЫ', o.users, `+${o.newUsers7d} за неделю`, 'users')}
        ${st('💬', 'ЧАТЫ', o.unreadChats, o.unreadChats ? 'с новыми сообщениями' : 'всё прочитано', 'chats')}
      </div>
      <div class="card"><div class="card-top"><b>Заявки за 7 дней</b></div>
        <div class="bars" style="margin-top:14px">${o.days.map((d) => `<div class="col"><em>${d.n || ''}</em><div class="bar ${d.n ? '' : 'zero'}" style="height:${d.n ? 8 + Math.round((d.n / max) * 80) : 4}%"></div><span>${esc(new Date(d.ts).toLocaleDateString('ru-RU', { weekday: 'short' }))}</span></div>`).join('')}</div>
      </div>
      <div class="card"><div class="card-top"><b>Что заказывают чаще</b></div>
        ${o.top.length ? o.top.map((t) => `<div class="top-row"><span style="font-size:22px">${esc(t.emoji)}</span>${esc(t.title)}<b>${t.n}</b></div>`).join('') : '<div class="hint" style="padding:12px 0 0">Пока нет данных</div>'}
      </div>`;
  }

  function adminOrders() {
    const A = S.admin;
    const f = A.ordersFilter;
    const cnt = (s) => A.orders.filter((o) => s === 'all' || o.status === s).length;
    const chips = [['all', 'Все'], ['new', 'Новые'], ['progress', 'В работе'], ['done', 'Выполнены'], ['cancelled', 'Отменены']]
      .map(([id, l]) => `<button class="fchip ${f === id ? 'on' : ''}" data-action="orders-filter" data-id="${id}">${l}<b>${cnt(id)}</b></button>`).join('');
    const list = A.orders.filter((o) => f === 'all' || o.status === f);
    return `<div class="filters">${chips}</div>${list.length ? list.map((o) => orderCard(o, true)).join('') : '<div class="empty">Здесь пока пусто</div>'}`;
  }

  function adminChats() {
    const A = S.admin;
    return A.chats.length ? A.chats.map((c) => `
      <button class="chat-row" data-action="admin-chat" data-uid="${c.user.id}">
        ${avatar(c.user, 'av')}
        <div class="tx"><b>${esc(c.user.name)}${c.banned ? ' 🚫' : ''}</b><p>${c.last.auto ? '🤖 ' : c.last.from === 'admin' ? 'Вы: ' : ''}${esc(c.last.text)}</p></div>
        ${c.unread ? '<i class="unread"></i>' : `<time>${fmtTime(c.updatedAt)}</time>`}
      </button>`).join('') : '<div class="empty">Обращений пока нет</div>';
  }

  function usersList() {
    const q = S.admin.usersQ.trim().toLowerCase().replace(/^@/, '');
    const list = S.admin.users.filter((u) => !q || u.name.toLowerCase().includes(q) || u.username.toLowerCase().includes(q) || String(u.id).includes(q));
    return list.length ? list.map((u) => `
      <button class="chat-row" data-action="admin-write" data-uid="${u.id}">
        ${avatar(u, 'av')}
        <div class="tx"><b>${esc(u.name)}${u.banned ? ' 🚫' : ''}</b><p>${u.username ? '@' + esc(u.username) + ' · ' : ''}${u.orders} ${plural(u.orders, ['заказ', 'заказа', 'заказов'])}${u.spent ? ' · ' + esc(fmtMoney(u.spent)) : ''}</p></div>
        ${u.unread ? '<i class="unread"></i>' : `<time>${fmtDate(u.lastSeen)}</time>`}
      </button>`).join('') : '<div class="empty">Никого не нашли</div>';
  }

  function adminUsers() {
    return `<input class="search" data-input="users-q" placeholder="Поиск по имени, @username или ID" value="${esc(S.admin.usersQ)}"><div id="ulist">${usersList()}</div>`;
  }

  function adminServices() {
    const A = S.admin;
    return `
      <div class="actions"><button class="btn grow" data-action="svc-new">${svg('plus')} Услуга</button><button class="btn ghost grow" data-action="cat-new">${svg('plus')} Вид услуги</button></div>
      <h3>Услуги</h3>
      ${A.services.map((s) => {
        const c = S.cats.find((x) => x.id === s.categoryId);
        return `<div class="svc-row ${s.active ? '' : 'off'}">
          <div class="ico">${esc(s.emoji)}</div>
          <div class="tx"><b>${esc(s.title)}</b><span>${esc(c ? c.name : '—')} · ${priceText(s)}${s.popular ? ' · ★' : ''}${s.active ? '' : ' · скрыта'}</span></div>
          <div class="btns">
            <button class="circle gift ${s.free ? 'on' : ''}" data-action="svc-free" data-id="${s.id}" aria-label="Сделать бесплатной">🎁</button>
            <button class="circle" data-action="svc-toggle" data-id="${s.id}" aria-label="Показать или скрыть">${svg(s.active ? 'eye' : 'eyeoff')}</button>
            <button class="circle" data-action="svc-edit" data-id="${s.id}" aria-label="Изменить">${svg('edit')}</button>
            <button class="circle" data-action="svc-del" data-id="${s.id}" aria-label="Удалить">${svg('trash')}</button>
          </div></div>`;
      }).join('')}
      <h3>Виды услуг</h3>
      <p class="sub" style="margin-top:-6px">Нажмите на вид, чтобы изменить название или эмодзи.</p>
      <div class="cats">${S.cats.map((c) => `<span class="cat-chip"><button class="cat-name" data-action="cat-edit" data-id="${c.id}">${esc(c.emoji)} ${esc(c.name)}</button><button class="x" data-action="cat-del" data-id="${c.id}" aria-label="Удалить вид услуги">${svg('x')}</button></span>`).join('')}</div>
      <div class="stack"><button class="btn ghost" data-action="cat-new">${svg('plus')} Добавить вид услуги</button></div>`;
  }

  const promoVal = (p) => `+$${p.value} на баланс`;
  function adminPromos() {
    const list = S.admin.promos;
    if (!list) return '<div class="empty">Загрузка…</div>';
    return `<button class="btn" data-action="promo-new">${svg('plus')} Промокод</button>
      <p class="sub" style="margin-top:12px">Клиент активирует код только в Профиле (карточка «Баланс») или в Настройках → Промокод — сумма сразу попадает на его баланс.</p>
      ${list.length ? list.map((p) => `<div class="svc-row ${p.active ? '' : 'off'}">
        <div class="ico">🎟</div>
        <div class="tx"><b class="code">${esc(p.code)}</b><span>${promoVal(p)} · ${p.used || 0}${p.maxUses ? '/' + p.maxUses : ''} исп.${p.expires ? ' · до ' + fmtDate(p.expires + 'T12:00:00') : ''}${p.legacy ? ' · старый скидочный (отключён)' : p.active ? '' : ' · выкл'}</span></div>
        <div class="btns">
          <button class="circle" data-action="promo-toggle" data-id="${p.id}" aria-label="Включить или выключить">${svg(p.active ? 'eye' : 'eyeoff')}</button>
          <button class="circle" data-action="promo-edit" data-id="${p.id}" aria-label="Изменить">${svg('edit')}</button>
          <button class="circle" data-action="promo-del" data-id="${p.id}" aria-label="Удалить">${svg('trash')}</button>
        </div></div>`).join('') : '<div class="empty">Промокодов пока нет</div>'}`;
  }
  function promoForm(p) {
    const v = p || { code: '', type: 'balance', value: 5, maxUses: 0, expires: '', active: true, oncePerUser: true };
    openSheet(`
      <h2 style="margin-bottom:6px">${p ? 'Изменить промокод' : 'Новый промокод'}</h2>
      <form data-form="promo" data-id="${p ? p.id : ''}">
        <label class="f">Код (латиница, цифры, _ и -)</label>
        <div class="code-row"><input name="code" value="${esc(v.code)}" maxlength="24" required autocapitalize="characters" autocomplete="off" placeholder="WINTER10"><button type="button" class="circle" data-action="promo-dice" aria-label="Случайный код">🎲</button></div>
        <div class="two eq">
          <div><label class="f">Сумма пополнения, $</label><input name="value" type="number" min="0.01" step="any" inputmode="decimal" value="${esc(v.value)}" required></div>
        </div>
        <div class="two eq">
          <div><label class="f">Лимит использований (0 — без лимита)</label><input name="maxUses" type="number" min="0" inputmode="numeric" value="${esc(v.maxUses || 0)}"></div>
          <div><label class="f">Действует до (необязательно)</label><input name="expires" type="date" value="${esc(v.expires || '')}"></div>
        </div>
        <label class="check"><input type="checkbox" name="oncePerUser" ${v.oncePerUser !== false ? 'checked' : ''}> Один раз на клиента</label>
        <label class="check"><input type="checkbox" name="active" ${v.active ? 'checked' : ''}> Включён</label>
        <div class="ok-note">Сумма начисляется на баланс клиента в долларах; в рублях и Stars он увидит её по вашему курсу.</div>
        <div class="stack"><button class="btn" type="submit">Сохранить</button><button class="btn ghost" type="button" data-action="close">Отмена</button></div>
      </form>`);
  }

  const ANN_PLACE_RU = { top: 'Шторка сверху', home: 'На главной', popup: 'Всплывающее окно' };
  function adminAnns() {
    const list = S.admin.anns;
    if (!list) return '<div class="empty">Загрузка…</div>';
    return `<button class="btn" data-action="ann-new">${svg('plus')} Объявление</button>
      <p class="sub" style="margin-top:12px">Шторка видна на всех экранах, карточка — на главной, всплывающее окно показывается один раз каждому клиенту.</p>
      ${list.length ? list.map((a) => `<div class="ann-row ${a.active ? '' : 'off'}">
        ${annHtml({ ...a, dismissible: false, link: '' }, 'mini')}
        <div class="ann-meta"><span>${ANN_PLACE_RU[a.placement]}${a.until ? ' · до ' + fmtDate(a.until + 'T12:00:00') : ''}${a.active ? '' : ' · выкл'}</span>
          <div class="btns">
            <button class="circle" data-action="ann-toggle" data-id="${a.id}" aria-label="Включить или выключить">${svg(a.active ? 'eye' : 'eyeoff')}</button>
            <button class="circle" data-action="ann-edit" data-id="${a.id}" aria-label="Изменить">${svg('edit')}</button>
            <button class="circle" data-action="ann-del" data-id="${a.id}" aria-label="Удалить">${svg('trash')}</button></div></div></div>`).join('') : '<div class="empty">Объявлений пока нет<br>Нажмите «Объявление», чтобы создать первое</div>'}`;
  }
  const ANN_STYLE_RU = { info: 'ℹ️ Инфо', warning: '⚠️ Важно', danger: '❗ Срочно', success: '✅ Успех', promo: '📢 Новость', gift: '🎁 Подарок' };
  function annForm(a) {
    const v = a || { title: '', text: '', style: 'info', placement: 'top', emoji: '', link: '', linkLabel: 'Подробнее', until: '', dismissible: true, active: true };
    openSheet(`
      <h2 style="margin-bottom:6px">${a ? 'Изменить объявление' : 'Новое объявление'}</h2>
      <div id="annPrev" class="ann-prev"></div>
      <form data-form="ann" data-id="${a ? a.id : ''}">
        <input type="hidden" name="style" value="${esc(v.style)}">
        <label class="f">Стиль</label>
        <div class="ann-st">${Object.entries(ANN_STYLE_RU).map(([k, l]) => `<button type="button" class="${k === v.style ? 'on' : ''} a-${k}" data-action="ann-style" data-id="${k}">${l}</button>`).join('')}</div>
        <label class="f">Заголовок</label>
        <input name="title" value="${esc(v.title)}" maxlength="60" placeholder="Например: Технические работы">
        <label class="f">Текст</label>
        <textarea name="text" rows="3" maxlength="400" placeholder="Что хотите сообщить клиентам">${esc(v.text)}</textarea>
        <div class="two eq">
          <div><label class="f">Где показывать</label><select name="placement">${Object.entries(ANN_PLACE_RU).map(([k, l]) => `<option value="${k}" ${k === v.placement ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
          <div><label class="f">Свой эмодзи (необязательно)</label><input name="emoji" value="${esc(v.emoji)}" maxlength="8" style="text-align:center" placeholder="по стилю"></div>
        </div>
        <div class="two eq">
          <div><label class="f">Ссылка (https://…)</label><input name="link" value="${esc(v.link)}" maxlength="300" placeholder="необязательно"></div>
          <div><label class="f">Текст кнопки</label><input name="linkLabel" value="${esc(v.linkLabel)}" maxlength="30"></div>
        </div>
        <label class="f">Показывать до (необязательно)</label>
        <input name="until" type="date" value="${esc(v.until || '')}">
        <label class="check"><input type="checkbox" name="dismissible" ${v.dismissible ? 'checked' : ''}> Клиент может закрыть</label>
        <label class="check"><input type="checkbox" name="active" ${v.active ? 'checked' : ''}> Включено</label>
        <div class="stack"><button class="btn" type="submit">Сохранить</button><button class="btn ghost" type="button" data-action="close">Отмена</button></div>
      </form>`);
    annPreview();
  }
  function annPreview() {
    const form = document.querySelector('form[data-form=ann]'), box = $('#annPrev');
    if (!form || !box) return;
    const f = new FormData(form);
    const a = { id: 0, title: f.get('title'), text: f.get('text'), style: f.get('style'), emoji: f.get('emoji'), link: f.get('link'), linkLabel: f.get('linkLabel'), dismissible: f.get('dismissible') === 'on' };
    box.innerHTML = a.title || a.text ? annHtml(a, 'mini') : '<div class="hint" style="text-align:center">Предпросмотр появится, когда начнёте писать</div>';
  }

  function adminNews() {
    const list = S.admin.news;
    return `<button class="btn" data-action="news-new">${svg('plus')} Добавить новость</button>
      <h3>Новости</h3>
      ${list.length ? list.map((n) => `<div class="svc-row ${n.active ? '' : 'off'}">
        <div class="thumb">${n.images[0] ? `<img src="${imgUrl(n.images[0])}" alt="">` : '📰'}</div>
        <div class="tx"><b>${esc(n.title)}</b><span>${fmtDate(n.createdAt)}${n.pinned ? ' · закреплена' : ''}${n.active ? '' : ' · скрыта'}</span></div>
        <div class="btns">
          <button class="circle" data-action="news-toggle" data-id="${n.id}" aria-label="Показать или скрыть">${svg(n.active ? 'eye' : 'eyeoff')}</button>
          <button class="circle" data-action="news-edit" data-id="${n.id}" aria-label="Изменить">${svg('edit')}</button>
          <button class="circle" data-action="news-del" data-id="${n.id}" aria-label="Удалить">${svg('trash')}</button>
        </div></div>`).join('') : '<div class="empty">Новостей пока нет</div>'}`;
  }

  const BC_STARTERS = [
    ['🔥 Скидка', '🔥 Скидка в ColdShop! Загляните в магазин — самое время заказать.'],
    ['📰 Новость', '📰 В ColdShop новости! Откройте магазин, чтобы узнать подробнее.'],
    ['💬 Помощь', '👋 Привет! Если нужна помощь с проектом — напишите нам в поддержку, ответим быстро.'],
  ];
  const BC_AUD = [['all', 'Все'], ['buyers', 'Покупатели'], ['active', 'Активные']];

  function adminMore() {
    const { settings, templates, broadcasts, canBroadcast } = S.admin.cfg;
    if (!settings || !settings.promo) return '<div class="empty">Загрузка…</div>';
    const aud = S.admin.cfg.audiences || {};
    return `
      <div class="section" style="margin-top:0"><h3>📣 Рассылка</h3>
        <form data-form="broadcast" class="bc">
          <div class="bc-chips">${BC_STARTERS.map(([l, t], i) => `<button type="button" class="chip-s" data-action="bc-fill" data-i="${i}">${l}</button>`).join('')}${templates.slice(0, 3).map((t) => `<button type="button" class="chip-s" data-action="bc-tpl" data-id="${t.id}">${esc(t.label)}</button>`).join('')}</div>
          <textarea name="text" rows="4" maxlength="3500" placeholder="Текст сообщения" data-input="bc-text"></textarea>
          <div class="bc-count"><span id="bcLen">0</span> / 3500</div>
          <div class="seg bc-aud">${BC_AUD.map(([id, l], i) => `<button type="button" class="${i === 0 ? 'on' : ''}" data-action="bc-aud" data-id="${id}">${l}<small>${aud[id] ?? ''}</small></button>`).join('')}</div>
          <input type="hidden" name="audience" value="all">
          <label class="check"><input type="checkbox" name="shop" checked> Кнопка «Открыть магазин» под сообщением</label>
          <div class="bc-go">
            <button class="cbtn wide c-gray" type="button" data-action="bc-test">Тест мне</button>
            <button class="cbtn wide c-purple" type="submit">Отправить</button>
          </div>
          <div class="ok-note">${canBroadcast ? 'Сначала нажмите «Тест мне» — сообщение придёт только вам. Остальные получат его от имени бота, если уже запускали бота.' : 'Работает только после настройки BOT_TOKEN (сейчас режим разработки).'}</div>
        </form>
        ${broadcasts.length ? `<div style="margin-top:14px">${broadcasts.map((b) => `<div class="card" style="padding:12px 16px;margin-bottom:8px"><div class="card-top"><span class="id">${fmtDate(b.ts)} ${fmtTime(b.ts)}</span><span class="chip ${b.done ? 'done' : 'progress'}">${b.sent}/${b.total}${b.failed ? ' · ошибок ' + b.failed : ''}</span></div><div class="who" style="margin-top:6px">${esc(b.text.slice(0, 90))}</div></div>`).join('')}</div>` : ''}
      </div>

      <div class="section"><h3>⚡ Быстрые ответы</h3>
        <p class="sub" style="margin-top:-4px">Цветные кнопки над полем ввода в чате — отправляют готовый текст одним нажатием.</p>
        ${templates.map((t) => `<div class="tpl-row"><div class="tx"><span class="cbtn sm c-${esc(t.color)}">${esc(t.label)}</span><p>${esc(t.text)}</p></div>
          <button class="circle" style="width:38px;height:38px" data-action="tpl-edit" data-id="${t.id}" aria-label="Изменить">${svg('edit')}</button>
          <button class="circle" style="width:38px;height:38px" data-action="tpl-del" data-id="${t.id}" aria-label="Удалить">${svg('trash')}</button></div>`).join('')}
        <div class="stack"><button class="btn ghost" data-action="tpl-new">${svg('plus')} Новый шаблон</button></div>
      </div>

      <div class="section"><h3>⚙️ Настройки магазина</h3>
        <form data-form="settings">
          <label class="f">Юзернейм для связи (кнопка «Написать» на главной)</label>
          <input name="contact" value="@${esc(settings.contact || '')}" maxlength="33" autocapitalize="off" autocomplete="off">
          <label class="f">Зимняя акция</label>
          <label class="check"><input type="checkbox" name="promoOn" ${settings.promo.enabled ? 'checked' : ''}> Акция включена (скидка на все услуги)</label>
          <div class="two eq">
            <div><label class="f">Скидка, %</label><input name="percent" type="number" min="1" max="90" inputmode="numeric" value="${esc(settings.promo.percent)}"></div>
            <div></div>
          </div>
          <div class="two eq">
            <div><label class="f">Первый день</label><input name="pstart" type="date" value="${esc(settings.promo.start)}"></div>
            <div><label class="f">Последний день</label><input name="pend" type="date" value="${esc(addDay(settings.promo.end, -1))}"></div>
          </div>
          <label class="check"><input type="checkbox" name="snow" ${settings.promo.snow ? 'checked' : ''}> Снег в приложении (клиенты могут выключить его у себя в профиле)</label>
          <div class="ok-note">До первого дня показываются баннер с обратным отсчётом и заморозка сверху. В дни акции цены на все услуги снижаются автоматически, идёт снег. После последнего дня всё выключается само. Даты — по московскому времени. Сейчас: с 1 декабря по 28 февраля.</div>
          <label class="f">Объявление на главной (пусто — скрыть)</label>
          <textarea name="banner" rows="3" maxlength="300" placeholder="Например: Скидка 10% до конца недели">${esc(settings.banner || '')}</textarea>
          <label class="f">Курс валют: сколько в одном долларе</label>
          <div class="two eq">
            <div><label class="f" style="margin-top:0">₽ за $1</label><input name="rateRub" type="number" min="0.01" step="any" inputmode="decimal" value="${esc((settings.rates || {}).rub ?? 90)}"></div>
            <div><label class="f" style="margin-top:0">⭐ за $1</label><input name="rateStars" type="number" min="0.01" step="any" inputmode="decimal" value="${esc((settings.rates || {}).stars ?? 50)}"></div>
          </div>
          <div class="ok-note">Цены в магазине хранятся в долларах. Клиенты выбирают доллары, рубли или Stars в настройках, а пересчёт идёт по этому курсу.</div>
          <label class="f">Приветствие бота после /start (под названием магазина)</label>
          <textarea name="welcome" rows="4" maxlength="800">${esc(settings.welcome || '')}</textarea>
          <label class="f">О магазине — раздел «ℹ️ О магазине» в боте. Можно писать {contact} — подставится ваш юзернейм</label>
          <textarea name="info" rows="7" maxlength="1500">${esc(settings.info || '')}</textarea>
          <label class="f">Вопросы и ответы для бота (до 10)</label>
          <textarea name="faq" rows="12" maxlength="4000" placeholder="Вопрос?&#10;Ответ&#10;&#10;Следующий вопрос?&#10;Ответ">${esc((settings.faq || []).map((x) => x.q + '\n' + x.a).join('\n\n'))}</textarea>
          <div class="ok-note">Первая строка блока — вопрос, ниже — ответ. Блоки разделяйте пустой строкой.</div>
          <div class="stack"><button class="btn" type="submit">Сохранить</button></div>
        </form>
      </div>`;
  }

  function viewAdmin() {
    const A = S.admin;
    if (A.chatUid) return adminThread();
    let body;
    try { body = { overview: adminOverview, orders: adminOrders, chats: adminChats, users: adminUsers, services: adminServices, promos: adminPromos, news: adminNews, anns: adminAnns, more: adminMore }[A.tab](); }
    catch (e) { console.error(e); body = '<div class="empty">Не удалось открыть вкладку. Потяните вниз и попробуйте ещё раз</div>'; }
    return `<h1>Админ-панель</h1>${adminTabs()}${body}`;
  }

  function adminThread() {
    const A = S.admin, u = A.chatUser;
    const o = A.chatOrders.find((x) => x.status === 'new' || x.status === 'progress');
    const sb = (st, cls, label) => `<button class="cbtn ${cls}" data-action="chat-status" data-status="${st}">${label}</button>`;
    const quick = A.templates.map((t) => `<button type="button" class="cbtn c-${esc(t.color)}" data-action="tpl-send" data-id="${t.id}">${esc(t.label)}</button>`).join('')
      + '<button type="button" class="cbtn c-purple" data-action="btns-open">＋ Кнопки</button>';
    return `${topBar(u ? u.name : 'Чат')}
      ${u ? `<p class="sub" style="margin-top:-2px">${u.username ? '@' + esc(u.username) + ' · ' : ''}ID ${u.id}</p>` : ''}
      <div class="ctx">
        ${o ? `<div class="t"><span><b>Заказ #${o.id}</b> · ${esc(o.title)} · ${priceText(o)}</span><span class="chip ${o.status}">${STATUS[o.status]}</span></div>
          ${o.note ? `<div class="note">${esc(o.note)}</div>` : ''}
          <div class="btns">${sb('progress', 'c-blue', '🔵 В работу')}${sb('done', 'c-green', '✅ Готово')}${sb('cancelled', 'c-red', '✖ Отмена')}</div>`
          : '<div class="t"><span style="color:var(--muted)">Активных заказов нет</span></div>'}
        <div class="btns" style="margin-top:${o ? 10 : 0}px">
          ${u && u.username ? `<button class="cbtn sm c-blue" data-action="tg-open" data-username="${esc(u.username)}">✈️ Открыть в Telegram</button>` : ''}
          <button class="cbtn sm ${u && u.banned ? 'c-green' : 'c-red'}" data-action="chat-ban">${u && u.banned ? '✅ Разблокировать' : '🚫 Заблокировать'}</button>
          <button class="cbtn sm c-gray" data-action="chat-clear">🧹 Очистить чат</button>
        </div>
      </div>
      ${u && !u.username ? '<p class="sub" style="margin:0 0 10px">У клиента нет @username — отвечайте здесь: он получит уведомление в боте.</p>' : ''}
      <div id="msgs" class="chat"></div>${composer(quick)}`;
  }

  // ───────── отрисовка ─────────
  let lastNav = '';
  function renderNav() {
    const items = [
      { id: 'home', label: 'Магазин', icon: 'home' },
      { id: 'news', label: 'Новости', icon: 'news', dot: S.counters.newsLast > getSeen() },
      { id: 'orders', label: 'Заказы', icon: 'briefcase' },
      { id: 'support', label: 'Поддержка', icon: 'chat', dot: S.counters.unreadSupport > 0 },
      { id: 'profile', label: 'Профиль', icon: 'user' },
    ];
    if (S.me && S.me.isAdmin) items.push({ id: 'admin', label: 'Админ', icon: 'shield', dot: S.counters.adminNew > 0 || S.counters.adminUnread > 0 });
    const active = S.view === 'category' ? 'home' : S.view;
    const fresh = active !== lastNav;
    lastNav = active;
    $('#nav').innerHTML = items.map((it) => `
      <button class="nav-i ${it.id === active ? 'on' : ''} ${fresh && it.id === active ? 'fresh' : ''}" data-action="tab" data-id="${it.id}" aria-label="${it.label}">
        ${svg(it.icon)}${it.id === active ? `<span>${it.label}</span>` : ''}${it.dot ? '<i class="dot"></i>' : ''}
      </button>`).join('');
  }

  let lastKey = '';
  let lastBal = null;
  function render() {
    const views = { home: viewHome, news: viewNews, category: viewCategory, orders: viewOrders, support: viewSupport, profile: viewProfile, admin: viewAdmin };
    // плавное появление — только когда сменился экран, а не при каждом обновлении данных
    const key = [S.view, S.catId, S.view === 'admin' ? S.admin.tab : '', S.admin.chatUid || ''].join('|');
    const v = $('#view');
    v.classList.toggle('enter', key !== lastKey);
    lastKey = key;
    const sup = S.view === 'support';
    document.body.classList.toggle('sup', sup);
    if (tg) { try { sup ? tg.disableVerticalSwipes() : tg.enableVerticalSwipes(); } catch (_) { /* старые клиенты */ } }
    const draft = sup && v.querySelector('.chatbar input') ? v.querySelector('.chatbar input').value : '';
    v.innerHTML = views[S.view]();
    if (v.classList.contains('enter')) v.querySelectorAll('.row, .svc-row, .n-card, .card, .o-card, .stat').forEach((el, i) => el.style.setProperty('--i', i));
    if (draft) { const inp = v.querySelector('.chatbar input'); if (inp) inp.value = draft; }
    renderNav();
    const segOn = v.querySelector('.seg.scroll button.on');
    if (segOn) { const seg = segOn.parentElement; seg.scrollLeft = segOn.offsetLeft - (seg.clientWidth - segOn.offsetWidth) / 2; }
    syncBack();
    if (S.view === 'profile' && S.me) {
      const bal = S.me.balance || 0, nb = $('#balNum');
      if (lastBal !== null && lastBal !== bal && nb) { countUp(nb, lastBal, bal, 1200); nb.classList.remove('bump'); void nb.offsetWidth; nb.classList.add('bump'); }
      lastBal = bal;
    }
    if (S.view === 'support') paintMsgs(S.messages, 'user', true);
    if (S.view === 'admin' && S.admin.chatUid) paintMsgs(S.admin.messages, 'admin', true);
  }

  // Сообщения. mine — «чьи» сообщения справа. Кнопки в сообщениях админа нажимает клиент.
  function paintMsgs(list, mine, force) {
    const box = $('#msgs');
    if (!box) return;
    const inner = box.classList.contains('scroll');
    const nearBottom = force || (inner ? box.scrollHeight - box.scrollTop - box.clientHeight < 140 : window.innerHeight + window.scrollY >= document.body.scrollHeight - 160);
    const clientView = mine === 'user';
    const seen = box.dataset.n === undefined ? list.length : Number(box.dataset.n);
    box.dataset.n = list.length;
    box.innerHTML = list.length
      ? list.map((m, idx) => {

        const btns = m.buttons && m.buttons.length
          ? `<div class="mbtns">${m.buttons.map((b, i) => `<button class="cbtn c-${esc(b.color)} ${b.pressed ? 'done' : ''}" data-action="msg-btn" data-msg="${m.id}" data-idx="${i}" ${clientView ? '' : 'disabled'}>${esc(b.label)}${b.pressed ? ' ✓' : ''}</button>`).join('')}</div>` : '';
        return `<div class="msg ${m.from === mine ? 'me' : 'them'} ${idx >= seen ? 'pop' : ''}">${esc(m.text)}${btns}<time>${fmtTime(m.ts)}</time></div>`;
      }).join('')
      : (clientView
        ? '<div class="empty" style="padding:40px 20px">Выберите вариант ниже или напишите сообщение</div>'
        : '<div class="empty">Сообщений пока нет</div>');
    if (nearBottom) { if (inner) box.scrollTop = box.scrollHeight; else window.scrollTo(0, document.body.scrollHeight); }
  }

  function syncBack() {
    if (!tg || !tg.BackButton) return;
    const need = S.view === 'category' || (S.view === 'admin' && S.admin.chatUid);
    if (need) tg.BackButton.show(); else tg.BackButton.hide();
  }

  // ───────── навигация и загрузка ─────────
  async function loadAdminTab() {
    const A = S.admin;
    if (A.chatUid) {
      const r = await api('GET', `/admin/chats/${A.chatUid}`);
      A.chatUser = r.user; A.messages = r.messages; A.chatOrders = r.orders; A.templates = r.templates;
      return;
    }
    if (A.tab === 'overview') A.ov = await api('GET', '/admin/overview');
    if (A.tab === 'orders') A.orders = (await api('GET', '/admin/orders')).orders;
    if (A.tab === 'chats') A.chats = (await api('GET', '/admin/chats')).chats;
    if (A.tab === 'users') A.users = (await api('GET', '/admin/users')).users;
    if (A.tab === 'news') A.news = (await api('GET', '/admin/news')).news;
    if (A.tab === 'services') A.services = (await api('GET', '/admin/services')).services;
    if (A.tab === 'anns') A.anns = (await api('GET', '/admin/announcements')).announcements;
    if (A.tab === 'promos') A.promos = (await api('GET', '/admin/promocodes')).promocodes;
    if (A.tab === 'more') A.cfg = await api('GET', '/admin/settings');
  }

  const loaders = {
    news: async () => { S.news = (await api('GET', '/news')).news; setSeen(S.news.reduce((a, n) => Math.max(a, n.id), 0)); },
    orders: async () => { S.orders = (await api('GET', '/orders')).orders; },
    support: async () => { S.messages = (await api('GET', '/support')).messages; },
    profile: async () => { await loadPublic(); },
    admin: loadAdminTab,
  };

  async function loadPublic() {
    const d = await api('GET', '/bootstrap');
    S.me = d.me; S.cats = d.categories; S.services = d.services; S.stats = d.stats; S.settings = d.settings; S.announcements = d.announcements || [];
    S.tOff = (d.settings.promo && d.settings.promo.now ? d.settings.promo.now : Date.now()) - Date.now(); // поправка на часы сервера
    applyPromo();
    renderAnn(); maybePopup();
  }

  async function loadCounters() {
    try { S.counters = await api('GET', '/counters'); } catch (_) { /* ignore */ }
  }

  const show = guard(async (view, opts) => {
    closeSheet();
    S.view = view;
    if (opts) Object.assign(S, opts);
    if (view !== 'admin') S.admin.chatUid = null;
    render();
    window.scrollTo(0, 0);
    if (view === 'home') loadPublic().then(() => { if (S.view === 'home') render(); }).catch(() => {});
    if (loaders[view]) {
      await loaders[view]();
      await loadCounters();
      if (S.view === view) render();
    }
  });

  function back() {
    if (S.view === 'admin' && S.admin.chatUid) { S.admin.chatUid = null; S.admin.tab = 'chats'; show('admin'); return; }
    show('home');
  }

  const openAdminChat = (uid) => {
    Object.assign(S.admin, { tab: 'chats', chatUid: Number(uid), messages: [], chatUser: null, chatOrders: [], templates: [] });
    show('admin');
  };

  // ───────── шторка ─────────
  let sheetTimer;
  function openSheet(html, quiet, cls) {
    const el = $('#sheet');
    clearTimeout(sheetTimer);
    el.classList.remove('out');
    el.innerHTML = `<div class="sheet${quiet ? ' quiet' : ''}${cls ? ' ' + cls : ''}" role="dialog"><div class="grab"></div>${html}</div>`;
    el.hidden = false;
    document.body.classList.add('lock');
  }
  function closeSheet() {
    svcDraft = null;
    const el = $('#sheet');
    document.body.classList.remove('lock');
    if (el.hidden) return;
    el.classList.add('out');
    clearTimeout(sheetTimer);
    sheetTimer = setTimeout(() => { el.hidden = true; el.innerHTML = ''; el.classList.remove('out'); }, 200);
  }

  function openService(id) {
    const s = S.services.find((x) => x.id === id);
    if (!s) return;
    buzz();
    openSheet(`
      <div class="s-head"><div class="s-ico">${esc(s.emoji)}</div>
        <div><h2>${esc(s.title)}</h2><div class="s-meta"><b id="sPrice">${priceHtml(s)}</b>${s.days ? ` · ${esc(s.days)}` : ''}</div></div></div>
      ${s.description ? `<p class="desc">${esc(s.description)}</p>` : ''}
      ${s.features && s.features.length ? `<ul class="feat">${s.features.map((f, i) => `<li style="--i:${i}">${esc(f)}</li>`).join('')}</ul>` : ''}
      <textarea id="note" rows="3" maxlength="1000" placeholder="Комментарий к заказу (необязательно)"></textarea>
      <div class="stack">
        <button class="btn buy" id="buyBtn" data-action="buy" data-id="${s.id}">${s.free ? 'Получить бесплатно' : `Купить · ${priceText(s)}`}</button>
        <div class="ok-note" style="text-align:center;margin:-2px 0 2px">Заявка сразу уйдёт менеджеру. Ответ придёт в чат приложения и уведомлением в Telegram.</div>
        <button class="btn ghost" data-action="ask">Задать вопрос в приложении</button>
      </div>`, false, 'fx');
  }

  function orderSent(o, dup) {
    buzzOk();
    openSheet(`
      <div class="sent">
        <div class="sent-ico">✅</div>
        <h2>${dup ? 'Заявка уже отправлена' : 'Заявка отправлена'}</h2>
        <div class="sent-order"><div class="ico">${esc(o.emoji)}</div><div><b>#${o.id} · ${esc(o.title)}</b><span>${priceText(o)}</span></div></div>
        <ol class="sent-steps">
          <li><b>Менеджер получил заявку</b><span>Он увидит её сразу и ответит в чате.</span></li>
          <li><b>Ответ придёт в чат</b><span>Откройте «Поддержку» — заявка уже там. Уведомление придёт и в Telegram.</span></li>
          <li><b>Следите за статусом</b><span>Вкладка «Заказы» показывает, на каком этапе заказ.</span></li>
        </ol>
        <div class="stack">
          <button class="btn buy" data-action="tab" data-id="support">💬 Открыть чат</button>
          <button class="btn ghost" data-action="tab" data-id="orders">📦 Мои заказы</button>
          <button class="btn ghost" data-action="close">Закрыть</button>
        </div>
      </div>`, false, 'fx');
  }

  function serviceForm(s) {
    const v = s || { emoji: '✨', title: '', categoryId: S.cats[0] && S.cats[0].id, price: '', priceFrom: true, days: '', description: '', features: [], popular: false, active: true, free: false, paidPrice: 0 };
    openSheet(`
      <h2 style="margin-bottom:6px">${s && s.id ? 'Изменить услугу' : 'Новая услуга'}</h2>
      <form data-form="service" data-id="${s && s.id ? s.id : ''}">
        <div class="two"><div><label class="f">Эмодзи</label><input name="emoji" value="${esc(v.emoji)}" maxlength="8" style="text-align:center"></div>
          <div><label class="f">Название</label><input name="title" value="${esc(v.title)}" maxlength="80" required></div></div>
        <label class="f">Вид услуги</label>
        <select name="categoryId">${S.cats.map((c) => `<option value="${c.id}" ${c.id === v.categoryId ? 'selected' : ''}>${esc(c.emoji)} ${esc(c.name)}</option>`).join('')}<option value="__new">＋ Добавить новый вид…</option></select>
        <label class="check free-check"><input type="checkbox" name="free" ${v.free ? 'checked' : ''}> 🎁 Бесплатная услуга</label>
        <div class="two eq"><div><label class="f">Цена, $ (0 — договорная)</label><input name="price" type="number" min="0" step="any" inputmode="decimal" value="${v.free ? '' : esc(v.price)}" data-paid="${esc(v.paidPrice || '')}" ${v.free ? 'disabled' : 'required'}></div>
          <div><label class="f">Срок</label><input name="days" value="${esc(v.days)}" maxlength="30" placeholder="3–5 дней"></div></div>
        <label class="f">Описание</label>
        <textarea name="description" rows="3" maxlength="1000">${esc(v.description)}</textarea>
        <label class="f">Что входит (по строке на пункт)</label>
        <textarea name="features" rows="4">${esc((v.features || []).join('\n'))}</textarea>
        <label class="check"><input type="checkbox" name="priceFrom" ${v.priceFrom ? 'checked' : ''}> Цена «от»</label>
        <label class="check"><input type="checkbox" name="popular" ${v.popular ? 'checked' : ''}> Показывать в «Популярном»</label>
        <label class="check"><input type="checkbox" name="active" ${v.active ? 'checked' : ''}> Видна клиентам</label>
        <div class="stack"><button class="btn" type="submit">Сохранить</button>
          ${s && s.id ? `<div class="actions wrap" style="margin:0">
            <button type="button" class="btn sm ghost grow" data-action="svc-move" data-dir="up" data-id="${s.id}">↑ Выше</button>
            <button type="button" class="btn sm ghost grow" data-action="svc-move" data-dir="down" data-id="${s.id}">↓ Ниже</button>
            <button type="button" class="btn sm ghost grow" data-action="svc-dup" data-id="${s.id}">⧉ Дублировать</button></div>` : ''}
          <button class="btn ghost" type="button" data-action="close">Отмена</button></div>
      </form>`);
  }

  let svcDraft = null; // черновик услуги, пока создаётся новый вид из её формы
  // фото: сжимаем на устройстве до ~1280px JPEG, чтобы быстро грузились и влезали в хранилище
  function compressImage(file) {
    // Несколько способов прочитать фото: в Telegram на разных телефонах работают разные
    const fromFileReader = () => new Promise((ok, fail) => {
      const fr = new FileReader();
      fr.onerror = () => fail(new Error('read'));
      fr.onload = () => {
        const img = new Image();
        img.onload = () => ok(img);
        img.onerror = () => fail(new Error('decode'));
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
    const load = async () => {
      if (window.createImageBitmap) {
        try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (_) { /* пробуем дальше */ }
        try { return await createImageBitmap(file); } catch (_) { /* пробуем дальше */ }
      }
      return fromFileReader();
    };
    return load().then((img) => {
      const w0 = img.width || img.naturalWidth, h0 = img.height || img.naturalHeight;
      if (!w0 || !h0) throw new Error('size');
      const attempt = (max, q) => {
        const k = Math.min(1, max / Math.max(w0, h0));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(w0 * k)); c.height = Math.max(1, Math.round(h0 * k));
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
        ctx.drawImage(img, 0, 0, c.width, c.height);
        return c.toDataURL('image/jpeg', q);
      };
      let d = attempt(1280, 0.78);
      if (d.length > 560000) d = attempt(1000, 0.62);
      if (d.length > 560000) d = attempt(800, 0.55);
      if (img.close) img.close();
      if (d.length > 560000) throw new Error('big');
      return d;
    }).catch((e) => {
      throw new Error(e.message === 'big' ? 'Фото слишком большое' : 'Не удалось открыть фото. Если это HEIC — выберите снимок в формате JPG или PNG');
    });
  }

  let newsImgs = [], phBusy = 0;
  function paintPhotos() {
    const g = $('#phGrid');
    if (!g) return;
    g.innerHTML = newsImgs.map((id, i) => `<div class="ph"><img src="${imgUrl(id)}" alt=""><button type="button" class="x" data-action="ph-del" data-i="${i}" aria-label="Убрать">${svg('x')}</button></div>`).join('')
      + '<div class="ph"><span class="spin"></span></div>'.repeat(phBusy)
      + (newsImgs.length + phBusy < 6 ? `<button type="button" class="ph add" data-action="news-pick" aria-label="Добавить фото">${svg('plus')}</button>` : '');
  }

  function newsForm(n) {
    const v = n || { title: '', text: '', images: [], pinned: false, active: true };
    newsImgs = [...v.images]; phBusy = 0;
    openSheet(`
      <h2 style="margin-bottom:6px">${n ? 'Изменить новость' : 'Новая новость'}</h2>
      <form data-form="news" data-id="${n ? n.id : ''}">
        <label class="f">Заголовок</label>
        <input name="title" value="${esc(v.title)}" maxlength="100" required placeholder="Например: Скидка на боты">
        <label class="f">Фото (до 6)</label>
        <div class="ph-grid" id="phGrid"></div>
        <input type="file" id="newsFile" accept="image/*" multiple hidden>
        <label class="f">Текст</label>
        <div class="fmt"><button type="button" class="chip-s" data-action="news-fmt" data-p="## ">Подзаголовок</button><button type="button" class="chip-s" data-action="news-fmt" data-p="- ">Пункт списка</button></div>
        <textarea name="text" rows="9" maxlength="4000" placeholder="Текст новости">${esc(v.text)}</textarea>
        <div class="ok-note">Строка, начинающаяся с «## », станет подзаголовком (оглавлением), с «- » — пунктом списка. Абзацы разделяйте пустой строкой.</div>
        <label class="check"><input type="checkbox" name="pinned" ${v.pinned ? 'checked' : ''}> Закрепить сверху</label>
        <label class="check"><input type="checkbox" name="active" ${v.active ? 'checked' : ''}> Опубликована</label>
        <div class="stack"><button class="btn" type="submit">Сохранить</button><button class="btn ghost" type="button" data-action="close">Отмена</button></div>
      </form>`);
    paintPhotos();
  }

  function categoryForm(c) {
    openSheet(`
      <h2 style="margin-bottom:6px">${c ? 'Изменить вид услуги' : 'Новый вид услуги'}</h2>
      <form data-form="category" data-id="${c ? c.id : ''}">
        <div class="two"><div><label class="f">Эмодзи</label><input name="emoji" value="${esc(c ? c.emoji : '📁')}" maxlength="8" style="text-align:center"></div>
          <div><label class="f">Название</label><input name="name" value="${esc(c ? c.name : '')}" maxlength="40" required placeholder="Например: Дизайн"></div></div>
        <div class="stack"><button class="btn" type="submit">${c ? 'Сохранить' : 'Создать'}</button><button class="btn ghost" type="button" data-action="${svcDraft ? 'cat-cancel' : 'close'}">Отмена</button></div>
      </form>`);
  }

  function templateForm(t) {
    const v = t || { label: '', color: 'blue', text: '' };
    openSheet(`
      <h2 style="margin-bottom:6px">${t ? 'Изменить шаблон' : 'Новый быстрый ответ'}</h2>
      <form data-form="template" data-id="${t ? t.id : ''}">
        <label class="f">Название кнопки</label><input name="label" value="${esc(v.label)}" maxlength="30" required placeholder="👋 Привет">
        <label class="f">Цвет</label><select name="color">${colorOpts(v.color)}</select>
        <label class="f">Текст сообщения</label><textarea name="text" rows="5" maxlength="2000" required>${esc(v.text)}</textarea>
        <div class="stack"><button class="btn" type="submit">Сохранить</button><button class="btn ghost" type="button" data-action="close">Отмена</button></div>
      </form>`);
  }

  function noteForm(o) {
    openSheet(`
      <h2 style="margin-bottom:6px">Заметка к заказу #${o.id}</h2>
      <p class="sub" style="margin-top:0">Видна только вам.</p>
      <form data-form="ordnote" data-id="${o.id}">
        <textarea name="note" rows="5" maxlength="500" placeholder="Договорённости, сумма, дедлайн…">${esc(o.adminNote || '')}</textarea>
        <div class="stack"><button class="btn" type="submit">Сохранить</button><button class="btn ghost" type="button" data-action="close">Отмена</button></div>
      </form>`);
  }

  // Конструктор цветных кнопок в сообщении
  function buttonsForm() {
    const svcOpts = S.services.map((s) => `<option value="${s.id}">${esc(s.emoji)} ${esc(s.title)}</option>`).join('');
    const rows = [0, 1, 2, 3].map((i) => `
      <div class="brow" data-brow="${i}">
        <div class="two"><input name="label${i}" maxlength="30" placeholder="Текст кнопки ${i + 1}"><select name="color${i}">${colorOpts(['blue', 'red', 'green', 'orange'][i])}</select></div>
        <div class="two" style="grid-template-columns:140px 1fr">
          <select name="type${i}"><option value="reply">Ответ в чат</option><option value="link">Ссылка</option><option value="service">Услуга</option></select>
          <div><span class="hint" data-hint="${i}">Клиент отправит текст кнопки</span>
            <input name="link${i}" placeholder="https://…" inputmode="url" autocapitalize="off" hidden>
            <select name="svc${i}" hidden>${svcOpts}</select></div>
        </div>
      </div>`).join('');
    openSheet(`
      <h2 style="margin-bottom:6px">Сообщение с кнопками</h2>
      <form data-form="buttons">
        <label class="f">Текст сообщения</label>
        <textarea name="text" rows="3" maxlength="2000" required placeholder="Например: Подходит такой вариант?"></textarea>
        <label class="f">Готовые наборы</label>
        <div class="presets">
          <button type="button" class="cbtn sm c-green" data-action="btn-preset" data-id="yesno">Да / Нет</button>
          <button type="button" class="cbtn sm c-orange" data-action="btn-preset" data-id="agree">Согласен / Правки / Отказ</button>
          <button type="button" class="cbtn sm c-blue" data-action="btn-preset" data-id="pay">Оплата</button>
          <button type="button" class="cbtn sm c-purple" data-action="btn-preset" data-id="menu">Меню</button>
        </div>
        <label class="f">Кнопки (до 4, пустые пропускаются)</label>
        ${rows}
        <div class="stack"><button class="btn" type="submit">Отправить клиенту</button><button class="btn ghost" type="button" data-action="close">Отмена</button></div>
      </form>`);
  }

  function syncBrow(form, i) {
    const type = form.elements['type' + i].value;
    form.elements['link' + i].hidden = type !== 'link';
    form.elements['svc' + i].hidden = type !== 'service';
    const hint = form.querySelector(`[data-hint="${i}"]`);
    hint.hidden = type !== 'reply';
  }

  // ───────── действия ─────────
  // Сообщение появляется сразу, не дожидаясь сервера; ответ на быструю кнопку приходит в том же запросе
  async function sendClient(msg, pressed, quick) {
    const tmp = { id: -Date.now(), from: 'user', text: msg, ts: Date.now() };
    S.messages = [...S.messages, tmp];
    paintMsgs(S.messages, 'user', true);
    try {
      S.messages = (await api('POST', '/support', { text: msg, pressed, quick })).messages;
    } catch (e) {
      S.messages = S.messages.filter((x) => x !== tmp);
      paintMsgs(S.messages, 'user', true);
      throw e;
    }
    paintMsgs(S.messages, 'user', true);
  }
  async function sendAdmin(msg, buttons) {
    S.admin.messages = (await api('POST', `/admin/chats/${S.admin.chatUid}`, { text: msg, buttons })).messages;
    paintMsgs(S.admin.messages, 'admin', true);
  }

  async function refreshAdminServices() {
    await loadPublic();
    S.admin.services = (await api('GET', '/admin/services')).services;
    render();
  }
  function bcSetText(t) {
    const f = $('form[data-form=broadcast]'); if (!f) return;
    f.elements.text.value = t; f.elements.text.focus();
    const n = $('#bcLen'); if (n) n.textContent = t.length;
    buzz();
  }
  async function refreshCfg() { S.admin.cfg = await api('GET', '/admin/settings'); render(); }

  const actions = {
    tab: (el) => {
      buzz();
      if (el.dataset.id === 'admin') S.admin.chatUid = null;
      show(el.dataset.id);
    },
    cat: (el) => show('category', { catId: Number(el.dataset.id) }),
    back,
    close: closeSheet,
    service: (el) => openService(Number(el.dataset.id)),
    ask: () => show('support'),
    contact: () => { buzz(); openTelegram(contactUrl('')); },

    // «Купить» → заявка уходит в админ-панель и в чат; клиент остаётся в приложении
    buy: guard(async (el) => {
      const s = S.services.find((x) => x.id === Number(el.dataset.id));
      if (!s || el.disabled) return;
      const note = ($('#note') ? $('#note').value : '').trim();
      el.disabled = true; buzz('medium');
      try {
        const r = await api('POST', '/orders', { serviceId: s.id, note });
        loadPublic().catch(() => {}); loadCounters().then(renderNav);
        orderSent(r.order, r.dup);
      } catch (e) { el.disabled = false; throw e; }
    }),

    quick: guard(async (el) => { buzz(); const q = CLIENT_QUICK[Number(el.dataset.i)]; await sendClient(q.t, undefined, q.k); }),

    // кнопка внутри сообщения админа (нажимает клиент)
    'msg-btn': guard(async (el) => {
      const m = S.messages.find((x) => x.id === Number(el.dataset.msg));
      const idx = Number(el.dataset.idx);
      const b = m && m.buttons && m.buttons[idx];
      if (!b) return;
      buzz();
      if (b.type === 'link') { openTelegram(b.value); return; }
      if (b.type === 'service') {
        const s = S.services.find((x) => x.id === Number(b.value));
        if (!s) return toast('Эта услуга сейчас недоступна', true);
        openService(s.id); return;
      }
      if (b.pressed) return;
      b.pressed = true; // отмечаем сразу
      try { await sendClient(b.label, { msgId: m.id, idx }); } catch (e) { b.pressed = false; paintMsgs(S.messages, 'user'); throw e; }
    }),

    'copy-id': () => {
      const id = String(S.me.id);
      if (navigator.clipboard) navigator.clipboard.writeText(id).then(() => toast('ID скопирован'), () => toast('ID: ' + id));
      else toast('ID: ' + id);
    },

    // ── админ ──
    'admin-tab': (el) => { S.admin.tab = el.dataset.id; show('admin'); },
    'ov-go': (el) => {
      const [tab, f] = el.dataset.id.split(':');
      S.admin.tab = tab; if (f) S.admin.ordersFilter = f;
      show('admin');
    },
    'orders-filter': (el) => { S.admin.ordersFilter = el.dataset.id; render(); },
    'admin-chat': (el) => openAdminChat(el.dataset.uid),
    'admin-write': (el) => openAdminChat(el.dataset.uid),
    'tg-open': (el) => { buzz(); openTelegram(`https://t.me/${el.dataset.username}`); },

    'ord-status': guard(async (el) => {
      const o = S.admin.orders.find((x) => x.id === Number(el.dataset.id));
      if (!o || o.status === el.dataset.status) return;
      buzz();
      Object.assign(o, (await api('PATCH', `/admin/orders/${o.id}`, { status: el.dataset.status })).order);
      toast('Статус: ' + STATUS[o.status]);
      render(); loadCounters().then(renderNav);
    }),
    'ord-note': (el) => noteForm(S.admin.orders.find((x) => x.id === Number(el.dataset.id))),
    'ord-del': guard(async (el) => {
      const o = S.admin.orders.find((x) => x.id === Number(el.dataset.id));
      if (!(await confirmDlg(`Удалить заявку #${o.id}? Это действие нельзя отменить.`))) return;
      await api('DELETE', `/admin/orders/${o.id}`);
      S.admin.orders = S.admin.orders.filter((x) => x.id !== o.id);
      render(); loadCounters().then(renderNav);
    }),

    // чат: статус заказа, блокировка, очистка, шаблоны, кнопки
    'chat-status': guard(async (el) => {
      buzz('medium');
      const r = await api('POST', `/admin/chats/${S.admin.chatUid}/status`, { status: el.dataset.status });
      S.admin.messages = r.messages; S.admin.chatOrders = r.orders;
      render();
    }),
    'chat-ban': guard(async () => {
      const u = S.admin.chatUser;
      if (!u.banned && !(await confirmDlg(`Заблокировать ${u.name}? Он не сможет писать в поддержку и оформлять заявки.`))) return;
      S.admin.chatUser = (await api('PATCH', `/admin/users/${u.id}`, { banned: !u.banned })).user;
      toast(S.admin.chatUser.banned ? 'Клиент заблокирован' : 'Клиент разблокирован');
      render();
    }),
    'chat-clear': guard(async () => {
      if (!(await confirmDlg('Очистить всю переписку с этим клиентом?'))) return;
      await api('DELETE', `/admin/chats/${S.admin.chatUid}`);
      S.admin.messages = [];
      paintMsgs([], 'admin', true);
    }),
    'tpl-send': guard(async (el) => {
      const t = S.admin.templates.find((x) => x.id === Number(el.dataset.id));
      buzz(); await sendAdmin(t.text);
    }),
    'btns-open': buttonsForm,
    'btn-preset': (el) => {
      const form = $('form[data-form=buttons]');
      const preset = PRESETS[el.dataset.id];
      for (let i = 0; i < 4; i++) {
        form.elements['label' + i].value = preset[i] ? preset[i][0] : '';
        if (preset[i]) form.elements['color' + i].value = preset[i][1];
        form.elements['type' + i].value = 'reply';
        syncBrow(form, i);
      }
    },

    // услуги
    'svc-new': () => { if (!S.cats.length) { toast('Сначала добавьте вид услуги'); return categoryForm(null); } serviceForm(null); },
    'svc-edit': (el) => serviceForm(S.admin.services.find((s) => s.id === Number(el.dataset.id))),
    'svc-toggle': guard(async (el) => {
      const s = S.admin.services.find((x) => x.id === Number(el.dataset.id));
      await api('PUT', `/admin/services/${s.id}`, { ...s, active: !s.active });
      await refreshAdminServices();
    }),
    'svc-del': guard(async (el) => {
      const s = S.admin.services.find((x) => x.id === Number(el.dataset.id));
      if (!(await confirmDlg(`Удалить «${s.title}»? Это действие нельзя отменить.`))) return;
      await api('DELETE', `/admin/services/${s.id}`);
      await refreshAdminServices();
    }),
    'svc-move': guard(async (el) => {
      await api('POST', `/admin/services/${el.dataset.id}/move`, { dir: el.dataset.dir });
      closeSheet(); toast(el.dataset.dir === 'up' ? 'Поднято выше' : 'Опущено ниже');
      await refreshAdminServices();
    }),
    'svc-dup': guard(async (el) => {
      await api('POST', `/admin/services/${el.dataset.id}/duplicate`);
      closeSheet(); toast('Копия создана (скрыта)');
      await refreshAdminServices();
    }),
    settings: () => { buzz(); openSettings(); },
    about: openAbout,
    'redeem-open': openRedeem,
    'topup-open': openTopup,
    'topup-chip': (el) => { $('#tuIn').value = el.dataset.n; buzz(); topupPreview(); },
    'topup-go': guard(async (el) => {
      const stars = Math.floor(Number($('#tuIn').value));
      if (!(stars >= 1 && stars <= TOPUP_MAX)) return;
      unlockAudio();
      el.disabled = true;
      try {
        const r = await api('POST', '/topup/stars', { stars });
        if (r.dev) { await api('POST', '/topup/dev', { id: r.id }); await topupFinish(r.id); return; }
        if (tg && tg.openInvoice) {
          tg.openInvoice(r.link, (st) => {
            if (st === 'paid') topupFinish(r.id).catch((e) => toast(e.message, true));
            else if (st === 'failed') toast('Платёж не прошёл. Попробуйте ещё раз', true);
            else if (st === 'cancelled') toast('Оплата отменена');
          });
        } else openTelegram(r.link);
      } finally { el.disabled = false; }
    }),

    'redeem-go': guard(async (el) => {
      const input = $('#rdIn');
      const code = (input.value || '').trim();
      if (!code) { input.classList.remove('shake'); void input.offsetWidth; input.classList.add('shake'); return; }
      unlockAudio();
      el.disabled = true;
      try {
        const prev = (S.me && S.me.balance) || 0;
        const r = await api('POST', '/promo/redeem', { code });
        S.me.balance = r.balance;
        clearTimeout(toastTimer); $('#toast').classList.remove('show');
        openRedeemWin(r.added, prev, r.balance, r.code);
        if (S.view === 'profile') render();
      } catch (e) {
        input.classList.remove('shake'); void input.offsetWidth; input.classList.add('shake');
        throw e;
      } finally { el.disabled = false; }
    }),
    theme: (el) => { lsSet('cs_theme', el.dataset.id); applyTheme(); buzz(); pickUpdate(el); },
    cur: (el) => {
      lsSet('cs_cur', el.dataset.id); buzz(); pickUpdate(el);
      const n = $('#curNote'); if (n) n.textContent = curNote();
      render();
    },
    'anim-toggle': (el) => { lsSet('cs_anim', animOn() ? '0' : '1'); applyTheme(); buzz(); switchUpdate(el, animOn(), 'animSub', animSubText()); },
    'snow-toggle': (el) => { lsSet('cs_snow', snowPref() ? '0' : '1'); snowSync(); buzz(); switchUpdate(el, snowPref(), 'snowSub', snowSubText()); },

    // объявления (клиент)
    'ann-link': (el) => { buzz(); openTelegram(el.dataset.url); },
    'ann-close': (el) => {
      const a = (S.announcements || []).find((x) => x.id === Number(el.dataset.id)); if (!a) return;
      annHide(a); buzz();
      const box = el.closest('.ann-cur') || el.closest('.ann');
      if (box && box.classList.contains('ann-cur')) { box.classList.remove('open'); setTimeout(() => { box.remove(); const w = $('#ann'); if (w) w.dataset.sig = ''; renderAnn(); }, 520); }
      else if (box) { box.classList.add('gone'); setTimeout(() => box.remove(), 420); }
    },
    // объявления (админ)
    'ann-new': () => annForm(null),
    'ann-edit': (el) => annForm(S.admin.anns.find((x) => x.id === Number(el.dataset.id))),
    'ann-style': (el) => {
      const f = el.closest('form'); f.elements.style.value = el.dataset.id;
      f.querySelectorAll('.ann-st button').forEach((b) => b.classList.toggle('on', b === el)); buzz(); annPreview();
    },
    'ann-toggle': guard(async (el) => {
      const a = S.admin.anns.find((x) => x.id === Number(el.dataset.id));
      await api('PUT', `/admin/announcements/${a.id}`, { ...a, active: !a.active });
      await loadAdminTab(); render(); loadPublic();
    }),
    'ann-del': guard(async (el) => {
      const a = S.admin.anns.find((x) => x.id === Number(el.dataset.id));
      if (!(await confirmDlg('Удалить объявление?'))) return;
      await api('DELETE', `/admin/announcements/${a.id}`);
      await loadAdminTab(); render(); loadPublic();
    }),
    // админ: промокоды
    'promo-new': () => promoForm(null),
    'promo-edit': (el) => promoForm(S.admin.promos.find((x) => x.id === Number(el.dataset.id))),
    'promo-dice': () => { const i = $('form[data-form=promo] input[name=code]'); if (i) { i.value = 'COLD' + Math.random().toString(36).slice(2, 6).toUpperCase(); buzz(); } },
    'promo-toggle': guard(async (el) => {
      const p = S.admin.promos.find((x) => x.id === Number(el.dataset.id));
      await api('PUT', `/admin/promocodes/${p.id}`, { active: !p.active });
      await loadAdminTab(); render();
    }),
    'promo-del': guard(async (el) => {
      const p = S.admin.promos.find((x) => x.id === Number(el.dataset.id));
      if (!(await confirmDlg(`Удалить промокод ${p.code}?`))) return;
      await api('DELETE', `/admin/promocodes/${p.id}`);
      await loadAdminTab(); render();
    }),
    // админ: сделать услугу бесплатной / вернуть цену
    'svc-free': guard(async (el) => {
      const s = S.admin.services.find((x) => x.id === Number(el.dataset.id));
      buzz('medium');
      if (!s.free) { await api('PUT', `/admin/services/${s.id}`, { ...s, free: true }); toast('Услуга стала бесплатной 🎁'); }
      else if (s.paidPrice > 0) { await api('PUT', `/admin/services/${s.id}`, { ...s, free: false, price: s.paidPrice }); toast('Цена возвращена'); }
      else { serviceForm({ ...s, free: false }); toast('Укажите цену услуги'); return; }
      await refreshAdminServices();
    }),
    'bc-fill': (el) => bcSetText(BC_STARTERS[Number(el.dataset.i)][1]),
    'bc-tpl': (el) => { const t = S.admin.cfg.templates.find((x) => x.id === Number(el.dataset.id)); if (t) bcSetText(t.text); },
    'bc-aud': (el) => {
      const f = $('form[data-form=broadcast]'); if (!f) return;
      f.elements.audience.value = el.dataset.id;
      f.querySelectorAll('.bc-aud button').forEach((b) => b.classList.toggle('on', b === el));
      buzz();
    },
    'bc-test': guard(async () => {
      const f = $('form[data-form=broadcast]');
      const msg = String(f.elements.text.value || '').trim();
      if (!msg) return toast('Введите текст рассылки', true);
      await api('POST', '/admin/broadcast', { text: msg, test: true, shop: f.elements.shop.checked });
      buzz('medium'); toast('Тест отправлен вам в бот ✓');
    }),
    // новости
    'news-open': (el) => openNews(Number(el.dataset.id), el),
    'news-new': () => newsForm(null),
    'news-edit': (el) => newsForm(S.admin.news.find((n) => n.id === Number(el.dataset.id))),
    'news-toggle': guard(async (el) => {
      const n = S.admin.news.find((x) => x.id === Number(el.dataset.id));
      await api('PUT', `/admin/news/${n.id}`, { ...n, active: !n.active });
      await loadAdminTab(); render();
    }),
    'news-del': guard(async (el) => {
      const n = S.admin.news.find((x) => x.id === Number(el.dataset.id));
      if (!(await confirmDlg(`Удалить новость «${n.title}»?`))) return;
      await api('DELETE', `/admin/news/${n.id}`);
      await loadAdminTab(); render();
    }),
    'news-pick': () => { const f = $('#newsFile'); if (f) f.click(); },
    'ph-del': (el) => { newsImgs.splice(Number(el.dataset.i), 1); paintPhotos(); },
    'news-fmt': (el) => {
      const ta = $('form[data-form=news] textarea');
      let pos = ta.selectionStart || 0;
      const start = ta.value.lastIndexOf('\n', pos - 1) + 1;
      ta.value = ta.value.slice(0, start) + el.dataset.p + ta.value.slice(start);
      ta.focus(); ta.setSelectionRange(pos + el.dataset.p.length, pos + el.dataset.p.length);
    },

    'cat-new': () => { svcDraft = null; categoryForm(null); },
    'cat-cancel': () => { const d = svcDraft; svcDraft = null; serviceForm(d); },
    'cat-edit': (el) => categoryForm(S.cats.find((x) => x.id === Number(el.dataset.id))),
    'cat-del': guard(async (el) => {
      const c = S.cats.find((x) => x.id === Number(el.dataset.id));
      if (!(await confirmDlg(`Удалить вид услуги «${c.name}»?`))) return;
      await api('DELETE', `/admin/categories/${c.id}`);
      await refreshAdminServices();
    }),

    // шаблоны
    'tpl-new': () => templateForm(null),
    'tpl-edit': (el) => templateForm(S.admin.cfg.templates.find((t) => t.id === Number(el.dataset.id))),
    'tpl-del': guard(async (el) => {
      const t = S.admin.cfg.templates.find((x) => x.id === Number(el.dataset.id));
      if (!(await confirmDlg(`Удалить шаблон «${t.label}»?`))) return;
      await api('DELETE', `/admin/templates/${t.id}`);
      await refreshCfg();
    }),
  };

  document.addEventListener('click', (e) => {
    if (e.target.id === 'sheet') return closeSheet();
    const el = e.target.closest('[data-action]');
    if (!el) return;
    const fn = actions[el.dataset.action];
    if (fn) fn(el);
  });

  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.name && /^type\d$/.test(el.name)) syncBrow(el.form, Number(el.name.slice(4)));
    if (el.id === 'newsFile') {
      const files = [...el.files]; el.value = '';
      (async () => {
        for (const file of files) {
          if (newsImgs.length + phBusy >= 6) break;
          phBusy++; paintPhotos();
          try {
            const r = await api('POST', '/admin/upload', { data: await compressImage(file) });
            newsImgs.push(r.id);
          } catch (err) { toast(err.message, true); }
          phBusy--; paintPhotos();
        }
      })();
    }
    if (el.name === 'free' && el.form && el.form.elements.price) {
      const pr = el.form.elements.price;
      if (el.checked) { if (Number(pr.value) > 0) pr.dataset.paid = pr.value; pr.value = ''; pr.disabled = true; pr.required = false; }
      else { pr.disabled = false; pr.required = true; pr.value = pr.dataset.paid || ''; pr.focus(); }
    }
    if (el.name === 'categoryId' && el.value === '__new') {
      const f = new FormData(el.form), sid = el.form.dataset.id;
      svcDraft = {
        ...(sid ? { id: Number(sid) } : {}), emoji: f.get('emoji'), title: f.get('title'), categoryId: S.cats[0] && S.cats[0].id,
        price: f.get('price'), free: f.get('free') === 'on', paidPrice: el.form.elements.price.dataset.paid, days: f.get('days'), description: f.get('description'),
        features: String(f.get('features') || '').split('\n').map((x) => x.trim()).filter(Boolean),
        priceFrom: f.get('priceFrom') === 'on', popular: f.get('popular') === 'on', active: f.get('active') === 'on',
      };
      categoryForm(null);
    }
  });

  document.addEventListener('input', (e) => {
    if (e.target.closest && e.target.closest('form[data-form=ann]')) annPreview();
    if (e.target.id === 'tuIn') topupPreview();
    if (e.target.dataset && e.target.dataset.input === 'bc-text') { const n = $('#bcLen'); if (n) n.textContent = e.target.value.length; }
    if (e.target.dataset && e.target.dataset.input === 'users-q') {
      S.admin.usersQ = e.target.value;
      $('#ulist').innerHTML = usersList();
    }
  });

  document.addEventListener('submit', guard(async (e) => {
    const form = e.target.closest('[data-form]');
    if (!form) return;
    e.preventDefault();
    const kind = form.dataset.form;
    const f = new FormData(form);
    const id = form.dataset.id;

    if (kind === 'chat') {
      const input = form.elements.text;
      const msg = input.value.trim();
      if (!msg) return;
      input.value = '';
      buzz();
      if (S.view === 'support') await sendClient(msg); else await sendAdmin(msg);
    }

    if (kind === 'buttons') {
      const buttons = [];
      for (let i = 0; i < 4; i++) {
        const label = String(f.get('label' + i) || '').trim();
        if (!label) continue;
        const type = f.get('type' + i);
        buttons.push({ label, color: f.get('color' + i), type, value: type === 'link' ? f.get('link' + i) : type === 'service' ? f.get('svc' + i) : '' });
      }
      if (!buttons.length) return toast('Добавьте хотя бы одну кнопку', true);
      await sendAdmin(String(f.get('text')).trim(), buttons);
      closeSheet(); buzz('medium');
    }

    if (kind === 'service') {
      const body = {
        emoji: f.get('emoji'), title: f.get('title'), categoryId: Number(f.get('categoryId')),
        free: f.get('free') === 'on', price: Number(f.get('price') || 0), paidPrice: Number(form.elements.price.dataset.paid || 0),
        priceFrom: f.get('priceFrom') === 'on', days: f.get('days'),
        description: f.get('description'),
        features: String(f.get('features') || '').split('\n').map((x) => x.trim()).filter(Boolean),
        popular: f.get('popular') === 'on', active: f.get('active') === 'on',
      };
      await api(id ? 'PUT' : 'POST', id ? `/admin/services/${id}` : '/admin/services', body);
      closeSheet();
      toast(id ? 'Услуга обновлена' : 'Услуга добавлена ✓');
      await refreshAdminServices();
    }

    if (kind === 'news') {
      if (phBusy) return toast('Подождите, фото ещё загружаются', true);
      const body = { title: f.get('title'), text: f.get('text'), images: newsImgs, pinned: f.get('pinned') === 'on', active: f.get('active') === 'on' };
      await api(id ? 'PUT' : 'POST', id ? `/admin/news/${id}` : '/admin/news', body);
      closeSheet(); toast(id ? 'Новость обновлена' : 'Новость опубликована ✓');
      await loadAdminTab(); render();
    }

    if (kind === 'ann') {
      const body = { title: f.get('title'), text: f.get('text'), style: f.get('style'), placement: f.get('placement'), emoji: f.get('emoji'), link: f.get('link'), linkLabel: f.get('linkLabel'), until: f.get('until') || '', dismissible: f.get('dismissible') === 'on', active: f.get('active') === 'on' };
      await api(id ? 'PUT' : 'POST', id ? `/admin/announcements/${id}` : '/admin/announcements', body);
      closeSheet(); toast(id ? 'Объявление обновлено' : 'Объявление опубликовано ✓');
      await loadAdminTab(); render(); loadPublic();
      return;
    }

    if (kind === 'promo') {
      const body = { code: f.get('code'), type: f.get('type'), value: Number(f.get('value')), maxUses: Number(f.get('maxUses') || 0), expires: f.get('expires') || '', oncePerUser: f.get('oncePerUser') === 'on', active: f.get('active') === 'on' };
      await api(id ? 'PUT' : 'POST', id ? `/admin/promocodes/${id}` : '/admin/promocodes', body);
      closeSheet(); toast(id ? 'Промокод обновлён' : 'Промокод создан ✓');
      await loadAdminTab(); render();
    }

    if (kind === 'category') {
      const body = { emoji: f.get('emoji'), name: f.get('name') };
      const r = await api(id ? 'PUT' : 'POST', id ? `/admin/categories/${id}` : '/admin/categories', body);
      toast(id ? 'Вид услуги обновлён' : 'Вид услуги добавлен ✓');
      await refreshAdminServices();
      if (svcDraft) { const d = svcDraft; svcDraft = null; d.categoryId = r.category.id; serviceForm(d); } else closeSheet();
    }

    if (kind === 'template') {
      const body = { label: f.get('label'), color: f.get('color'), text: f.get('text') };
      await api(id ? 'PUT' : 'POST', id ? `/admin/templates/${id}` : '/admin/templates', body);
      closeSheet(); toast('Шаблон сохранён');
      await refreshCfg();
    }

    if (kind === 'ordnote') {
      const o = S.admin.orders.find((x) => x.id === Number(id));
      Object.assign(o, (await api('PATCH', `/admin/orders/${id}`, { adminNote: f.get('note') })).order);
      closeSheet(); toast('Заметка сохранена'); render();
    }

    if (kind === 'settings') {
      await api('PUT', '/admin/settings', {
        contact: f.get('contact'), banner: f.get('banner'), info: f.get('info'), faq: f.get('faq'), welcome: f.get('welcome'),
        rates: { rub: f.get('rateRub'), stars: f.get('rateStars') },
        promo: { enabled: f.get('promoOn') === 'on', percent: f.get('percent'), start: f.get('pstart'), end: addDay(f.get('pend'), 1), snow: f.get('snow') === 'on' },
      });
      toast('Настройки сохранены ✓');
      await loadPublic(); await refreshCfg();
    }

    if (kind === 'broadcast') {
      const msg = String(f.get('text') || '').trim();
      if (!msg) return toast('Введите текст рассылки', true);
      const aud = f.get('audience') || 'all';
      const n = (S.admin.cfg.audiences || {})[aud];
      if (!(await confirmDlg(`Отправить рассылку${n != null ? ` (${n} ${plural(n, ['получатель', 'получателя', 'получателей'])})` : ''}? Отменить будет нельзя.`))) return;
      const r = await api('POST', '/admin/broadcast', { text: msg, audience: aud, shop: f.get('shop') === 'on' });
      toast(`Рассылка запущена: ${r.broadcast.total} получ.`);
      form.reset();
      await refreshCfg();
    }
  }));

  // На телефоне клавиатура перекрывает нижнюю панель — прячем её, пока вводим сообщение.
  // Возврат панели — с задержкой, и кнопка «Отправить» не снимает фокус с поля: иначе вёрстка сдвигается и нажатие промахивается.
  let kbTimer;
  document.addEventListener('focusin', (e) => { if (e.target.matches('.chatbar input')) { clearTimeout(kbTimer); document.body.classList.add('kb'); } });
  document.addEventListener('focusout', () => {
    clearTimeout(kbTimer);
    kbTimer = setTimeout(() => { const a = document.activeElement; if (!(a && a.matches && a.matches('.chatbar input'))) document.body.classList.remove('kb'); }, 220);
  });
  document.addEventListener('mousedown', (e) => { if (e.target.closest('.chatbar form button')) e.preventDefault(); });

  if (tg && tg.BackButton) tg.BackButton.onClick(back);

  // ───────── фоновое обновление ─────────
  setInterval(async () => {
    if (document.hidden) return;
    const prev = JSON.stringify(S.counters);
    await loadCounters();
    const changed = JSON.stringify(S.counters) !== prev;
    if (changed) renderNav();
    try {
      if (S.view === 'support') {
        const m = (await api('GET', '/support')).messages;
        if (m.length !== S.messages.length) { S.messages = m; paintMsgs(m, 'user'); }
      } else if (S.view === 'admin' && S.admin.chatUid) {
        const r = await api('GET', `/admin/chats/${S.admin.chatUid}`);
        if (r.messages.length !== S.admin.messages.length) { S.admin.messages = r.messages; paintMsgs(r.messages, 'admin'); }
      } else if (S.view === 'admin' && changed && ['overview', 'orders', 'chats'].includes(S.admin.tab)) {
        await loadAdminTab(); render();
      }
    } catch (_) { /* следующая попытка через 5 с */ }
  }, 5000);

  // волна от касания: один лёгкий элемент, без постоянных слушателей на каждой кнопке
  document.addEventListener('pointerdown', (e) => {
    const root = document.documentElement;
    if (root.classList.contains('noanim') || root.classList.contains('lite')) return;
    const t = e.target.closest && e.target.closest('.btn, .row, .qbtn');
    if (!t || t.disabled) return;
    const r = t.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2;
    const el = document.createElement('i');
    el.className = 'rip';
    el.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
    t.appendChild(el);
    setTimeout(() => el.remove(), 650);
  }, { passive: true });

  // ───────── объявления ─────────
  const ANN_META = { info: ['ℹ️', 'Информация'], warning: ['⚠️', 'Важно'], danger: ['❗', 'Внимание'], success: ['✅', 'Хорошие новости'], promo: ['📢', 'Новость'], gift: ['🎁', 'Подарок'] };
  const annKey = (a) => `cs_ann_${a.id}_${a.v}`;
  const annHidden = (a) => { try { return localStorage.getItem(annKey(a)) === '1'; } catch (_) { return false; } };
  const annHide = (a) => { try { localStorage.setItem(annKey(a), '1'); } catch (_) { /* без хранилища */ } };
  function annHtml(a, cls = '') {
    const ico = a.emoji || (ANN_META[a.style] || ANN_META.info)[0];
    return `<div class="ann a-${a.style} ${cls}" data-ann="${a.id}"><i class="ann-glow"></i><i class="ann-shine"></i>
      <div class="ann-ico">${esc(ico)}</div>
      <div class="ann-tx">${a.title ? `<b>${esc(a.title)}</b>` : ''}${a.text ? `<span>${esc(a.text)}</span>` : ''}${a.link ? `<a class="ann-link" data-action="ann-link" data-url="${esc(a.link)}">${esc(a.linkLabel || 'Подробнее')} →</a>` : ''}</div>
      ${a.dismissible ? `<button class="ann-x" data-action="ann-close" data-id="${a.id}" aria-label="Закрыть">${svg('x')}</button>` : ''}</div>`;
  }
  const annList = (place) => (S.announcements || []).filter((a) => a.placement === place && !(a.dismissible && annHidden(a)));
  // шторка сверху: раскрывается плавно, как занавес
  function renderAnn() {
    const el = $('#ann'); if (!el) return;
    const list = annList('top');
    const sig = list.map((a) => a.id + ':' + a.v).join(',');
    if (el.dataset.sig === sig) return;
    el.dataset.sig = sig;
    el.innerHTML = list.map((a) => `<div class="ann-cur" data-cur="${a.id}"><div>${annHtml(a)}</div></div>`).join('');
    requestAnimationFrame(() => requestAnimationFrame(() => el.querySelectorAll('.ann-cur').forEach((c, i) => setTimeout(() => c.classList.add('open'), 80 + i * 120))));
  }
  const annHome = () => annList('home').map((a) => annHtml(a, 'home')).join('');
  let popupShown = false;
  function maybePopup() {
    if (popupShown || !S.announcements) return;
    const a = annList('popup').find((x) => !annHidden(x));
    if (!a) return;
    popupShown = true;
    annHide(a);
    const ico = a.emoji || (ANN_META[a.style] || ANN_META.info)[0];
    setTimeout(() => {
      if (!$('#sheet').hidden) return;
      buzz('medium');
      openSheet(`<div class="ann-pop a-${a.style}"><div class="ann-pop-ico"><i></i><i></i>${esc(ico)}</div>
        ${a.title ? `<h2>${esc(a.title)}</h2>` : ''}${a.text ? `<p>${esc(a.text)}</p>` : ''}
        <div class="stack">${a.link ? `<button class="btn buy" data-action="ann-link" data-url="${esc(a.link)}">${esc(a.linkLabel || 'Подробнее')}</button>` : ''}<button class="btn ${a.link ? 'ghost' : 'buy'}" data-action="close">Понятно</button></div></div>`, false, 'fx');
    }, 900);
  }

  // ───────── зимняя акция: баннер, отсчёт, снег ─────────
  const promo = () => (S.settings && S.settings.promo) || { phase: 'off' };
  const nowMs = () => Date.now() + (S.tOff || 0);
  function promoPhase() {
    const p = promo();
    if (p.phase === 'off') return 'off';
    const n = nowMs();
    return n < p.start ? 'before' : n < p.end ? 'active' : 'off';
  }
  const ruDay = (ts) => new Date(ts).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', timeZone: 'Europe/Moscow' });
  const addDay = (str, n) => (/^\d{4}-\d{2}-\d{2}$/.test(str || '') ? new Date(Date.parse(`${str}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10) : '');
  const snowPref = () => { try { return localStorage.getItem('cs_snow') !== '0'; } catch (_) { return true; } };
  const pad2 = (n) => String(n).padStart(2, '0');

  // сосульки под баннером
  const ICICLES = (() => {
    const lens = [10, 20, 8, 24, 13, 18, 7, 22, 12, 16, 9, 21], n = 24, W = 480;
    let d = 'M0 0';
    for (let i = 0; i < n; i++) {
      const x0 = (i * W) / n, x1 = ((i + 1) * W) / n;
      d += ` L${(x0 + x1) / 2} ${lens[i % lens.length]} L${x1} 0`;
    }
    return `<svg class="ice" viewBox="0 0 ${W} 26" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="icg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d4ecff"/><stop offset="1" stop-color="#9fd3ff" stop-opacity=".5"/></linearGradient></defs><path d="${d}Z" fill="url(#icg)"/></svg>`;
  })();

  let shownPhase = 'off';
  // фон баннера: северное сияние и падающие снежинки (только transform/opacity — без нагрузки на процессор)
  const PR_FX = '<i class="pr-aur"></i>' + [8, 22, 38, 54, 70, 86].map((x, i) => `<i class="pr-flk" data-noicon style="--x:${x}%;--d:${(i * 0.9).toFixed(1)}s;--s:${i % 2 ? 9 : 12}px">❄</i>`).join('');
  const daysLeft = (p) => { const n = Math.ceil((p.end - nowMs()) / 864e5); return n > 0 && n <= 120 ? `осталось ${n} ${plural(n, ['день', 'дня', 'дней'])}` : ''; };
  function applyPromo() {
    const el = $('#promo'), p = promo(), ph = promoPhase();
    document.documentElement.classList.toggle('winter', ph !== 'off');
    if (!el) return;
    if (ph === 'off') { el.hidden = true; el.innerHTML = ''; }
    else {
      el.hidden = false;
      el.innerHTML = ph === 'before'
        ? `<div class="pr">${PR_FX}<b>Зимняя скидка ${p.percent}% начнётся ${ruDay(p.start)}</b>
            <div class="pr-cdw"><div class="pr-cd" id="prCd">${['дн', 'час', 'мин', 'сек'].map((l, i) => `${i ? '<u class="cd-sep"></u>' : ''}<span class="cd${i === 3 ? ' sec' : ''}"><div class="cd-n"><b>${i ? '00' : '0'}</b></div><small>${l}</small></span>`).join('')}</div></div></div>${ICICLES}`
        : `<div class="pr act">${PR_FX}<div class="pr-badge"><span>−${p.percent}%</span></div><div class="pr-txt"><b>На все товары скидка</b><em>Акция до ${ruDay(p.end - 36e5)}${daysLeft(p) ? ' · ' + daysLeft(p) : ''}</em></div></div>${ICICLES}`;
    }
    shownPhase = ph;
    tickPromo();
    snowSync();
  }

  // плавная смена цифры: старая уезжает вверх и тает, новая выезжает снизу
  function rollDigit(box, val) {
    const cur = box.querySelector('b:not(.out)');
    if (!cur || cur.textContent === val) return;
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || document.hidden) { cur.textContent = val; return; }
    box.querySelectorAll('b.out').forEach((n) => n.remove());
    const nb = document.createElement('b');
    nb.textContent = val; nb.className = 'in';
    cur.classList.add('out');
    box.appendChild(nb);
    setTimeout(() => { cur.remove(); nb.classList.remove('in'); }, 460);
  }

  let reloading = false;
  async function tickPromo() {
    const ph = promoPhase(), p = promo();
    if (ph === 'before') {
      const cells = document.querySelectorAll('#prCd .cd-n');
      if (cells.length === 4) {
        const s = Math.max(0, Math.floor((p.start - nowMs()) / 1000));
        const v = [Math.floor(s / 86400), pad2(Math.floor((s % 86400) / 3600)), pad2(Math.floor((s % 3600) / 60)), pad2(s % 60)];
        cells.forEach((box, i) => rollDigit(box, String(v[i])));
      }
    }
    // смена фазы (акция началась или закончилась): подтягиваем свежие цены
    if (ph !== shownPhase && !reloading) {
      reloading = true;
      try { await loadPublic(); if (!['support', 'admin'].includes(S.view)) render(); } catch (_) { /* повторим на следующем тике */ }
      reloading = false;
    }
  }
  setInterval(tickPromo, 1000);
  window.addEventListener('scroll', () => { const el = $('#promo'); if (el) el.classList.toggle('min', window.scrollY > 30); }, { passive: true });

  // снег: лёгкий canvas, останавливается на скрытой вкладке
  const snow = { on: false, raf: 0, fl: [], last: 0 };
  const snowAllowed = () => promoPhase() === 'active' && promo().snow && snowPref() && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  function snowSize() {
    const cv = $('#snow'), dpr = 1; // снег мелкий: хватает одного пикселя на пиксель, зато вдвое меньше работы
    cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr);
    snow.dpr = dpr;
  }
  function snowLoop(t) {
    if (!snow.on) return;
    const cv = $('#snow'), ctx = cv.getContext('2d'), dt = Math.min(0.05, (t - (snow.last || t)) / 1000);
    snow.last = t;
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = '#fff';
    for (const f of snow.fl) {
      f.y += f.vy * dt; f.ph += f.sp * dt; f.x += Math.sin(f.ph) * f.dr * dt;
      if (f.y > innerHeight + 10) { f.y = -10; f.x = Math.random() * innerWidth; }
      if (f.x < -10) f.x = innerWidth + 10; else if (f.x > innerWidth + 10) f.x = -10;
      ctx.globalAlpha = f.a;
      ctx.beginPath(); ctx.arc(f.x * snow.dpr, f.y * snow.dpr, f.r * snow.dpr, 0, 6.2832); ctx.fill();
    }
    snow.raf = requestAnimationFrame(snowLoop);
  }
  function snowStart() {
    if (snow.on) return;
    const cv = $('#snow'); if (!cv) return;
    snow.on = true; cv.hidden = false; snowSize();
    const lite = document.documentElement.classList.contains('lite'), n = Math.max(24, Math.min(lite ? 32 : 56, Math.round(innerWidth / 7)));
    snow.fl = Array.from({ length: n }, () => {
      const big = Math.random() < 0.22;
      return { x: Math.random() * innerWidth, y: Math.random() * innerHeight, r: big ? 2.4 + Math.random() * 1.8 : 0.9 + Math.random() * 1.4,
        vy: big ? 38 + Math.random() * 30 : 20 + Math.random() * 28, dr: 10 + Math.random() * 22, ph: Math.random() * 6.28, sp: 0.6 + Math.random() * 1.2, a: big ? 0.85 : 0.5 + Math.random() * 0.4 };
    });
    snow.last = 0; snow.raf = requestAnimationFrame(snowLoop);
  }
  function snowStop() {
    snow.on = false; cancelAnimationFrame(snow.raf);
    const cv = $('#snow'); if (cv) { cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); cv.hidden = true; }
  }
  function snowSync() { if (snowAllowed()) snowStart(); else snowStop(); }
  window.addEventListener('resize', () => { if (snow.on) snowSize(); });
  document.addEventListener('visibilitychange', () => {
    if (!snow.on) return;
    if (document.hidden) cancelAnimationFrame(snow.raf); else { snow.last = 0; snow.raf = requestAnimationFrame(snowLoop); }
  });

  // ───────── заставка: снег и плавное скрытие ─────────
  const splash = $('#splash');
  if (splash) {
    for (const layer of ['back', 'front']) {
      const box = document.createElement('div');
      box.className = `sp-snow ${layer}`;
      const n = layer === 'back' ? 26 : 12;
      for (let i = 0; i < n; i++) {
        const f = document.createElement('i');
        const size = layer === 'back' ? 1.5 + Math.random() * 3 : 4 + Math.random() * 7;
        f.style.cssText = `left:${Math.random() * 100}%;width:${size}px;height:${size}px;`
          + `animation-duration:${(layer === 'back' ? 7 : 5) + Math.random() * 6}s;animation-delay:${-Math.random() * 12}s;`
          + `--dx:${(Math.random() - 0.5) * 60}px;opacity:${layer === 'back' ? 0.35 + Math.random() * 0.4 : 0.5}`;
        box.appendChild(f);
      }
      layer === 'back' ? splash.prepend(box) : splash.appendChild(box);
    }
  }
  const hideSplash = () => {
    if (!splash) return;
    setTimeout(() => {
      splash.classList.add('out');
      setTimeout(() => splash.remove(), 700);
    }, Math.max(0, 1500 - performance.now())); // даём заставке отыграть хотя бы пару секунд
  };

  // ───────── старт ─────────
  (async () => {
    try {
      await loadPublic();
      await loadCounters();
      render();
    } catch (e) {
      $('#view').innerHTML = `<div class="empty">${esc(e.message)}</div>`;
    }
    hideSplash();
  })();
})();
