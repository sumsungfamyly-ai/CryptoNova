"use client";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ArrowDownLeft, ArrowUpRight, Bell, TrendingDown, TrendingUp, Wifi, Moon, Globe, BellRing, Megaphone, ChevronRight, Copy, Eye, EyeOff, History as HistoryIcon, ImagePlus, Layers, Repeat, Search, Settings as SettingsIcon, ShieldCheck, SlidersHorizontal, Sparkles, Star, Volume2, X } from "lucide-react";
import { api, fmt, usd } from "../lib/api";
import { copyToClipboard } from "../lib/clipboard";
import { play, setSound, soundOn } from "../lib/sound";
import { toast } from "../lib/toast";
import LangSwitch from "./LangSwitch";
import { useLoad } from "./screens";
import { AllocationBar, Ticker, TiltCard, AnimatedNumber, AssetIcon, Card, Change, Chart, DemoTag, Empty, ErrorBox, NovaLogo, RangeTabs, Sheet, Skeleton, Sparkline, StatusBadge, Toggle, CopyBtn, assetTheme } from "./ui";

const copyText = async (v: string) => { if (await copyToClipboard(v)) { toast("Copied", "ok"); play("tap"); } else toast("Could not copy", "err"); };

export const TX_LABEL: Record<string, string> = {
  swap_in: "Swap (received)", swap_out: "Swap (paid)", sent: "Sent", received: "Received", admin_credit: "Admin credit",
  admin_debit: "Admin debit", issuance: "Token issuance", initial_grant: "Starting balance",
};

function txKind(t: any) {
  const plus = t.direction === "received" || t.type === "initial_grant";
  if (t.type === "swap_in" || t.type === "swap_out") return { Icon: Repeat, tone: "text-sky-400 bg-sky-400/15", plus };
  if (["admin_credit", "admin_debit", "issuance", "initial_grant"].includes(t.type)) return { Icon: Sparkles, tone: "text-violet-400 bg-violet-400/15", plus };
  return plus ? { Icon: ArrowDownLeft, tone: "text-ok bg-ok/15", plus } : { Icon: ArrowUpRight, tone: "text-bad bg-bad/15", plus };
}

export function TxRow({ t, onOpen, i = 0 }: any) {
  const k = txKind(t);
  return (
    <motion.div role="button" tabIndex={0} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.03 }} whileTap={{ scale: 0.985 }}
      onClick={() => onOpen && onOpen(t)} className="w-full text-left flex items-center gap-3 py-3 border-b border-line/60 last:border-0 cursor-pointer">
      <div className={`w-11 h-11 rounded-full grid place-items-center shrink-0 ${k.tone}`}><k.Icon size={18} /></div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2"><span className="font-medium">{TX_LABEL[t.type] || t.type}</span><StatusBadge status={t.status} /></div>
        <div className="text-xs text-mute truncate">{t.from ? `@${t.from}` : "System"} → {t.to ? `@${t.to}` : "System"}</div>
        <div className="text-[11px] text-mute">{new Date(t.created_at).toLocaleString()} · <span className="font-mono">{t.id.slice(0, 8)}</span><CopyBtn value={t.id} size={12} /></div>
      </div>
      <div className={`font-semibold text-right ${k.plus ? "text-ok" : ""}`}>{k.plus ? "+" : "−"}{fmt(t.amount, 6)} {t.symbol}</div>
    </motion.div>
  );
}

export function TxSheet({ tx, onClose }: any) {
  const k = tx ? txKind(tx) : null;
  const Row = ({ l, children, copy }: any) => (
    <div className="flex justify-between items-center gap-4 py-2.5 border-b border-line/60 last:border-0 text-sm">
      <span className="text-mute">{l}</span><span className="text-right break-all font-medium inline-flex items-center gap-1">{children}{copy ? <CopyBtn value={String(copy)} /> : null}</span>
    </div>
  );
  const summary = tx ? `CryptoNOVA (DEMO)\n${TX_LABEL[tx.type] || tx.type}: ${k && k.plus ? "+" : "-"}${tx.amount} ${tx.symbol}\n${tx.from ? "@" + tx.from : "System"} -> ${tx.to ? "@" + tx.to : "System"}\n${new Date(tx.created_at).toLocaleString()}\nID: ${tx.id}\nStatus: ${tx.status}` : "";
  return (
    <Sheet open={!!tx} onClose={onClose} title="Details">
      {tx && k && (
        <div className="space-y-4">
          <div className="text-center py-2">
            <div className={`mx-auto w-14 h-14 rounded-full grid place-items-center ${k.tone}`}><k.Icon size={24} /></div>
            <div className="mt-3 text-3xl font-semibold">{k.plus ? "+" : "−"}{fmt(tx.amount, 8)} {tx.symbol}</div>
            <div className="mt-1 text-mute text-sm">{TX_LABEL[tx.type] || tx.type}</div>
          </div>
          <Card className="!py-1">
            <Row l="Transaction ID" copy={tx.id}><span className="font-mono text-xs">{tx.id.slice(0, 18)}…</span></Row>
            <Row l="Status"><StatusBadge status={tx.status} /></Row>
            <Row l="Amount" copy={tx.amount}>{fmt(tx.amount, 8)} {tx.symbol}</Row>
            <Row l="From" copy={tx.from || undefined}>{tx.from ? `@${tx.from}` : "System"}</Row>
            <Row l="To" copy={tx.to || undefined}>{tx.to ? `@${tx.to}` : "System"}</Row>
            <Row l="Fee">{Number(tx.fee) ? `${fmt(tx.fee, 8)} ${tx.symbol}` : "None"}</Row>
            <Row l="Date">{new Date(tx.created_at).toLocaleString()}</Row>
          </Card>
          <button onClick={() => copyText(summary)} className="w-full py-3 rounded-2xl glass font-medium inline-flex items-center justify-center gap-2">Copy details</button>
        </div>
      )}
    </Sheet>
  );
}

