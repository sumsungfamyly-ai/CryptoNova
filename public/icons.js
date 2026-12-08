// Набор иконок вместо стандартных эмодзи: двухцветные градиентные SVG.
// Любой известный эмодзи в интерфейсе (включая названия услуг и видов) автоматически заменяется на иконку;
// неизвестные остаются как есть.
(() => {
  const G = { // градиенты: id → [светлый, тёмный]
    b: ['#7fd0ff', '#3b6dff'], c: ['#7ff3ff', '#1fa8e8'], r: ['#ff9a8a', '#f0364f'], g: ['#8affc0', '#1fbf6b'],
    o: ['#ffd27a', '#ff7a1a'], p: ['#d6a6ff', '#7a4dff'], y: ['#fff08a', '#ffb81f'], k: ['#ff9ccb', '#e83e8c'], w: ['#ffffff', '#aab8d4'],
  };
  const defs = Object.entries(G).map(([k, [a, z]]) => `<linearGradient id="ig-${k}" gradientUnits="userSpaceOnUse" x1="3" y1="2" x2="21" y2="22"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${z}"/></linearGradient>`).join('');
  // [градиент, тело иконки]; stroke и fill задаются классами: .s — контур, .f — полупрозрачная заливка, .d — сплошная
  const I = {
    bot: ['b', '<rect class="s f" x="4.5" y="8" width="15" height="11" rx="3.5"/><path class="s" d="M12 4.2V8"/><circle class="d" cx="12" cy="3.6" r="1.3"/><circle class="d" cx="9" cy="13" r="1.3"/><circle class="d" cx="15" cy="13" r="1.3"/><path class="s" d="M9.5 16.2h5M2.8 12.5v3M21.2 12.5v3"/>'],
    globe: ['c', '<circle class="s f" cx="12" cy="12" r="9"/><ellipse class="s" cx="12" cy="12" rx="3.8" ry="9"/><path class="s" d="M3.3 9.5h17.4M3.3 14.5h17.4"/>'],
    palette: ['p', '<path class="s f" d="M12 3a9 9 0 1 0 0 18c1.4 0 2-1 1.6-2.1-.5-1.3.3-2.4 1.6-2.4H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3z"/><circle class="d" cx="7.8" cy="11.2" r="1.2"/><circle class="d" cx="10.4" cy="7.4" r="1.2"/><circle class="d" cx="15" cy="7.8" r="1.2"/>'],
    phone: ['b', '<rect class="s f" x="6.5" y="2.8" width="11" height="18.4" rx="3"/><path class="s" d="M10.5 5.6h3"/><circle class="d" cx="12" cy="18.2" r="1"/>'],
    cart: ['o', '<path class="s f" d="M3 4h2.4l2 10.2h10l1.8-7.4H6.3"/><circle class="d" cx="9" cy="19" r="1.6"/><circle class="d" cx="16.6" cy="19" r="1.6"/>'],
    card: ['g', '<rect class="s f" x="2.8" y="5.5" width="18.4" height="13" rx="3"/><path class="s" d="M2.8 10h18.4M6.5 15h4"/>'],
    folder: ['y', '<path class="s f" d="M3 7.5A2.5 2.5 0 0 1 5.5 5h3.6l2 2.2h7.4A2.5 2.5 0 0 1 21 9.7v7.8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z"/>'],
    bag: ['k', '<path class="s f" d="M5 8h14l-1 11.2a1.8 1.8 0 0 1-1.8 1.6H7.8A1.8 1.8 0 0 1 6 19.2z"/><path class="s" d="M9 10.5V7a3 3 0 0 1 6 0v3.5"/>'],
    image: ['c', '<rect class="s f" x="3" y="4.5" width="18" height="15" rx="3"/><circle class="d" cx="8.5" cy="9.5" r="1.6"/><path class="s" d="M3.5 17l5-4.5 4 3.5 3-2.5 5 4"/>'],
    id: ['b', '<rect class="s f" x="2.8" y="5" width="18.4" height="14" rx="3"/><circle class="s" cx="8.5" cy="11" r="2"/><path class="s" d="M5.6 16c.6-1.6 1.7-2.3 2.9-2.3s2.3.7 2.9 2.3M14 10h4.5M14 13.5h3"/>'],
    puzzle: ['p', '<path class="s f" d="M4 9h3.2a2 2 0 1 1 3.6 0H14v3.2a2 2 0 1 1 0 3.6V19H4z M14 9h6v10h-6v-3.2a2 2 0 1 0 0-3.6z"/>'],
    warn: ['y', '<path class="s f" d="M12 3.6l9.2 16H2.8z"/><path class="s" d="M12 10v4.4"/><circle class="d" cx="12" cy="17" r="1"/>'],
    star: ['y', '<path style="fill:url(#ig-y);stroke:#ff9d1f;stroke-width:1.6;stroke-linejoin:round" d="M12.00 2.70 L14.70 8.98 L21.51 9.61 L16.37 14.12 L17.88 20.79 L12.00 17.30 L6.12 20.79 L7.63 14.12 L2.49 9.61 L9.30 8.98Z"/><path style="fill:#ff8a00;fill-opacity:.28;stroke:none" d="M12 12.7 L12.00 2.70 L14.70 8.98ZM12 12.7 L21.51 9.61 L16.37 14.12ZM12 12.7 L17.88 20.79 L12.00 17.30ZM12 12.7 L6.12 20.79 L7.63 14.12ZM12 12.7 L2.49 9.61 L9.30 8.98Z"/><path style="fill:#fff;fill-opacity:.55;stroke:none" d="M12 12.7 L12.00 2.70 L9.30 8.98Z"/>'],
    ticket: ['o', '<path class="s f" d="M3 8.5A2 2 0 0 1 5 6.5h14a2 2 0 0 1 2 2v1.7a1.9 1.9 0 0 0 0 3.6v1.7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1.7a1.9 1.9 0 0 0 0-3.6z"/><path class="s" d="M14.5 7v1.5m0 2.5v2m0 2.5V17"/>'],
    chat: ['b', '<path class="s f" d="M4 6.5A3 3 0 0 1 7 3.5h10a3 3 0 0 1 3 3v6.5a3 3 0 0 1-3 3h-5.5L7 20v-4H7a3 3 0 0 1-3-3z"/><path class="s" d="M8.5 8.5h7M8.5 11.5h4.5"/>'],
    news: ['c', '<path class="s f" d="M5 4.5h11a1.5 1.5 0 0 1 1.5 1.5v13.5H6.5A2.5 2.5 0 0 1 4 17V6a1.5 1.5 0 0 1 1-1.5z"/><path class="s" d="M17.5 8.5H20v8.5a2.5 2.5 0 0 1-2.5 2.5M7.5 8h6M7.5 11h6M7.5 14h3.5"/>'],
    pin: ['r', '<path class="s f" d="M9 3.5h6l-.8 5 3 3.2v1.3h-5.2V20h-2V13H5.800v-1.300l3-3.200z"/>'],
    note: ['o', '<path class="s f" d="M5 3.8h10l4 4V20H5z"/><path class="s" d="M15 3.8v4h4M8.5 12h7M8.5 15.5h5"/>'],
    check: ['g', '<circle class="s f" cx="12" cy="12" r="9"/><path class="s" d="M7.8 12.4l3 3 5.6-6.2"/>'],
    cross: ['r', '<circle class="s f" cx="12" cy="12" r="9"/><path class="s" d="M8.6 8.6l6.8 6.8M15.4 8.6l-6.8 6.8"/>'],
    coin: ['y', '<circle class="s f" cx="12" cy="12" r="9"/><path class="s" d="M14.6 9.6c-.5-1-1.5-1.6-2.6-1.6-1.4 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1.1 2-2.5 2c-1.100 0-2.100-.6-2.600-1.600M12 6.400V8M12 16v1.600"/>'],
    receipt: ['c', '<path class="s f" d="M5.5 3.5h13V20l-2.2-1.500L14 20l-2-1.500L10 20l-2.300-1.500L5.500 20z"/><path class="s" d="M9 8.500h6M9 12h6"/>'],
    fire: ['o', '<path class="s f" d="M12 3c.6 3.200 4.800 5 4.800 10a4.800 4.800 0 0 1-9.600 0c0-2 .9-3.200 1.800-4 .2 1.300.8 2 1.600 2.300C10.100 8.600 10.600 5.500 12 3z"/><path class="s" d="M12 20c-1.300 0-2.200-.9-2.200-2.200 0-1.200 1-2 2.200-3.300 1.200 1.300 2.200 2.100 2.200 3.300 0 1.300-.9 2.200-2.200 2.200z"/>'],
    sparkle: ['y', '<path class="s f" d="M10.500 4l1.800 5.200L17.500 11l-5.200 1.800L10.500 18l-1.800-5.200L3.500 11l5.200-1.800z"/><path class="s" d="M18 3.500v4M16 5.500h4M18.500 15v3.500M16.800 16.800h3.400"/>'],
    gear: ['w', '<circle class="s f" cx="12" cy="12" r="3.200"/><path class="s" d="M12 2.800v2.700M12 18.500v2.700M2.800 12h2.700M18.500 12h2.700M5.500 5.500l1.900 1.900M16.600 16.600l1.900 1.900M18.500 5.500l-1.900 1.900M7.400 16.600l-1.900 1.900"/><circle class="s" cx="12" cy="12" r="6.600"/>'],
    moon: ['p', '<path class="s f" d="M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500z"/>'],
    sun: ['y', '<circle class="s f" cx="12" cy="12" r="4.200"/><path class="s" d="M12 2.500v2.300M12 19.200v2.300M2.500 12h2.300M19.200 12h2.300M5.300 5.300l1.600 1.600M17.100 17.100l1.600 1.600M18.700 5.300l-1.600 1.600M6.900 17.100l-1.600 1.600"/>'],
    snow: ['c', '<path class="s" d="M12 2.800v18.400M4 7.400l16 9.200M4 16.600l16-9.200"/><path class="s" d="M9.800 4.600L12 6.800l2.200-2.200M9.800 19.400L12 17.200l2.200 2.200M4.500 10.800l3-.8-.8-3M19.500 13.200l-3 .8.800 3M4.500 13.200l3 .8-.8 3M19.500 10.800l-3-.8.800-3"/>'],
    diamond: ['b', '<path class="s f" d="M12 2.800l9.200 9.200-9.200 9.200L2.800 12z"/><path class="s" d="M12 7.500l4.500 4.500-4.500 4.500L7.500 12z"/>'],
    bolt: ['y', '<path class="s f" d="M13.500 2.800L5 13.500h6l-1 7.700 8.500-10.800h-6z"/>'],
    exchange: ['g', '<path class="s" d="M4 8h14M14.500 4.500L18 8l-3.500 3.500M20 16H6M9.500 12.500L6 16l3.500 3.500"/>'],
    users: ['b', '<circle class="s f" cx="9" cy="8.500" r="3.200"/><path class="s f" d="M3 19.500c.4-3.300 2.800-5 6-5s5.600 1.700 6 5z"/><circle class="s" cx="17" cy="9" r="2.500"/><path class="s" d="M17.500 14.200c2 .2 3.200 1.700 3.500 4.300"/>'],
    ban: ['r', '<circle class="s f" cx="12" cy="12" r="9"/><path class="s" d="M5.600 5.600l12.800 12.800"/>'],
    gift: ['k', '<rect class="s f" x="3.500" y="8.500" width="17" height="4" rx="1.200"/><path class="s f" d="M5 12.500h14V20H5z"/><path class="s" d="M12 8.500V20M12 8.500C10 8.500 8 7.600 8 6a2 2 0 0 1 4 0M12 8.500c2 0 4-.9 4-2.500a2 2 0 0 0-4 0"/>'],
    dice: ['p', '<rect class="s f" x="3.500" y="3.500" width="17" height="17" rx="4"/><circle class="d" cx="8.500" cy="8.500" r="1.300"/><circle class="d" cx="15.500" cy="8.500" r="1.300"/><circle class="d" cx="12" cy="12" r="1.300"/><circle class="d" cx="8.500" cy="15.500" r="1.300"/><circle class="d" cx="15.500" cy="15.500" r="1.300"/>'],
    hand: ['o', '<path class="s f" d="M8 12V6.500a1.300 1.300 0 0 1 2.600 0V11m0-5.500V4.500a1.300 1.300 0 0 1 2.600 0V11m0-5a1.300 1.300 0 0 1 2.600 0V12m0-4.500a1.300 1.300 0 0 1 2.600 0V14a7 7 0 0 1-7 7h-.5a6 6 0 0 1-5-2.700L3.700 14.500a1.400 1.400 0 0 1 2.300-1.600L8 15.500"/>'],
    mega: ['r', '<path class="s f" d="M3.500 10v4a1 1 0 0 0 1 1H7l9.500 4.500V4.500L7 9H4.500a1 1 0 0 0-1 1z"/><path class="s" d="M19.500 9.500a4 4 0 0 1 0 5M7 15l1.200 5h2.600l-1-4.500"/>'],
    broom: ['y', '<path class="s" d="M14.500 3.500L10 11"/><path class="s f" d="M7.500 11h6.500l3 9H4.500z"/><path class="s" d="M8.500 15.500l-1 4.500M12 15.500l-.5 4.500"/>'],
    hourglass: ['o', '<path class="s f" d="M6.500 3.500h11M6.500 20.500h11M7.500 3.500c0 4 3 5 4.500 8.500-1.500 3.500-4.500 4.500-4.500 8.500M16.500 3.500c0 4-3 5-4.500 8.500 1.500 3.500 4.500 4.500 4.500 8.500z"/>'],
    box: ['o', '<path class="s f" d="M3.500 7.500L12 3l8.500 4.500v9L12 21l-8.500-4.500z"/><path class="s" d="M3.500 7.500L12 12l8.500-4.500M12 12v9M7.800 5.200l8.500 4.500"/>'],
    help: ['p', '<circle class="s f" cx="12" cy="12" r="9"/><path class="s" d="M9.500 9.500a2.600 2.600 0 1 1 3.800 2.300c-.8.500-1.300 1-1.300 2"/><circle class="d" cx="12" cy="16.800" r="1"/>'],
    pencil: ['o', '<path class="s f" d="M4 20l1-4.200L16.500 4.300a2 2 0 0 1 2.800 0l.4.4a2 2 0 0 1 0 2.800L8.200 19z"/><path class="s" d="M14.500 6.300l3.200 3.200"/>'],
    thumb: ['y', '<path class="s f" d="M3.500 10.500h3.800V20H3.500z"/><path class="s f" d="M7.300 10.500l3.500-7c1.600 0 2.600 1.200 2.200 2.800L12.500 9H18a2 2 0 0 1 2 2.400l-1.200 6.500A2.500 2.500 0 0 1 16.400 20H7.300"/>'],
    shield: ['g', '<path class="s f" d="M12 3l7.500 2.800v5.700c0 4.500-3 8-7.500 9.500-4.500-1.500-7.500-5-7.500-9.500V5.800z"/><path class="s" d="M8.800 12l2.200 2.200 4.200-4.400"/>'],
    user: ['b', '<circle class="s f" cx="12" cy="8.500" r="4"/><path class="s f" d="M4 20.500c.6-4.200 3.800-6.500 8-6.500s7.400 2.300 8 6.500z"/>'],
    film: ['p', '<rect class="s f" x="3" y="4.500" width="18" height="15" rx="3"/><path class="s" d="M7 4.500v15M17 4.500v15M3 9.500h4M3 14.500h4M17 9.500h4M17 14.500h4"/><path class="d" d="M10.500 9.500l4 2.500-4 2.500z"/>'],
    mountain: ['c', '<path class="s f" d="M2.800 19.500l6-10 4 6 2.500-3.500 5.900 7.500z"/><circle class="d" cx="17.500" cy="6.500" r="1.800"/>'],
    tag: ['o', '<path class="s f" d="M3.500 12.500V4.500a1 1 0 0 1 1-1h8l8 8-9 9z"/><circle class="d" cx="8" cy="8" r="1.500"/>'],
    mask: ['k', '<path class="s f" d="M4 5h16v7a8 8 0 0 1-16 0z"/><circle class="d" cx="9" cy="10.500" r="1.400"/><circle class="d" cx="15" cy="10.500" r="1.400"/><path class="s" d="M8.800 15.200c1.800 1.800 4.600 1.800 6.400 0"/>'],
    wand: ['p', '<path class="s" d="M4 20l11-11"/><path class="s f" d="M14 5l1.200 2.800L18 9l-2.800 1.200L14 13l-1.200-2.800L10 9l2.800-1.200z"/><path class="s" d="M19 14.500v3M17.500 16h3"/>'],
    layout: ['c', '<rect class="s f" x="3" y="3.500" width="18" height="17" rx="3"/><path class="s" d="M3 9h18M9.500 9v11.500"/>'],
    clap: ['y', '<rect class="s f" x="3.500" y="9" width="17" height="11" rx="2.500"/><path class="s f" d="M3.500 9l1.600-4.500 15 2.800-.5 1.700z"/><path class="s" d="M8 5.200l2.500 4M13 6.100l2.500 3.500"/>'],
    rocket: ['o', '<path class="s f" d="M12 2.800c3.500 2 5.500 5.500 5.500 9.700L15 15H9l-2.500-2.500c0-4.200 2-7.700 5.500-9.700z"/><circle class="s" cx="12" cy="9.500" r="1.800"/><path class="s" d="M9 15l-2 4 3.500-1M15 15l2 4-3.500-1"/>'],
    food: ['r', '<path class="s" d="M7 3v7a2 2 0 0 0 2 2v9M11 3v7a2 2 0 0 1-2 2M7 3v7"/><path class="s f" d="M17 3c-2.200 1.500-3 4-3 7h3v11V3z"/>'],
    camera: ['g', '<path class="s f" d="M3.500 8.500a2 2 0 0 1 2-2h2l1.500-2h6l1.500 2h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/><circle class="s" cx="12" cy="13" r="3.600"/>'],
    cap: ['b', '<path class="s f" d="M2.500 9.500L12 5l9.500 4.500L12 14z"/><path class="s" d="M6.500 11.500v4.500c0 1.500 2.500 2.800 5.500 2.800s5.500-1.300 5.500-2.800v-4.500M21.500 9.500v5.500"/>'],
    wrench: ['w', '<path class="s f" d="M14.500 6.500a4 4 0 0 0 5 5l-9 9a2.500 2.500 0 0 1-3.500-3.500l9-9a4 4 0 0 1-1.500-1.500z"/>'],
    search: ['c', '<circle class="s f" cx="10.500" cy="10.500" r="6.500"/><path class="s" d="M15.500 15.500l5 5"/>'],
    brush: ['p', '<path class="s f" d="M20 3.500c-5 1-9 5-10.500 9.500l2 2c4.500-1.500 8.500-5.500 9.500-10.500z"/><path class="s f" d="M9.500 13c-2.500 0-4 1.500-4 3.500 0 1.500-.8 2.500-2 3 3 1.500 7.500 1 8.500-2.500z"/>'],
    info: ['b', '<circle class="s f" cx="12" cy="12" r="9"/><path class="s" d="M12 11v5.500"/><circle class="d" cx="12" cy="7.800" r="1.100"/>'],
    alert: ['r', '<circle class="s f" cx="12" cy="12" r="9"/><path class="s" d="M12 7v6"/><circle class="d" cx="12" cy="16.500" r="1.200"/>'],
    party: ['k', '<path class="s f" d="M4 20l4.500-12 7.500 7.500z"/><path class="s" d="M12 4.500v2M17.500 6.500l-1.200 1.200M20 11.500h-2M15.500 3.500l-.5 1.500M19.500 16.500l-1.500-.5"/>'],
    shop: ['k', '<path class="s f" d="M4 9.500l1.500-5h13l1.500 5a2.600 2.600 0 0 1-5 .8 2.600 2.600 0 0 1-5 0 2.600 2.600 0 0 1-5-.8z"/><path class="s" d="M5.500 12.500V20h13v-7.500M10 20v-4.500h4V20"/>'],
  };
  // эмодзи → иконка; цветные точки отдельно (кружки с бликом)
  const MAP = {
    '🤖': 'bot', '🌐': 'globe', '🎨': 'palette', '📱': 'phone', '🛒': 'cart', '💳': 'card', '📁': 'folder', '🗂': 'folder', '🛍': 'bag',
    '🏪': 'shop', '🖼': 'image', '🪪': 'id', '🧩': 'puzzle', '⚠': 'warn', '⭐': 'star', '★': 'star', '🎟': 'ticket', '💬': 'chat', '📰': 'news',
    '📌': 'pin', '📝': 'note', '✅': 'check', '✖': 'cross', '❌': 'cross', '💰': 'coin', '🧾': 'receipt', '🔥': 'fire', '✨': 'sparkle', '⚙': 'gear',
    '🌙': 'moon', '☀': 'sun', '❄': 'snow', '❅': 'snow', '❆': 'snow', '💠': 'diamond', '⚡': 'bolt', '💱': 'exchange', '👥': 'users',
    '🚫': 'ban', '🎁': 'gift', '🎲': 'dice', '👋': 'hand', '📣': 'mega', '🧹': 'broom', '⏳': 'hourglass', '📦': 'box', '❓': 'help',
    '✍': 'pencil', '👍': 'thumb', '🛡': 'shield', 'ℹ': 'info', '❗': 'alert', '❕': 'alert', '🎉': 'party', '👤': 'user', '🎞': 'film', '🏞': 'mountain', '🏷': 'tag', '🎭': 'mask', '🪄': 'wand', '📐': 'layout', '🎬': 'clap', '🚀': 'rocket', '🍽': 'food', '📸': 'camera', '🎓': 'cap', '🔧': 'wrench', '🔍': 'search', '🖌': 'brush',
  };
  const DOT = { '🔵': ['#7fd0ff', '#2f6bff'], '🔴': ['#ff9a8a', '#e8283f'], '🟢': ['#8affc0', '#18b862'], '🟠': ['#ffd27a', '#ff7a1a'], '🟣': ['#d6a6ff', '#7a4dff'], '⚪': ['#ffffff', '#aab8d4'], '🟡': ['#fff08a', '#ffb81f'] };
  const dotDefs = Object.entries(DOT).map(([e, [a, z]]) => `<radialGradient id="id-${e.codePointAt(0).toString(16)}" cx=".35" cy=".3" r=".85"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${z}"/></radialGradient>`).join('');
  const ST = 'stroke:var(--g);stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round';
  const inl = (b) => b.replace(/class="s f"/g, `style="fill:var(--g);fill-opacity:.2;${ST}"`).replace(/class="s"/g, `style="fill:none;${ST}"`).replace(/class="d"/g, 'style="fill:var(--g);stroke:none"');
  const sym = Object.entries(I).map(([n, [g, b0]]) => { const body = inl(b0); return `<symbol id="ic-${n}" viewBox="0 0 24 24" style="--g:url(#ig-${g})">${body}</symbol>`; }).join('');
  const dotSym = Object.keys(DOT).map((e) => { const h = e.codePointAt(0).toString(16); return `<symbol id="ic-d${h}" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.500" fill="url(#id-${h})"/><ellipse cx="9.500" cy="8.500" rx="3" ry="1.800" fill="#fff" opacity=".45" transform="rotate(-30 9.500 8.500)"/></symbol>`; }).join('');
  const sprite = `<svg id="icsprite" width="1" height="1" style="position:absolute;left:-9px;top:-9px;overflow:hidden" aria-hidden="true"><defs>${defs}${dotDefs}</defs>${sym}${dotSym}</svg>`;
  const RE = new RegExp('(' + Object.keys({ ...MAP, ...DOT }).map((k) => k).join('|') + ')[\\uFE0F\\u200D]?', 'gu');
  const html = (e) => {
    const k = e.replace(/[️‍]/g, '');
    if (DOT[k]) return `<svg class="ic ic-dot" viewBox="0 0 24 24" aria-hidden="true"><use href="#ic-d${k.codePointAt(0).toString(16)}"/></svg>`;
    return `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><use href="#ic-${MAP[k]}"/></svg>`;
  };
  const SKIP = 'TEXTAREA,INPUT,SCRIPT,STYLE,SELECT,OPTION,SVG,CANVAS';
  function walk(root) {
    if (!root || root.nodeType === 8) return;
    if (root.nodeType === 3) return fixText(root);
    if (root.nodeType !== 1 || SKIP.includes(root.tagName.toUpperCase()) || root.closest('.msg, [data-noicon]')) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement && !SKIP.includes(n.parentElement.tagName.toUpperCase()) && !n.parentElement.closest('.msg, [data-noicon]') && RE.test(n.nodeValue) ? 1 : 3) });
    RE.lastIndex = 0;
    const list = []; while (w.nextNode()) list.push(w.currentNode);
    list.forEach(fixText);
  }
  function fixText(n) {
    RE.lastIndex = 0;
    if (!n.parentNode || !RE.test(n.nodeValue)) return;
    RE.lastIndex = 0;
    const p = n.parentElement;
    if (p && (p.closest('.msg, [data-noicon]') || SKIP.includes(p.tagName.toUpperCase()))) return;
    const tpl = document.createElement('template');
    tpl.innerHTML = n.nodeValue.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])).replace(RE, (m) => html(m));
    n.parentNode.replaceChild(tpl.content, n);
  }
  function boot() {
    document.body.insertAdjacentHTML('afterbegin', sprite);
    walk(document.body);
    let busy = false;
    new MutationObserver((muts) => {
      if (busy) return; busy = true;
      for (const m of muts) m.addedNodes.forEach(walk), m.type === 'characterData' && fixText(m.target);
      busy = false;
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  }
  window.ICONS = { html, walk, has: (e) => Boolean(MAP[e.replace(/[️‍]/g, '')] || DOT[e.replace(/[️‍]/g, '')]) };
  if (document.body) boot(); else document.addEventListener('DOMContentLoaded', boot);
})();
