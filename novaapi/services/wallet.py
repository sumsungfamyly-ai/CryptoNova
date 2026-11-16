import secrets, uuid
from decimal import Decimal
from sqlalchemy import and_, or_, select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.ext.asyncio import AsyncSession
from novaapi.core.config import settings
from novaapi.i18n import lang_of
from novaapi.models import Asset, Balance, NotificationPreference, Setting, Transaction, User, Wallet
from novaapi.services import ledger, notify

ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


async def treasury_wallet(s: AsyncSession) -> Wallet:
    return (await s.execute(select(Wallet).join(User, User.id == Wallet.user_id).where(User.is_system))).scalar_one()


async def mint(s: AsyncSession, wallet_id, asset: Asset, amount: Decimal, tx_type: str, reason: str,
               admin_id=None, key: str | None = None) -> Transaction:
    """Creates virtual units: treasury -amount, wallet +amount; raises supply (DB enforces max_supply)."""
    t = await treasury_wallet(s)
    await s.execute(pg_insert(Balance).values(id=uuid.uuid4(), wallet_id=t.id, asset_id=asset.id, amount=0, allow_negative=True)
                    .on_conflict_do_nothing(index_elements=["wallet_id", "asset_id"]))  # treasury row for assets created after seed
    tx = Transaction(type=tx_type, asset_id=asset.id, amount=amount, from_wallet_id=t.id, to_wallet_id=wallet_id,
                     reason=reason, initiated_by_admin_id=admin_id, idempotency_key=key)
    s.add(tx); await s.flush()
    await ledger.post_legs(s, tx.id, [(t.id, asset.id, -amount), (wallet_id, asset.id, amount)])
    asset.total_supply = asset.total_supply + amount
    await s.flush()
    return tx


async def get_or_create_user(s: AsyncSession, tg: dict, referrer_tg: int | None = None) -> tuple[User, bool]:
    """Creates the account + wallet ONCE. Every active asset starts at exactly 0: there are no automatic grants of any kind."""
    tid = int(tg["id"])
    user = (await s.execute(select(User).where(User.telegram_id == tid))).scalar_one_or_none()
    if user:
        user.username = tg.get("username") or user.username
        user.first_name = tg.get("first_name") or user.first_name
        user.photo_url = tg.get("photo_url") or user.photo_url
        await s.flush()
        return user, False
    referrer = None
    if referrer_tg and referrer_tg != tid:
        referrer = (await s.execute(select(User).where(User.telegram_id == referrer_tg, User.is_system.is_(False)))).scalar_one_or_none()
    user = User(telegram_id=tid, username=tg.get("username"), first_name=tg.get("first_name"), photo_url=tg.get("photo_url"),
                language=lang_of(tg.get("language_code")), referred_by=referrer.id if referrer else None)
    s.add(user); await s.flush()
    wallet = Wallet(user_id=user.id, public_id="NW-" + "".join(secrets.choice(ALPHABET) for _ in range(10)))
    s.add_all([wallet, NotificationPreference(user_id=user.id)]); await s.flush()
    for asset_id in (await s.execute(select(Asset.id).where(Asset.is_active))).scalars().all():
        s.add(Balance(wallet_id=wallet.id, asset_id=asset_id, amount=Decimal(0)))
    await s.flush()
    await notify.enqueue(s, user.id, "wallet_created", {"wallet_id": wallet.public_id}, f"wallet_created:{user.id}")
    if referrer:
        await _referral_reward(s, referrer, user)
    return user, True


async def _referral_reward(s: AsyncSession, referrer: User, newbie: User) -> None:
    """Optional, OFF by default (setting referral_reward.amount = 0). Minted through the ledger with a clear origin."""
    row = (await s.execute(select(Setting).where(Setting.key == "referral_reward"))).scalar_one_or_none()
    cfg = row.value if row else {}
    try:
        amount = Decimal(str(cfg.get("amount", "0")))
    except Exception:
        return
    if amount <= 0:
        return
    asset = (await s.execute(select(Asset).where(Asset.symbol == str(cfg.get("symbol", "NOVA")).upper(), Asset.is_active))).scalar_one_or_none()
    if not asset or (asset.max_supply is not None and asset.total_supply + amount > asset.max_supply):
        return
    rw = (await s.execute(select(Wallet).where(Wallet.user_id == referrer.id))).scalar_one()
    await mint(s, rw.id, asset, amount, "issuance", f"Referral reward for {newbie.id}", key=f"referral:{newbie.id}")
    await notify.enqueue(s, referrer.id, "referral_reward", {"amount": str(amount), "symbol": asset.symbol}, f"referral_reward:{newbie.id}")


async def portfolio(s: AsyncSession, user: User) -> dict:
    """All active assets (and any inactive one the user still holds); amount is 0 when the user owns none."""
    w = (await s.execute(select(Wallet).where(Wallet.user_id == user.id))).scalar_one()
    rows = (await s.execute(select(Asset, Balance.amount).outerjoin(Balance, and_(Balance.asset_id == Asset.id, Balance.wallet_id == w.id))
                            .where(or_(Asset.is_active, Balance.amount > 0)).order_by(Asset.symbol))).all()
    items = []
    for a, amt in rows:
        amt = amt if amt is not None else Decimal(0)
        items.append({"symbol": a.symbol, "name": a.name, "amount": str(amt), "price": str(a.virtual_price),
                      "value": str(amt * a.virtual_price), "icon": a.icon})
    return {"wallet_id": w.public_id, "wallet_status": w.status, "user_status": user.status, "demo": True,
            "total_value": str(sum((Decimal(i["value"]) for i in items), Decimal(0))),
            "is_empty": all(Decimal(i["amount"]) == 0 for i in items), "assets": items}


async def burn(s: AsyncSession, wallet_id, asset: Asset, amount: Decimal, reason: str, admin_id=None,
               tx_type: str = "admin_debit", key: str | None = None) -> Transaction:
    """Admin debit: wallet -amount, treasury +amount; reduces circulating supply."""
    t = await treasury_wallet(s)
    tx = Transaction(type=tx_type, asset_id=asset.id, amount=amount, from_wallet_id=wallet_id, to_wallet_id=t.id,
                     reason=reason, initiated_by_admin_id=admin_id, idempotency_key=key)
    s.add(tx); await s.flush()
    await ledger.post_legs(s, tx.id, [(wallet_id, asset.id, -amount), (t.id, asset.id, amount)])
    asset.total_supply = asset.total_supply - amount
    await s.flush()
    return tx