const N_TITLE: Record<string, string> = {
  transfer_sent: "Transfer sent", transfer_received: "Transfer received", wallet_created: "Wallet created", admin_announcement: "Announcement",
  account_restricted: "Account restricted", system_maintenance: "Maintenance", asset_created: "New asset", swap_done: "Swap completed",
  price_alert: "Price alert", referral_reward: "Referral reward", balance_adjusted: "Balance adjusted",
};
function notifDetail(n: any): string {
  const p = n.payload || {};
  if (n.type === "transfer_sent") return `${p.amount} ${p.symbol} → ${p.to}`;
  if (n.type === "transfer_received") return `${p.amount} ${p.symbol} ← ${p.from}`;
  if (n.type === "swap_done") return `${p.amount_in} ${p.from} → ${p.amount_out} ${p.to}`;
  if (n.type === "price_alert") return `${p.symbol}: ${p.price} (${p.target})`;
  if (n.type === "referral_reward") return `${p.amount} ${p.symbol}`;
  if (n.type === "balance_adjusted") return `${p.direction === "credit" ? "+" : "−"}${p.amount} ${p.symbol} · ${p.reason || ""}`;
  if (n.type === "wallet_created") return String(p.wallet_id || "");
  if (n.type === "asset_created") return String(p.symbol || "");
  return String(p.text || "");
}

