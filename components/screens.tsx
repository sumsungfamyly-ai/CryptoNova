"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Copy, Repeat, Share2 } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { api, fmt, tg, usd } from "../lib/api";
import { play } from "../lib/sound";
import { toast } from "../lib/toast";
import { copyToClipboard } from "../lib/clipboard";
import { AssetIcon, Card, CopyBtn, Empty, Sheet, StatusBadge, SuccessMark } from "./ui";

export function useLoad<T>(path: string, deps: any[] = []) {
  const [d, setD] = useState<T | null>(null); const [err, setErr] = useState(""); const [n, setN] = useState(0);
  useEffect(() => { setErr(""); api<T>(path).then(setD).catch((e) => setErr(e.message)); }, [path, n, ...deps]);
  return { d, err, reload: () => setN((x) => x + 1) };
}
const TX_LABEL: Record<string, string> = { swap_in: "Swap (received)", swap_out: "Swap (paid)", sent: "Sent", received: "Received", admin_credit: "Admin credit", admin_debit: "Admin debit", issuance: "Token issuance", initial_grant: "Starting balance" };

export function ReceiveSheet({ show, onClose, me, pf }: any) {
  const bot = process.env.NEXT_PUBLIC_BOT_LINK; const link = bot ? `${bot}?startapp=${pf?.wallet_id}` : `cryptonova:${pf?.wallet_id}`;
  const copy = (v: string) => { navigator.clipboard?.writeText(v); tg()?.HapticFeedback?.notificationOccurred("success"); toast("Copied", "ok"); play("tap"); };
  const share = () => tg()?.openTelegramLink ? tg().openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent("Send me virtual tokens on CryptoNOVA")}`) : navigator.share?.({ url: link });
  const Row = ({ l, v }: any) => <div className="flex justify-between items-center py-2 text-sm"><span className="text-mute">{l}</span><button onClick={() => copy(v)} className="font-mono flex items-center gap-1">{v}<Copy size={12} /></button></div>;
  return (<Sheet open={show} onClose={onClose} title="Receive"><div className="space-y-4">
    <Card className="grid place-items-center !py-6"><div className="bg-white p-3 rounded-2xl" style={{ boxShadow: "0 0 0 6px rgba(124,58,237,.18), 0 20px 50px -18px rgba(124,58,237,.8)" }}><QRCodeSVG value={link} size={176} fgColor="#17181C" /></div><div className="text-xs text-mute mt-3">Internal CryptoNOVA link — not a blockchain address</div></Card>
    <Card className="!py-2"><Row l="Username" v={me?.username ? "@" + me.username : "—"} /><Row l="User ID" v={me?.id} /><Row l="Wallet ID" v={pf?.wallet_id} /></Card>
    <div className="grid grid-cols-2 gap-3"><button onClick={() => copy(pf?.wallet_id)} className="py-3 rounded-2xl bg-card border border-line font-medium">Copy ID</button>
      <button onClick={share} className="py-3 rounded-2xl btn-grad font-medium flex items-center justify-center gap-2"><Share2 size={16} />Share</button></div></div></Sheet>);
}

const SLine = ({ l, children, copy }: any) => (
  <div className="flex justify-between items-center gap-4 py-2.5 border-b border-line/60 last:border-0 text-sm">
    <span className="text-mute">{l}</span><span className="text-right break-all font-medium inline-flex items-center gap-1">{children}{copy ? <CopyBtn value={String(copy)} /> : null}</span>
  </div>
);
const copyOne = async (v: string) => { if (await copyToClipboard(v)) { toast("Copied", "ok"); play("tap"); } else toast("Could not copy", "err"); };

export function SendSheet({ show, onClose, pf, me, onDone, openTx, goWallet, onReceive }: any) {
  const [to, setTo] = useState(""); const [rec, setRec] = useState<any>(null); const [sym, setSym] = useState(""); const [amt, setAmt] = useState("");
  const [step, setStep] = useState(0); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false); const [key, setKey] = useState(""); const [done, setDone] = useState<any>(null);
  const cfg = useLoad<any>(show ? "/config" : "/portfolio");
  const recents = useLoad<any[]>(show ? "/transactions/recipients" : "/config");
  const owned: any[] = ((pf && pf.assets) || []).filter((a: any) => Number(a.amount) > 0);
  const cur = owned.find((a: any) => a.symbol === sym) || owned[0];
  const symbol = cur ? cur.symbol : "";
  const bal = Number(cur ? cur.amount : 0);
  useEffect(() => { if (show) { setStep(0); setTo(""); setRec(null); setAmt(""); setErr(""); setDone(null); setKey(crypto.randomUUID()); } }, [show]);
  const fee = cfg.d && cfg.d.fee_enabled ? (Number(amt || 0) * Number(cfg.d.fee_percent)) / 100 : 0;
  const total = Number(amt || 0) + fee;
  const recName = rec ? (rec.username ? "@" + rec.username : rec.id.slice(0, 8)) : "";
  const next = async () => {
    setErr(""); setBusy(true);
    try {
      if (step === 0) { setRec(await api(`/users/lookup?q=${encodeURIComponent(to)}`)); setStep(1); }
      else if (step === 1) {
        if (!symbol) throw new Error("Insufficient balance");
        if (!(Number(amt) > 0)) throw new Error("Enter an amount");
        if (total > bal) throw new Error("Insufficient balance");
        setStep(2);
      } else {
        const r = await api("/transfers", { method: "POST", body: JSON.stringify({ recipient: rec.id, symbol, amount: amt, idempotency_key: key }) });
        setDone(r); tg()?.HapticFeedback?.notificationOccurred("success"); play("ok"); setStep(3); onDone();
      }
    } catch (e: any) { setErr(e.message === "recipient not found" ? "Recipient not found" : e.message); play("err"); } finally { setBusy(false); }
  };
  const viewTx = () => { if (openTx && done) openTx({ id: done.id, type: "sent", direction: "sent", symbol: done.symbol, amount: done.amount, fee: done.fee, from: me && me.username, to: done.recipient, status: done.status, created_at: done.created_at }); };
  const details = done ? `CryptoNOVA (DEMO)\nTransfer: ${done.amount} ${done.symbol} -> @${done.recipient}\n${new Date(done.created_at).toLocaleString()}\nID: ${done.id}\nStatus: ${done.status}` : "";
  return (
    <Sheet open={show} onClose={onClose} title="Send"><div className="space-y-4">
      {step === 0 && <>
        <input autoFocus value={to} onChange={(e) => setTo(e.target.value)} placeholder="@username or internal ID" className="w-full p-4 rounded-2xl glass outline-none focus:ring-2 focus:ring-brand/60" />
        {Array.isArray(recents.d) && recents.d.length > 0 && <div><div className="text-xs text-mute mb-2">Recent</div><div className="flex gap-2 flex-wrap">{recents.d.map((r: any) => <button key={r.username} onClick={() => setTo("@" + r.username)} className="px-3 py-1.5 rounded-full chip text-sm">@{r.username}</button>)}</div></div>}
      </>}
      {step === 1 && (owned.length === 0 ? (
        <div><Empty title="Nothing to send yet" hint="You have no assets yet. Receive your first transfer to start sending." />
          {onReceive && <button onClick={() => { onClose(); onReceive(); }} className="w-full py-3 rounded-2xl btn-grad font-medium">Receive assets</button>}</div>
      ) : <>
        <Card className="flex items-center gap-3"><div className="w-10 h-10 rounded-full btn-grad grid place-items-center">{(rec.username || "?")[0]}</div><div className="flex-1">{recName}</div></Card>
        <div className="flex gap-2 overflow-x-auto no-scrollbar">{owned.map((a: any) => <button key={a.symbol} onClick={() => setSym(a.symbol)} className={`px-3 py-2 rounded-2xl chip flex items-center gap-2 ${symbol === a.symbol ? "chip-on" : ""}`}><AssetIcon symbol={a.symbol} size={22} />{a.symbol}</button>)}</div>
        <input inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value.replace(",", "."))} placeholder="0.00" className="w-full text-3xl font-semibold p-4 rounded-2xl glass outline-none focus:ring-2 focus:ring-brand/60" />
        <div className="flex justify-between text-sm text-mute"><span>Available {fmt(bal, 8)} {symbol}</span><button className="text-brand" onClick={() => setAmt(String(bal))}>Max</button></div>
      </>)}
      {step === 2 && <>
        <div className="text-xs text-mute">Check the details before you confirm.</div>
        <Card className="!py-1">
          <SLine l="Recipient" copy={recName}>{recName}</SLine>
          <SLine l="Asset">{symbol}</SLine>
          <SLine l="Amount" copy={amt}>{amt} {symbol}</SLine>
          <SLine l="Fee">{fee ? `${fee} ${symbol}` : "None"}</SLine>
          <SLine l="Total to be debited">{total} {symbol}</SLine>
        </Card>
        <div className="text-xs text-mute">Virtual transfer inside CryptoNOVA (DEMO). No real assets move.</div>
      </>}
      {step === 3 && done && (
        <div className="space-y-4">
          <div className="text-center"><SuccessMark /><div className="mt-3 text-xl font-semibold">Transfer successful!</div></div>
          <Card className="!py-1">
            <SLine l="Sent" copy={done.amount}>{fmt(done.amount, 8)} {done.symbol}</SLine>
            <SLine l="Recipient" copy={done.recipient}>@{done.recipient}</SLine>
            <SLine l="Date and time">{new Date(done.created_at).toLocaleString()}</SLine>
            <SLine l="Transaction ID" copy={done.id}><span className="font-mono text-xs">{done.id.slice(0, 18)}…</span></SLine>
            <SLine l="Status"><StatusBadge status={done.status} /></SLine>
          </Card>
          <div className="grid grid-cols-2 gap-2">
            <button onClick={viewTx} className="py-3 rounded-2xl btn-grad font-medium">View transaction</button>
            <button onClick={() => copyOne(done.id)} className="py-3 rounded-2xl glass font-medium">Copy ID</button>
          </div>
          <button onClick={() => copyOne(details)} className="w-full py-2.5 rounded-2xl glass text-sm font-medium">Copy details</button>
          <button onClick={() => { onClose(); if (goWallet) goWallet(); }} className="w-full py-3 rounded-2xl glass font-medium">Back to wallet</button>
        </div>
      )}
      {err && <div className="text-bad text-sm text-center">{err}</div>}
      {step < 3 && <button disabled={busy || (step === 0 && !to.trim()) || (step === 1 && !symbol)} onClick={next} className="w-full py-3.5 rounded-2xl btn-grad font-medium disabled:opacity-50">{busy ? "…" : ["Continue", "Review", "Confirm transfer"][step]}</button>}
    </div></Sheet>
  );
}

export function SwapSheet({ show, onClose, pf, assets, preset, onDone }: any) {
  const [from, setFrom] = useState("NUSD"); const [to, setTo] = useState("NBTC"); const [amt, setAmt] = useState(""); const [quote, setQuote] = useState<any>(null);
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false); const [done, setDone] = useState<any>(null); const [key, setKey] = useState("");
  const syms: string[] = (assets || []).map((a: any) => a.symbol);
  const bal = Number(pf?.assets.find((a: any) => a.symbol === from)?.amount || 0);
  useEffect(() => { if (show) { setAmt(""); setQuote(null); setErr(""); setDone(null); setKey(crypto.randomUUID());
    if (preset) { setFrom(preset); setTo(preset === "NUSD" ? "NBTC" : "NUSD"); } } }, [show, preset]);
  useEffect(() => { setQuote(null); setErr("");
    if (!show || !(Number(amt) > 0) || from === to) return;
    const t = setTimeout(() => api(`/swap/quote?from_symbol=${from}&to_symbol=${to}&amount=${amt}`).then(setQuote).catch((e) => setErr(e.message)), 300);
    return () => clearTimeout(t); }, [amt, from, to, show]);
  const [spin, setSpin] = useState(0);
  const flip = () => { setFrom(to); setTo(from); setSpin((x) => x + 180); play("tap"); };
  const confirm = async () => { setBusy(true); setErr("");
    try { const minRecv = (Number(quote.amount_out) * 0.99).toFixed(8);   // 1% slippage tolerance
      setDone(await api("/swap", { method: "POST", body: JSON.stringify({ from_symbol: from, to_symbol: to, amount: amt, min_receive: minRecv, idempotency_key: key }) }));
      tg()?.HapticFeedback?.notificationOccurred("success"); play("ok"); onDone(); }
    catch (e: any) { setErr(e.message); if (e.code === "price_changed") setQuote(null); } finally { setBusy(false); } };
  const Sel = ({ v, on }: any) => <select value={v} onChange={(e) => on(e.target.value)} className="bg-bg border border-line rounded-xl px-3 py-2 font-medium">{syms.map((s) => <option key={s}>{s}</option>)}</select>;
  return (<Sheet open={show} onClose={onClose} title="Swap"><div className="space-y-4">
    {done ? <div className="text-center py-8"><SuccessMark /><div className="text-xl font-semibold mt-3">Swapped</div>
        <div className="text-mute text-sm mt-1">{done.amount_in} {from} → {done.amount_out} {to}</div></div> : <>
      <Card className="space-y-3"><div className="flex items-center justify-between"><span className="text-sm text-mute">You pay</span><Sel v={from} on={setFrom} /></div>
        <input inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value.replace(",", "."))} placeholder="0.00" className="w-full text-3xl font-semibold bg-transparent outline-none" />
        <div className="flex justify-between text-sm text-mute"><span>Available {fmt(bal, 8)} {from}</span><button className="text-brand" onClick={() => setAmt(String(bal))}>Max</button></div></Card>
      <div className="grid place-items-center -my-2"><motion.button onClick={flip} animate={{ rotate: spin }} whileTap={{ scale: 0.88 }} transition={{ type: "spring", stiffness: 300, damping: 18 }} aria-label="Flip" className="relative z-10 w-11 h-11 rounded-full btn-grad grid place-items-center ring-4 ring-[rgb(var(--bg))]"><Repeat size={18} /></motion.button></div>
      <Card className="space-y-2"><div className="flex items-center justify-between"><span className="text-sm text-mute">You receive (estimate)</span><Sel v={to} on={setTo} /></div>
        <div className="text-3xl font-semibold">{quote ? fmt(quote.amount_out, 8) : "—"}</div>
        {quote && <div className="text-xs text-mute">1 {from} ≈ {fmt(quote.rate, 8)} {to} · fee {quote.fee_percent}% ({fmt(quote.fee, 8)} {to}) · DEMO prices</div>}</Card>
      {err && <div className="text-bad text-sm text-center">{err}</div>}
      <button disabled={busy || !quote || Number(amt) > bal} onClick={confirm} className="w-full py-3.5 rounded-2xl btn-grad font-medium disabled:opacity-50">{Number(amt) > bal ? "Insufficient balance" : busy ? "…" : "Confirm swap"}</button>
      <div className="text-xs text-mute text-center">Virtual exchange at demo prices. Min. received is protected (1% tolerance).</div></>}
    {done && <button onClick={onClose} className="w-full py-3.5 rounded-2xl btn-grad font-medium">Done</button>}</div></Sheet>);
}
