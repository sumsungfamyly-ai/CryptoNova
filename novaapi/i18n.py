"""Bot / notification texts in Russian and English (pure data, no dependencies)."""

def lang_of(code) -> str:
    """Telegram language_code -> supported language."""
    return "ru" if str(code or "").lower().startswith("ru") else "en"


STR = {
    "en": {
        "welcome": ("Welcome to CryptoNOVA.\n\nYour digital portfolio starts here.\n\n"
                    "Explore virtual assets, manage your wallet and transfer tokens inside the CryptoNOVA ecosystem.\n\n"
                    "⚠️ Educational simulator: all assets are virtual (DEMO)."),
        "help": ("CryptoNOVA — educational crypto simulator. No real money, no blockchain.\n\n"
                 "/app open Mini App · /wallet balances · /assets prices · /history operations · /profile · /settings · /stats · /referral · /support · /language"),
        "open_prompt": "Open CryptoNOVA:",
        "btn_open": "Open CryptoNOVA", "btn_wallet": "My Wallet", "btn_help": "Help", "btn_support": "Support", "btn_lang": "🌐 Language",
        "start_first": "Send /start first.",
        "wallet_head": "💼 Wallet {id} (DEMO)",
        "wallet_total": "Total: {value} NUSD-equivalent",
        "no_ops": "No operations yet.",
        "profile": "👤 @{username}\nTelegram ID: {tg}\nInternal ID: {id}\nRegistered: {date}",
        "support": "Support: open the Mini App → Profile → Support and describe your issue.",
        "lang_prompt": "Choose your language / Выберите язык:",
        "lang_set": "Language set: English ✅",
        "wallet_empty": "Your wallet is empty for now.\n\nReceive your first transfer and your assets will appear here.",
        "stats": ("📊 Your statistics\n\n💼 Portfolio: {value}\n🔁 Operations: {ops}\n📤 Sent: {sent}\n📥 Received: {received}\n"
                  "👥 Invited friends: {refs}\n📅 Registered: {date}"),
        "referral": ("👥 Referral program\n\nInvite friends with your personal link:\n{link}\n\nInvited so far: {refs}"),
        "settings_title": "⚙️ Settings",
        "btn_transfers": "Transfer alerts", "btn_market": "Market alerts", "btn_stats": "📊 Statistics", "btn_referral": "👥 Referrals",
        "btn_app": "Open", "on": "on", "off": "off",
    },
    "ru": {
        "welcome": ("Добро пожаловать в CryptoNOVA.\n\nВаш цифровой портфель начинается здесь.\n\n"
                    "Изучайте виртуальные активы, управляйте кошельком и переводите токены внутри экосистемы CryptoNOVA.\n\n"
                    "⚠️ Учебный симулятор: все активы виртуальные (DEMO)."),
        "help": ("CryptoNOVA — учебный симулятор криптобиржи. Без реальных денег и блокчейна.\n\n"
                 "/app открыть Mini App · /wallet балансы · /assets цены · /history операции · /profile профиль · /settings настройки · /stats статистика · /referral рефералы · /support поддержка · /language язык"),
        "open_prompt": "Открыть CryptoNOVA:",
        "btn_open": "Открыть CryptoNOVA", "btn_wallet": "Мой кошелёк", "btn_help": "Помощь", "btn_support": "Поддержка", "btn_lang": "🌐 Язык",
        "start_first": "Сначала отправьте /start.",
        "wallet_head": "💼 Кошелёк {id} (DEMO)",
        "wallet_total": "Итого: {value} в эквиваленте NUSD",
        "no_ops": "Операций пока нет.",
        "profile": "👤 @{username}\nTelegram ID: {tg}\nВнутренний ID: {id}\nДата регистрации: {date}",
        "support": "Поддержка: откройте Mini App → Профиль → Поддержка и опишите проблему.",
        "lang_prompt": "Choose your language / Выберите язык:",
        "lang_set": "Язык установлен: Русский ✅",
        "wallet_empty": "Ваш кошелёк пока пуст.\n\nПолучите первый перевод, чтобы ваши активы появились здесь.",
        "stats": ("📊 Ваша статистика\n\n💼 Портфель: {value}\n🔁 Операций: {ops}\n📤 Отправлено: {sent}\n📥 Получено: {received}\n"
                  "👥 Приглашено друзей: {refs}\n📅 Регистрация: {date}"),
        "referral": ("👥 Реферальная программа\n\nПриглашайте друзей по персональной ссылке:\n{link}\n\nПриглашено: {refs}"),
        "settings_title": "⚙️ Настройки",
        "btn_transfers": "Уведомления о переводах", "btn_market": "Рыночные уведомления", "btn_stats": "📊 Статистика", "btn_referral": "👥 Рефералы",
        "btn_app": "Открыть", "on": "вкл", "off": "выкл",
    },
}