export function NotificationsSheet({ show, onClose, items }: any) {
  return (
    <Sheet open={show} onClose={onClose} title="Notifications">
      {!items || items.length === 0 ? <Empty title="No notifications yet" /> : (
        <div className="space-y-2">
          {items.map((n: any, i: number) => (
            <motion.div key={n.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.03 }} className="glass rounded-2xl p-3 flex items-start gap-3">
              <div className="w-9 h-9 rounded-full grid place-items-center bg-brand/15 text-brand shrink-0"><Bell size={16} /></div>
              <div className="min-w-0 flex-1">
                <div className="font-medium text-sm">{N_TITLE[n.type] || n.type}</div>
                <div className="text-xs text-mute break-words">{notifDetail(n)}</div>
                <div className="text-[11px] text-mute mt-0.5">{new Date(n.created_at).toLocaleString()}</div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </Sheet>
  );
}

export const Avatar = ({ me, size = 38 }: any) => me && me.photo_url
  ? <img src={me.photo_url} width={size} height={size} alt="" className="rounded-full ring-2 ring-brand/60" />
  : <div style={{ width: size, height: size }} className="rounded-full grid place-items-center font-semibold text-white btn-grad">{((me && me.first_name) || "?")[0]}</div>;

const SectionTitle = ({ children, action }: any) => (
  <motion.div initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }} className="flex items-center justify-between mt-7 mb-2.5">
    <div className="font-semibold text-[17px] tracking-tight inline-flex items-center gap-2"><span className="w-1 h-4 rounded-full" style={{ background: "linear-gradient(#A78BFA,#4F46E5)" }} />{children}</div>{action}
  </motion.div>
);
function greeting() {
  const h = new Date().getHours();
  return h < 5 ? "Good night," : h < 12 ? "Good morning," : h < 18 ? "Good afternoon," : "Good evening,";
}

function EmptyWallet({ open, go }: any) {
  const [about, setAbout] = useState(false);
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-[24px] p-6 text-center">
      <div className="mx-auto mb-4 w-20 h-20 relative"><div className="absolute inset-0 rounded-full bg-brand/30 blur-xl" /><div className="relative w-20 h-20 rounded-full grid place-items-center glass"><Sparkles size={30} className="text-brand" /></div></div>
      <div className="text-lg font-semibold">Your wallet is empty for now</div>
      <div className="text-sm text-mute mt-1">Receive your first transfer and your assets will appear here.</div>
      <div className="grid gap-2 mt-5">
        <button onClick={() => open("receive")} className="py-3 rounded-2xl btn-grad font-medium">Receive assets</button>
        <button onClick={() => go("markets")} className="py-3 rounded-2xl glass font-medium">Open market</button>
        <button onClick={() => setAbout(true)} className="py-2 text-brand text-sm font-medium">About the wallet</button>
      </div>
      <Sheet open={about} onClose={() => setAbout(false)} title="About the wallet">
        <div className="space-y-3 text-sm text-left">
          <p>Every user has a separate virtual wallet.</p>
          <p>Assets appear only from transfers, administrator credits, swaps or other official operations.</p>
          <p>Nothing is granted automatically.</p>
        </div>
      </Sheet>
    </motion.div>
  );
}

export function Home({ me, pf, assets, txs, go, open, unseen }: any) {
  const [range, setRange] = useState("24H");
  const [hidden, setHidden] = useState<boolean>(() => { try { return localStorage.getItem("nova_hide") === "1"; } catch { return false; } });
  const hist = useLoad<any[]>(`/portfolio/history?range=${range}`, [pf?.total_value]);
  const chg = useMemo(() => {
    if (!pf || !assets) return null;
    let now = 0, prev = 0;
    pf.assets.forEach((a: any) => { const m = assets.find((x: any) => x.symbol === a.symbol); const v = Number(a.value); now += v; prev += m?.change_24h == null ? v : v / (1 + Number(m.change_24h) / 100); });
    return prev ? (((now - prev) / prev) * 100).toFixed(2) : "0.00";
  }, [pf, assets]);
  const toggleHide = () => { const v = !hidden; setHidden(v); try { localStorage.setItem("nova_hide", v ? "1" : "0"); } catch { /* ignore */ } play("tap"); };
  const chartData = (Array.isArray(hist.d) ? hist.d : []).map((p: any) => ({ t: p.t, v: Number(p.v) }));
  const actions: [string, any, () => void, string, string][] = [
    ["Send", ArrowUpRight, () => open("send"), "linear-gradient(135deg,#A78BFA,#6D28D9)", "rgba(124,58,237,.9)"],
    ["Receive", ArrowDownLeft, () => open("receive"), "linear-gradient(135deg,#5EEAD4,#0D9488)", "rgba(13,148,136,.9)"],
    ["Swap", Repeat, () => open("swap"), "linear-gradient(135deg,#93C5FD,#2563EB)", "rgba(37,99,235,.9)"],
    ["Assets", Layers, () => go("markets"), "linear-gradient(135deg,#FCD34D,#EA580C)", "rgba(234,88,12,.85)"],
    ["History", HistoryIcon, () => go("activity"), "linear-gradient(135deg,#F9A8D4,#DB2777)", "rgba(219,39,119,.85)"],
  ];
  return (
    <div>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2"><NovaLogo size={32} /><span className="font-bold tracking-tight text-[17px]">Crypto<span className="grad-text">NOVA</span></span><DemoTag /></div>
        <div className="flex items-center gap-2.5">
          <button onClick={() => open("notifications")} aria-label="Notifications" className="relative p-2.5 rounded-full glass press">
            <motion.span className="inline-flex" animate={unseen > 0 ? { rotate: [0, -14, 12, -8, 6, 0] } : {}} transition={{ duration: 0.9, repeat: unseen > 0 ? Infinity : 0, repeatDelay: 4 }}><Bell size={18} /></motion.span>
            {unseen > 0 && <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-bad text-white text-[10px] font-bold grid place-items-center shadow-[0_0_10px_#F0616D]">{unseen > 9 ? "9+" : unseen}</span>}
          </button>
          <Avatar me={me} />
        </div>
      </div>
      <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="mt-5">
        <div className="text-mute text-sm">{greeting()}</div>
        <div className="text-[22px] font-semibold tracking-tight leading-tight">{me?.first_name || "there"} <motion.span className="inline-block origin-[70%_70%]" animate={{ rotate: [0, 16, -8, 14, 0] }} transition={{ delay: 0.6, duration: 1.2 }}>👋</motion.span></div>
      </motion.div>

      <TiltCard className="nova-hero p-5 mt-3">
        <div className="hero-grid" /><div className="shine" />
        <div className="orb" style={{ width: 190, height: 190, right: -60, top: -70, background: "rgba(34,211,238,.5)" }} />
        <div className="orb" style={{ width: 160, height: 160, left: -60, bottom: -80, background: "rgba(236,72,153,.42)", animationDelay: "-3s" }} />
        <svg className="absolute -right-6 -bottom-8 opacity-[.13] pointer-events-none" width="170" height="170" viewBox="0 0 32 32" aria-hidden><path d="M16 2l3 10 11 4-11 4-3 10-3-10L2 16l11-4z" fill="#fff" /></svg>
        <div className="relative z-[2]" style={{ transform: "translateZ(30px)" }}>
          <div className="flex items-center justify-between text-white/80 text-sm">
            <span className="inline-flex items-center gap-2"><span className="live-dot" />Total virtual balance</span>
            <button onClick={toggleHide} aria-label="Hide balance" className="p-2 rounded-full bg-white/15 backdrop-blur press">{hidden ? <EyeOff size={16} /> : <Eye size={16} />}</button>
          </div>
          <div className="mt-3 text-[42px] leading-[1.05] font-bold tracking-tight tabular-nums" style={{ textShadow: "0 4px 24px rgba(0,0,0,.25)" }}>
            {!pf ? <Skeleton className="h-10 w-44" /> : hidden ? "••••••" : <AnimatedNumber value={Number(pf.total_value)} format={usd} />}
          </div>
          <div className="mt-4 flex items-center gap-2 flex-wrap">
            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-sm font-semibold ${chg != null && Number(chg) < 0 ? "bg-[#F0616D]/25" : "bg-[#22C997]/25"}`}>
              {chg != null && Number(chg) < 0 ? <TrendingDown size={14} /> : <TrendingUp size={14} />}{chg == null ? "—" : (Number(chg) >= 0 ? "+" : "") + chg + "%"}
            </span>
            <span className="text-xs text-white/75">24h · current holdings</span>
          </div>
        </div>
      </TiltCard>

      <Ticker assets={assets || []} onOpen={(sym: string) => open({ asset: sym })} />

      <div className="glass rounded-[24px] p-4 mt-4">
        <Chart data={chartData} mask={hidden} />
        <RangeTabs v={range} on={setRange} />
      </div>

      <div className="grid grid-cols-5 gap-2 mt-5">
        {actions.map(([label, Icon, fn, bg, glow], i) => (
          <motion.button key={label} initial={{ opacity: 0, y: 14, scale: 0.8 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ delay: 0.15 + i * 0.05, type: "spring", stiffness: 380, damping: 22 }}
            whileTap={{ scale: 0.88 }} whileHover={{ y: -3 }} onClick={() => { play("tap"); fn(); }} className="flex flex-col items-center gap-2">
            <div className="tile w-[54px] h-[54px] rounded-[18px] grid place-items-center" style={{ background: bg, ["--tile-glow" as any]: glow }}><Icon size={22} strokeWidth={2.3} className="relative" /></div>
            <span className="text-[11px] font-medium">{label}</span>
          </motion.button>
        ))}
      </div>

      <SectionTitle action={pf && !pf.is_empty ? <span className="text-xs text-mute">{pf.assets.filter((a: any) => Number(a.amount) > 0).length} assets</span> : null}>Your assets</SectionTitle>
      {pf && !pf.is_empty && <div className="mb-2.5"><AllocationBar items={pf.assets.map((a: any) => ({ symbol: a.symbol, value: Number(a.value) }))} /></div>}
      <div className="space-y-2">
        {!pf ? <Skeleton className="h-40" /> : pf.is_empty ? <EmptyWallet open={open} go={go} /> : pf.assets.filter((a: any) => Number(a.amount) > 0).map((a: any, i: number) => {
          const m = assets && assets.find((x: any) => x.symbol === a.symbol);
          return (
            <motion.div key={a.symbol} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} whileTap={{ scale: 0.985 }}
              onClick={() => open({ asset: a.symbol })} className="glass glass-hover cursor-pointer rounded-[20px] p-3.5 flex items-center gap-3">
              <AssetIcon symbol={a.symbol} size={44} />
              <div className="flex-1 min-w-0"><div className="font-semibold">{a.name}</div><div className="text-xs text-mute tabular-nums">{fmt(a.amount, 6)} {a.symbol}</div></div>
              <div className="text-right"><div className="font-semibold tabular-nums">{hidden ? "••••" : usd(a.value)}</div>{m && <Change v={m.change_24h} />}</div>
              <ChevronRight size={16} className="text-mute -mr-1" />
            </motion.div>
          );
        })}
      </div>

      <SectionTitle action={<button onClick={() => go("activity")} className="text-brand text-sm font-medium inline-flex items-center">View all<ChevronRight size={14} /></button>}>Recent activity</SectionTitle>
      <div className="glass rounded-[22px] px-4 py-1">
        {!txs ? <Skeleton className="h-24 my-3" /> : txs.length ? txs.slice(0, 4).map((t: any, i: number) => <TxRow key={t.id} t={t} i={i} onOpen={(x: any) => open({ tx: x })} />) : <Empty title="No activity yet" hint="Send or receive tokens to see it here." />}
      </div>
    </div>
  );
}

const CATS = [["all", "All Assets"], ["watchlist", "★ Watchlist"], ["popular", "Popular"], ["stable", "Stable Assets"], ["nova", "Nova Ecosystem"], ["new", "New Assets"]];
const SORTS = [["name", "Name"], ["price", "Price"], ["change", "24h change"]];

function MarketRow({ a, i, onOpen, onStar }: any) {
  const h = useLoad<any[]>(`/assets/${a.symbol}/history?range=7D`);
  const data = Array.isArray(h.d) ? h.d.map((p: any) => Number(p.p)) : [];
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.04 }} whileTap={{ scale: 0.985 }}
      onClick={() => onOpen(a)} className="glass glass-hover cursor-pointer rounded-[22px] p-3.5 flex items-center gap-3">
      <AssetIcon symbol={a.symbol} size={44} />
      <div className="flex-1 min-w-0"><div className="font-semibold truncate">{a.name}</div><div className="text-xs text-mute truncate">{a.symbol} · cap {usd(a.market_cap)}</div></div>
      <Sparkline data={data} />
      <div className="text-right min-w-[72px]"><div className="font-semibold tabular-nums">{usd(a.price)}</div><Change v={a.change_24h} /></div>
      <button onClick={(e) => onStar(e, a)} aria-label="Watchlist" className="p-1"><Star size={18} className={a.watched ? "text-amber-400" : "text-mute"} fill={a.watched ? "#FBBF24" : "none"} /></button>
    </motion.div>
  );
}

export function Markets({ open }: any) {
  const [cat, setCat] = useState("all"); const [q, setQ] = useState(""); const [sort, setSort] = useState("name"); const [desc, setDesc] = useState(false); const [menu, setMenu] = useState(false);
  const { d, err, reload } = useLoad<any[]>(`/assets?category=${cat === "new" ? "all" : cat}&q=${encodeURIComponent(q)}`);
  const toggle = async (e: any, a: any) => { e.stopPropagation(); play("tap"); await api(`/watchlist/${a.symbol}`, { method: "PUT", body: JSON.stringify({ watched: !a.watched }) }); reload(); };
  const list = useMemo(() => {
    let x: any[] = [...(d || [])];
    if (cat === "new") { const lim = Date.now() - 14 * 86400000; x = x.filter((a: any) => new Date(a.created_at).getTime() > lim); }
    x.sort((a: any, b: any) => {
      const k = sort === "price" ? Number(a.price) - Number(b.price) : sort === "change" ? Number(a.change_24h || 0) - Number(b.change_24h || 0) : String(a.symbol).localeCompare(String(b.symbol));
      return desc ? -k : k;
    });
    return x;
  }, [d, cat, sort, desc]);
  const movers = useMemo(() => {
    const x = (d || []).filter((a: any) => a.change_24h != null);
    if (x.length < 2) return null;
    const s2 = [...x].sort((a: any, b: any) => Number(b.change_24h) - Number(a.change_24h));
    return { top: s2[0], low: s2[s2.length - 1] };
  }, [d]);
  return (
    <div className="space-y-4">
      <div><div className="text-[28px] font-bold tracking-tight flex items-center gap-2">Markets <DemoTag /></div>
        <div className="text-xs text-mute mt-1">Demonstration prices of virtual assets — not real quotes.</div></div>
      {movers && (
        <div className="grid grid-cols-2 gap-2.5">
          {([["Top gainer", movers.top, TrendingUp, "#22C997"], ["Top loser", movers.low, TrendingDown, "#F0616D"]] as [string, any, any, string][]).map(([l, a, I, c], i) => (
            <motion.button key={l} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} whileTap={{ scale: 0.97 }}
              onClick={() => open({ asset: a.symbol })} className="glass glass-hover rounded-[22px] p-3.5 text-left relative overflow-hidden">
              <div className="absolute -right-6 -top-6 w-20 h-20 rounded-full blur-2xl" style={{ background: `${c}55` }} />
              <div className="relative flex items-center gap-1.5 text-[11px] text-mute font-medium"><I size={13} style={{ color: c }} />{l}</div>
              <div className="relative mt-2 flex items-center gap-2"><AssetIcon symbol={a.symbol} size={30} /><div className="min-w-0"><div className="font-semibold text-sm">{a.symbol}</div><div className="text-xs tabular-nums" style={{ color: c }}>{Number(a.change_24h) >= 0 ? "+" : ""}{a.change_24h}%</div></div></div>
            </motion.button>
          ))}
        </div>
      )}
      <div className="relative flex gap-2">
        <div className="relative flex-1"><Search size={16} className="absolute left-3.5 top-4 text-mute" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search assets" className="w-full pl-10 pr-3 py-3.5 rounded-2xl glass outline-none focus:ring-2 focus:ring-brand/60" /></div>
        <button onClick={() => setMenu(!menu)} aria-label="Sort by" className="px-3.5 rounded-2xl glass text-brand"><SlidersHorizontal size={18} /></button>
        {menu && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="absolute right-0 top-14 z-20 glass rounded-2xl p-2 w-52" style={{ background: "rgb(var(--bg) / .96)" }}>
            <div className="text-[11px] text-mute px-2 py-1">Sort by</div>
            {SORTS.map(([k, l]) => <button key={k} onClick={() => setSort(k)} className={`w-full text-left px-3 py-2 rounded-xl text-sm ${sort === k ? "chip-on" : ""}`}>{l}</button>)}
            <button onClick={() => setDesc(!desc)} className="w-full text-left px-3 py-2 rounded-xl text-sm text-mute">{desc ? "Descending" : "Ascending"}</button>
          </motion.div>
        )}
      </div>
      <div className="flex gap-2 overflow-x-auto no-scrollbar">{CATS.map(([k, l]) => (
        <button key={k} onClick={() => { setCat(k); play("tap"); }} className={`px-3.5 py-2 rounded-full text-sm whitespace-nowrap font-medium chip ${cat === k ? "chip-on" : ""}`}>{l}</button>))}</div>
      {err ? <ErrorBox msg={err} retry={reload} /> : !d ? <div className="space-y-2"><Skeleton className="h-[74px]" /><Skeleton className="h-[74px]" /><Skeleton className="h-[74px]" /></div> : list.length === 0
        ? <Empty title={cat === "watchlist" ? "Your watchlist is empty" : "No assets found"} hint={cat === "watchlist" ? "Tap the star on an asset to follow it." : undefined} />
        : <div className="space-y-2.5">{list.map((a: any, i: number) => <MarketRow key={a.symbol} a={a} i={i} onOpen={(x: any) => open({ asset: x.symbol })} onStar={toggle} />)}</div>}
    </div>
  );
}

export function WalletScreen({ pf, txs, assets, go, open, me }: any) {
  return (
    <div>
      <div className="flex items-center justify-between"><div className="text-[28px] font-bold tracking-tight">Wallet</div>
        <button onClick={() => go("profile")} aria-label="Settings" className="p-2.5 rounded-full glass"><SettingsIcon size={18} /></button></div>
      <TiltCard className="nova-hero p-5 mt-4" style={{ aspectRatio: "1.62 / 1" }}>
        <div className="hero-grid" /><div className="shine" /><div className="absolute inset-0 holo pointer-events-none" />
        <div className="orb" style={{ width: 180, height: 180, right: -50, top: -70, background: "rgba(34,211,238,.45)" }} />
        <div className="orb" style={{ width: 150, height: 150, left: -50, bottom: -80, background: "rgba(236,72,153,.38)", animationDelay: "-2s" }} />
        <div className="relative z-[2] h-full flex flex-col" style={{ transform: "translateZ(30px)" }}>
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-sm font-semibold tracking-wide"><NovaLogo size={24} />CryptoNOVA</span>
            <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-wider px-2.5 py-1 rounded-full bg-white/15 backdrop-blur"><span className="live-dot" />{pf?.wallet_status}</span>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <svg width="40" height="30" viewBox="0 0 40 30" aria-hidden><defs><linearGradient id="chip" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FDE68A" /><stop offset="1" stopColor="#D97706" /></linearGradient></defs>
              <rect width="40" height="30" rx="6" fill="url(#chip)" /><path d="M0 10h12M0 20h12M28 10h12M28 20h12M12 0v30M28 0v30M12 15h16" stroke="rgba(120,53,15,.45)" strokeWidth="1.2" fill="none" /></svg>
            <Wifi size={20} className="rotate-90 text-white/80" />
          </div>
          <div className="mt-auto">
            <div className="text-white/70 text-xs">Total virtual value</div>
            <div className="text-[32px] leading-[1.1] font-bold tracking-tight tabular-nums">{pf ? <AnimatedNumber value={Number(pf.total_value)} format={usd} /> : <Skeleton className="h-9 w-40" />}</div>
            <div className="mt-2 flex items-end justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[12px] font-mono tracking-[.12em] text-white/85">{pf?.wallet_id ? String(pf.wallet_id).toUpperCase().replace(/(.{4})/g, "$1 ").trim().slice(0, 24) : "—"}{pf && <CopyBtn value={pf.wallet_id} className="!text-white/80" />}</span>
              <span className="text-[11px] text-white/70 uppercase tracking-wider truncate max-w-[40%]">{me?.first_name || ""}</span>
            </div>
          </div>
        </div>
      </TiltCard>
      <div className="grid grid-cols-3 gap-2 mt-4">
        {([["Send", ArrowUpRight, "send"], ["Receive", ArrowDownLeft, "receive"], ["Swap", Repeat, "swap"]] as [string, any, string][]).map(([l, I, k], i) => (
          <motion.button key={k} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.05 }} whileTap={{ scale: 0.95 }}
            onClick={() => { play("tap"); open(k); }} className={`py-3 rounded-2xl font-medium inline-flex items-center justify-center gap-1.5 ${i === 0 ? "btn-grad" : "glass glass-hover"}`}><I size={17} />{l}</motion.button>
        ))}
      </div>
      {pf?.wallet_status === "frozen" && <div className="mt-4"><ErrorBox msg="This wallet is frozen. Transfers are unavailable." /></div>}
      <SectionTitle>Assets</SectionTitle>
      <div className="space-y-2.5">
        {!pf ? <Skeleton className="h-40" /> : pf.is_empty ? <EmptyWallet open={open} go={go} /> : pf.assets.map((a: any, i: number) => {
          const m = assets && assets.find((x: any) => x.symbol === a.symbol);
          const th = assetTheme(a.symbol);
          return (
            <motion.div key={a.symbol} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} whileTap={{ scale: 0.985 }}
              onClick={() => open({ asset: a.symbol })} className="glass glass-hover cursor-pointer rounded-[20px] p-3.5 flex items-center gap-3" style={{ borderLeft: `3px solid ${th.to}`, opacity: Number(a.amount) === 0 ? 0.6 : 1 }}>
              <AssetIcon symbol={a.symbol} size={46} />
              <div className="flex-1 min-w-0"><div className="font-semibold inline-flex items-center gap-1">{a.symbol}<CopyBtn value={a.symbol} size={12} /></div><div className="text-xs text-mute">Available {fmt(a.amount, 8)}</div></div>
              <div className="text-right"><div className="font-semibold">{usd(a.value)}</div>{m && <Change v={m.change_24h} />}</div>
            </motion.div>
          );
        })}
      </div>
      <SectionTitle action={<button onClick={() => go("activity")} className="text-brand text-sm font-medium inline-flex items-center">View all<ChevronRight size={14} /></button>}>History</SectionTitle>
      <div className="glass rounded-[22px] px-4 py-1">
        {!txs ? <Skeleton className="h-24 my-3" /> : txs.length ? txs.slice(0, 5).map((t: any, i: number) => <TxRow key={t.id} t={t} i={i} onOpen={(x: any) => open({ tx: x })} />) : <Empty title="No operations yet" />}
      </div>
    </div>
  );
}

const FILTERS = [["", "All"], ["received", "Received"], ["sent", "Sent"], ["swap", "Swaps"], ["credit", "Credits"], ["debit", "Debits"], ["adjustment", "Adjustments"]];
export function Activity({ open }: any) {
  const [f, setF] = useState(""); const [q, setQ] = useState(""); const [order, setOrder] = useState("desc");
  const { d, err, reload } = useLoad<any[]>(`/transactions?type=${f}&q=${encodeURIComponent(q)}&order=${order}`);
  return (
    <div className="space-y-4">
      <div className="text-[28px] font-bold tracking-tight">History</div>
      <div className="flex gap-2">
        <div className="relative flex-1"><Search size={16} className="absolute left-3.5 top-4 text-mute" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by asset or ID" className="w-full pl-10 pr-3 py-3.5 rounded-2xl glass outline-none focus:ring-2 focus:ring-brand/60" /></div>
        <button onClick={() => setOrder(order === "desc" ? "asc" : "desc")} className="px-3.5 rounded-2xl glass text-sm font-medium">{order === "desc" ? "Newest" : "Oldest"}</button>
      </div>
      <div className="flex gap-2 overflow-x-auto no-scrollbar">{FILTERS.map(([k, l]) => (
        <button key={k} onClick={() => { setF(k); play("tap"); }} className={`px-3.5 py-2 rounded-full text-sm whitespace-nowrap font-medium chip ${f === k ? "chip-on" : ""}`}>{l}</button>))}</div>
      {err ? <ErrorBox msg={err} retry={reload} /> : !d ? <Skeleton className="h-48" /> : (
        <div className="glass rounded-[22px] px-4 py-1">
          {d.length ? d.map((t: any, i: number) => <TxRow key={t.id} t={t} i={i} onOpen={(x: any) => open({ tx: x })} />) : <Empty title="Nothing here" hint="Try another filter." />}
        </div>
      )}
    </div>
  );
}

const TICKET_ST: Record<string, string> = { open: "Open", in_progress: "In progress", closed: "Closed" };
const Row = ({ l, v, copy }: any) => <div className="flex justify-between items-center py-2.5 border-b border-line/60 last:border-0 text-sm"><span className="text-mute">{l}</span><span className="font-medium text-right break-all ml-4 inline-flex items-center gap-1">{v}{copy ? <CopyBtn value={String(copy)} /> : null}</span></div>;
const Line = ({ icon, label, children }: any) => <div className="flex justify-between items-center py-2.5 border-b border-line/60 last:border-0"><span className="inline-flex items-center gap-2">{icon}{label}</span>{children}</div>;

export function Profile({ me, pf, theme, setTheme }: any) {
  const [prefs, setPrefs] = useState({ transfers: me?.notify_transfers ?? true, announcements: me?.notify_announcements ?? true });
  const [snd, setSnd] = useState<boolean>(soundOn());
  const [msg, setMsg] = useState(""); const [img, setImg] = useState<string | null>(null); const [busy, setBusy] = useState(false); const [sent, setSent] = useState(false);
  const [sheet, setSheet] = useState<string | null>(null);
  const tickets = useLoad<any[]>("/support", [sent]);
  const savePrefs = (p: any) => { setPrefs(p); api("/notifications/preferences", { method: "PUT", body: JSON.stringify(p) }).catch(() => {}); play("tap"); };
  const pick = (e: any) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      const im = new Image();
      im.onload = () => {
        const s = Math.min(1, 900 / Math.max(im.width, im.height));
        const c = document.createElement("canvas");
        c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
        const ctx = c.getContext("2d");
        if (ctx) { ctx.drawImage(im, 0, 0, c.width, c.height); setImg(c.toDataURL("image/jpeg", 0.7)); }
      };
      im.src = String(r.result);
    };
    r.readAsDataURL(f);
  };
  const send = async () => {
    setBusy(true);
    try { await api("/support", { method: "POST", body: JSON.stringify({ subject: "Mini App ticket", message: msg, attachment: img }) }); setMsg(""); setImg(null); setSent(true); toast("Request sent", "ok"); play("ok"); setTimeout(() => setSent(false), 4000); }
    catch (e: any) { toast(e.message, "err"); play("err"); } finally { setBusy(false); }
  };
  const legal: Record<string, string[]> = {
    terms: ["CryptoNOVA is an educational simulator.", "All assets, balances, prices and transactions are virtual (DEMO) and have no real-world value.",
      "You cannot deposit or withdraw real money or cryptocurrency.", "Accounts may be restricted for abuse of the app."],
    privacy: ["We store only what the app needs: your Telegram ID, username, name, profile photo link, language and your virtual operations.",
      "Support requests (and attached images) are visible to the administrators.", "We never ask for passwords, seed phrases or card numbers."],
    security: ["Sign-in is verified by Telegram on the server.", "Sessions expire automatically; the app signs you in again when needed.",
      "We never ask for passwords, seed phrases or card numbers.", "All assets are virtual: nothing here can be withdrawn."],
  };
  const titles: Record<string, string> = { terms: "Terms of Use", privacy: "Privacy Policy", security: "Security" };
  return (
    <div className="space-y-4">
      <div className="text-[28px] font-bold tracking-tight">Profile</div>
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="glass rounded-[26px] overflow-hidden">
        <div className="nova-hero !rounded-none h-24 relative"><div className="hero-grid" /><div className="shine" />
          <div className="orb" style={{ width: 140, height: 140, right: -30, top: -60, background: "rgba(34,211,238,.5)" }} /></div>
        <div className="px-5 pb-5">
          <div className="-mt-10 flex items-end gap-3 mb-3">
            <div className="relative"><div className="absolute -inset-1 rounded-full" style={{ background: "conic-gradient(#A78BFA,#60A5FA,#2DD4BF,#A78BFA)", filter: "blur(.5px)" }} />
              <div className="relative rounded-full p-[3px]" style={{ background: "rgb(var(--bg))" }}><Avatar me={me} size={72} /></div></div>
            <div className="pb-1 min-w-0"><div className="text-xl font-bold tracking-tight truncate">{me?.first_name}</div><div className="text-sm text-mute">{me?.username ? "@" + me.username : "—"}</div></div>
          </div>
          <div className="grid grid-cols-2 gap-2 mb-2">
            <div className="rounded-2xl p-3 bg-line/30"><div className="text-[11px] text-mute">Operations</div><div className="text-lg font-bold tabular-nums">{me?.transactions ?? "—"}</div></div>
            <div className="rounded-2xl p-3 bg-line/30"><div className="text-[11px] text-mute">Account status</div><div className="text-lg font-bold capitalize">{me?.status || "—"}</div></div>
          </div>
        <Row l="Username" v={me?.username ? "@" + me.username : "—"} copy={me?.username} /><Row l="Telegram ID" v={me?.telegram_id} copy={me?.telegram_id} />
        <Row l="Internal ID" v={me?.id} copy={me?.id} /><Row l="Wallet ID" v={pf?.wallet_id || "—"} copy={pf?.wallet_id} />
        <Row l="Registered" v={me && new Date(me.registered_at).toLocaleDateString()} />
        </div>
      </motion.div>

      <div className="glass rounded-[26px] p-5">
        <div className="font-semibold mb-1">Settings</div>
        <Line icon={<Moon size={16} className="text-brand" />} label="Dark theme"><Toggle on={theme === "dark"} onChange={() => setTheme(theme === "dark" ? "light" : "dark")} /></Line>
        <Line icon={<Globe size={16} className="text-brand" />} label="Language"><LangSwitch onChange={(l: string) => { api("/users/me/language", { method: "PUT", body: JSON.stringify({ language: l }) }).catch(() => {}); }} /></Line>
        <Line icon={<BellRing size={16} className="text-brand" />} label="Transfer notifications"><Toggle on={prefs.transfers} onChange={() => savePrefs({ ...prefs, transfers: !prefs.transfers })} /></Line>
        <Line icon={<Megaphone size={16} className="text-brand" />} label="Market notifications"><Toggle on={prefs.announcements} onChange={() => savePrefs({ ...prefs, announcements: !prefs.announcements })} /></Line>
        <Line icon={<Volume2 size={16} className="text-brand" />} label="Sound effects"><Toggle on={snd} onChange={() => { const v = !snd; setSnd(v); setSound(v); if (v) play("ok"); }} /></Line>
        <Line icon={<ShieldCheck size={16} className="text-brand" />} label="Security"><button onClick={() => setSheet("security")} className="text-mute"><ChevronRight size={18} /></button></Line>
        <div className="text-xs text-mute mt-2">Critical system notices are always delivered.</div>
      </div>

      <div className="glass rounded-[26px] p-5">
        <div className="font-semibold mb-2">Support</div>
        <textarea value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Describe your issue" rows={3} className="w-full p-3 rounded-2xl bg-bg/60 border border-line outline-none focus:ring-2 focus:ring-brand/60" />
        <div className="flex items-center gap-2 mt-2">
          <label className="inline-flex items-center gap-1.5 text-sm px-3 py-2 rounded-xl chip cursor-pointer"><ImagePlus size={16} />Attach image<input type="file" accept="image/*" className="hidden" onChange={pick} /></label>
          {img && <div className="relative"><img src={img} alt="" className="w-10 h-10 rounded-lg object-cover" /><button onClick={() => setImg(null)} aria-label="Remove image" className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-bad text-white grid place-items-center"><X size={11} /></button></div>}
        </div>
        <button disabled={!msg.trim() || busy} onClick={send} className="mt-3 w-full py-3 rounded-2xl btn-grad font-medium">{sent ? "Sent ✓" : "Send to support"}</button>
        <div className="text-xs text-mute mt-2">Support will review your request.</div>
        <div className="font-medium mt-4 mb-1 text-sm">My requests</div>
        {Array.isArray(tickets.d) && tickets.d.length ? tickets.d.map((t: any) => (
          <div key={t.id} className="flex items-start justify-between gap-3 py-2 border-b border-line/60 last:border-0">
            <div className="min-w-0"><div className="text-sm truncate">{t.message}</div><div className="text-[11px] text-mute">{new Date(t.created_at).toLocaleString()}</div></div>
            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-brand/15 text-brand shrink-0">{TICKET_ST[t.status] || t.status}</span>
          </div>
        )) : <div className="text-xs text-mute">No requests yet</div>}
      </div>

      <div className="glass rounded-[26px] p-5">
        <div className="font-semibold mb-1">About</div>
        <Row l="Version" v="CryptoNOVA 1.0 · DEMO" />
        <Line label="Terms of Use"><button onClick={() => setSheet("terms")} className="text-mute"><ChevronRight size={18} /></button></Line>
        <Line label="Privacy Policy"><button onClick={() => setSheet("privacy")} className="text-mute"><ChevronRight size={18} /></button></Line>
      </div>
      <div className="text-center text-xs text-mute pb-2">CryptoNOVA is an educational simulator. All assets are virtual.</div>

      <Sheet open={!!sheet} onClose={() => setSheet(null)} title={sheet ? titles[sheet] : ""}>
        <div className="space-y-3 text-sm">{sheet && legal[sheet].map((p) => <p key={p}>{p}</p>)}</div>
      </Sheet>
    </div>
  );
}

export function AssetSheet({ symbol, pf, onClose, open }: any) {
  const [range, setRange] = useState("24H");
  const [aTarget, setATarget] = useState(""); const [aDir, setADir] = useState("above"); const [aTick, setATick] = useState(0);
  const alerts = useLoad<any[]>(symbol ? `/alerts?symbol=${symbol}` : "/config", [aTick]);
  const addAlert = async () => {
    try { await api("/alerts", { method: "POST", body: JSON.stringify({ symbol, target: aTarget, direction: aDir }) }); setATarget(""); setATick(aTick + 1); toast("Alert created", "ok"); play("ok"); }
    catch (e: any) { toast(e.message, "err"); play("err"); }
  };
  const delAlert = async (id: string) => { try { await api(`/alerts/${id}`, { method: "DELETE" }); setATick(aTick + 1); } catch { /* ignore */ } };
  const a = useLoad<any>(symbol ? `/assets/${symbol}` : "/config");
  const h = useLoad<any[]>(symbol ? `/assets/${symbol}/history?range=${range}` : "/config");
  const txs = useLoad<any[]>(symbol ? `/transactions?q=${symbol}` : "/config");
  const bal = pf?.assets.find((x: any) => x.symbol === symbol);
  const th = assetTheme(symbol || "NOVA");
  const go = (s: any) => { onClose(); open(s); };
  return (
    <Sheet open={!!symbol} onClose={onClose} title={symbol || ""}>
      {a.d && symbol && (
        <div className="space-y-4">
          <div className="rounded-[24px] p-4 flex items-center gap-3" style={{ background: `linear-gradient(135deg, ${th.from}30, ${th.to}12)`, border: `1px solid ${th.to}55` }}>
            <AssetIcon symbol={symbol} size={56} />
            <div className="flex-1 min-w-0"><div className="text-lg font-semibold">{a.d.name}</div><DemoTag /></div>
            <div className="text-right"><div className="text-xl font-semibold">{usd(a.d.price)}</div><Change v={a.d.change_24h} /></div>
          </div>
          <div className="glass rounded-[24px] p-4"><Chart data={Array.isArray(h.d) ? h.d.map((p: any) => ({ t: p.t, v: Number(p.p) })) : []} /><RangeTabs v={range} on={setRange} /></div>
          <Card>
            <div className="text-sm text-mute">Your balance</div>
            <div className="text-xl font-semibold">{fmt(bal?.amount || 0, 8)} {symbol}</div>
            <div className="text-sm text-mute mt-3">{a.d.description}</div>
            <div className="mt-3">
              <Row l="Circulating supply" v={fmt(a.d.total_supply, 4)} />
              <Row l="Max supply" v={a.d.max_supply ? fmt(a.d.max_supply, 0) : "Unlimited"} />
            </div>
          </Card>
          <div className="grid grid-cols-3 gap-2">
            <button onClick={() => go("send")} className="py-3.5 rounded-2xl btn-grad font-medium">Send</button>
            <button onClick={() => go("receive")} className="py-3.5 rounded-2xl glass font-medium">Receive</button>
            <button onClick={() => go({ swap: symbol })} className="py-3.5 rounded-2xl glass font-medium">Swap</button>
          </div>
          <div className="glass rounded-[22px] p-4 space-y-3">
            <div className="font-semibold">Price alerts</div>
            <div className="flex gap-2">
              {["above", "below"].map((d) => <button key={d} onClick={() => setADir(d)} className={`px-3.5 py-2 rounded-full text-sm font-medium chip ${aDir === d ? "chip-on" : ""}`}>{d === "above" ? "Above" : "Below"}</button>)}
              <input inputMode="decimal" value={aTarget} onChange={(e) => setATarget(e.target.value.replace(",", "."))} placeholder="Target price" className="flex-1 min-w-0 px-3 py-2 rounded-xl glass outline-none focus:ring-2 focus:ring-brand/60" />
            </div>
            <button disabled={!(Number(aTarget) > 0)} onClick={addAlert} className="w-full py-2.5 rounded-2xl btn-grad font-medium">Add alert</button>
            {Array.isArray(alerts.d) && alerts.d.length > 0 ? alerts.d.map((al: any) => (
              <div key={al.id} className="flex items-center justify-between text-sm py-1.5 border-b border-line/60 last:border-0">
                <span>{al.direction === "above" ? "Above" : "Below"} {al.target}</span>
                <span className="inline-flex items-center gap-2">{al.active ? <button onClick={() => delAlert(al.id)} aria-label="Delete" className="text-mute"><X size={14} /></button> : <span className="text-[11px] text-ok">Triggered</span>}</span>
              </div>
            )) : <div className="text-xs text-mute">No alerts yet</div>}
            <div className="text-[11px] text-mute">Alerts use demo prices.</div>
          </div>
          <div className="glass rounded-[22px] px-4 py-1">
            {Array.isArray(txs.d) && txs.d.length ? txs.d.map((t: any, i: number) => <TxRow key={t.id} t={t} i={i} onOpen={(x: any) => go({ tx: x })} />) : <Empty title={`No ${symbol} operations`} />}
          </div>
        </div>
      )}
    </Sheet>
  );
}