TX = {
    "en": {"transfer": "transfer", "admin_credit": "admin credit", "admin_debit": "admin debit", "issuance": "issuance",
           "initial_grant": "starting balance", "swap_in": "swap (received)", "swap_out": "swap (paid)", "fee": "fee"},
    "ru": {"transfer": "перевод", "admin_credit": "начисление админом", "admin_debit": "списание админом", "issuance": "выпуск",
           "initial_grant": "стартовый баланс", "swap_in": "обмен (получено)", "swap_out": "обмен (отдано)", "fee": "комиссия"},
}

COMMANDS = {
    "en": [("start", "Start"), ("app", "Open Mini App"), ("wallet", "My wallet"), ("assets", "Assets"), ("history", "History"),
           ("profile", "Profile"), ("settings", "Settings"), ("language", "Language"), ("stats", "Statistics"),
           ("referral", "Referral program"), ("help", "Help"), ("support", "Support")],
    "ru": [("start", "Начать"), ("app", "Открыть Mini App"), ("wallet", "Мой кошелёк"), ("assets", "Активы"), ("history", "История"),
           ("profile", "Профиль"), ("settings", "Настройки"), ("language", "Язык"), ("stats", "Статистика"),
           ("referral", "Реферальная программа"), ("help", "Помощь"), ("support", "Поддержка")],
}

NOTIF = {
    "en": {
        "wallet_created": lambda p: f"✅ Wallet created: {p.get('wallet_id')}",
        "transfer_sent": lambda p: f"📤 Sent {p.get('amount')} {p.get('symbol')} to {p.get('to')}",
        "transfer_received": lambda p: f"📥 Received {p.get('amount')} {p.get('symbol')} from {p.get('from')}",
        "admin_announcement": lambda p: f"📢 {p.get('text', '')}",
        "account_restricted": lambda p: "⛔ Your account has been restricted.",
        "system_maintenance": lambda p: f"🛠 Maintenance: {p.get('text', '')}",
        "asset_created": lambda p: f"🆕 New virtual asset: {p.get('symbol')}",
        "swap_done": lambda p: f"🔄 Swap completed: {p.get('amount_in')} {p.get('from')} → {p.get('amount_out')} {p.get('to')}",
        "price_alert": lambda p: f"🎯 {p.get('symbol')} reached {p.get('price')} (target {p.get('target')}) · DEMO",
        "referral_reward": lambda p: f"🎁 Referral reward: {p.get('amount')} {p.get('symbol')}",
        "balance_adjusted": lambda p: f"⚖️ Your balance was adjusted by an administrator: {'+' if p.get('direction') == 'credit' else '−'}{p.get('amount')} {p.get('symbol')}. Reason: {p.get('reason')}",
        "_default": lambda p: "CryptoNOVA update",
    },
    "ru": {
        "wallet_created": lambda p: f"✅ Кошелёк создан: {p.get('wallet_id')}",
        "transfer_sent": lambda p: f"📤 Отправлено {p.get('amount')} {p.get('symbol')} → {p.get('to')}",
        "transfer_received": lambda p: f"📥 Получено {p.get('amount')} {p.get('symbol')} от {p.get('from')}",
        "admin_announcement": lambda p: f"📢 {p.get('text', '')}",
        "account_restricted": lambda p: "⛔ Ваш аккаунт ограничен.",
        "system_maintenance": lambda p: f"🛠 Технические работы: {p.get('text', '')}",
        "asset_created": lambda p: f"🆕 Новый виртуальный актив: {p.get('symbol')}",
        "swap_done": lambda p: f"🔄 Обмен выполнен: {p.get('amount_in')} {p.get('from')} → {p.get('amount_out')} {p.get('to')}",
        "price_alert": lambda p: f"🎯 {p.get('symbol')} достиг {p.get('price')} (цель {p.get('target')}) · DEMO",
        "referral_reward": lambda p: f"🎁 Реферальная награда: {p.get('amount')} {p.get('symbol')}",
        "balance_adjusted": lambda p: f"⚖️ Администратор изменил ваш баланс: {'+' if p.get('direction') == 'credit' else '−'}{p.get('amount')} {p.get('symbol')}. Причина: {p.get('reason')}",
        "_default": lambda p: "Обновление CryptoNOVA",
    },
}


def notif_text(lang: str, ntype: str, payload: dict) -> str:
    table = NOTIF.get(lang, NOTIF["en"])
    return table.get(ntype, table["_default"])(payload or {})


OPEN_BTN = {"en": "Open", "ru": "Открыть"}
# which Mini App tab a notification should open
TAB = {"transfer_sent": "activity", "transfer_received": "activity", "swap_done": "activity", "balance_adjusted": "activity", "referral_reward": "activity",
       "price_alert": "markets", "asset_created": "markets", "wallet_created": "wallet", "admin_announcement": "home", "system_maintenance": "home",
       "account_restricted": "profile"}
