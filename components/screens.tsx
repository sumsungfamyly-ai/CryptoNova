"use client";
import { useEffect, useState } from "react";
import { Copy, Repeat, Share2 } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { api, fmt, tg, usd } from "../lib/api";
import { play } from "../lib/sound";
import { toast } from "../lib/toast";
import { AssetIcon, Card, Sheet } from "./ui";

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
    <Card className="grid place-items-center !py-6"><div className="bg-white p-3 rounded-2xl"><QRCodeSVG value={link} size={176} fgColor="#17181C" /></div><div className="text-xs text-mute mt-3">Internal CryptoNOVA link — not a blockchain address</div></Card>
    <Card className="!py-2"><Row l="Username" v={me?.username ? "@" + me.username : "—"} /><Row l="User ID" v={me?.id} /><Row l="Wallet ID" v={pf?.wallet_id} /></Card>
    <div className="grid grid-cols-2 gap-3"><button onClick={() => copy(pf?.wallet_id)} className="py-3 rounded-2xl bg-card border border-line font-medium">Copy ID</button>
      <button onClick={share} className="py-3 rounded-2xl btn-grad font-medium flex items-center justify-center gap-2"><Share2 size={16} />Share</button></div></div></Sheet>);
}

export function SendSheet({ show, onClose, pf, onDone }: any) {
  const [to, setTo] = useState(""); const [rec, setRec] = useState<any>(null); const [sym, setSym] = useState("NUSD"); const [amt, setAmt] = useState("");
  const [step, setStep] = useState(0); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false); const [key, setKey] = useState("");
  const cfg = useLoad<any>(show ? "/config" : "/portfolio"); const recents = useLoad<any[]>(show ? "/transactions/recipients" : "/config"); const bal = Number(pf?.assets.find((a: any) => a.symbol === sym)?.amount || 0);
  useEffect(() => { if (show) { setStep(0); setTo(""); setRec(null); setAmt(""); setErr(""); setKey(crypto.randomUUID()); } }, [show]);
  const fee = cfg.d?.fee_enabled ? (Number(amt || 0) * Number(cfg.d.fee_percent)) / 100 : 0;
  const next = async () => { setErr(""); setBusy(true);
    try { if (step === 0) { setRec(await api(`/users/lookup?q=${encodeURIComponent(to)}`)); setStep(1); }
      else if (step === 1) { if (!(Number(amt) > 0)) throw new Error("Enter an amount"); if (Number(amt) + fee > bal) throw new Error("Insufficient balance"); setStep(2); }
      else { await api("/transfers", { method: "POST", body: JSON.stringify({ recipient: rec.id, symbol: sym, amount: amt, idempotency_key: key }) }); tg()?.HapticFeedback?.notificationOccurred("success"); play("ok"); setStep(3); onDone(); } }
    catch (e: any) { setErr(e.message === "recipient not found" ? "Recipient not found" : e.message); } finally { setBusy(false); } };
  return (<Sheet open={show} onClose={onClose} title="Send"><div className="space-y-4">
    {step === 0 && <><input autoFocus value={to} onChange={(e) => setTo(e.target.value)} placeholder="@username or internal ID" className="w-full p-4 rounded-2xl bg-card border border-line outline-none focus:border-brand" />
      {Array.isArray(recents.d) && recents.d.length > 0 && <div><div className="text-xs text-mute mb-2">Recent</div><div className="flex gap-2 flex-wrap">{recents.d.map((r: any) => <button key={r.username} onClick={() => setTo("@" + r.username)} className="px-3 py-1.5 rounded-full bg-card border border-line text-sm">@{r.username}</button>)}</div></div>}</>}
    {step === 1 && <><Card className="flex items-center gap-3"><div className="w-10 h-10 rounded-full btn-grad grid place-items-center">{(rec.username || "?")[0]}</div><div>@{rec.username || rec.id.slice(0, 8)}</div></Card>
      <div className="flex gap-2 overflow-x-auto">{pf?.assets.map((a: any) => <button key={a.symbol} onClick={() => setSym(a.symbol)} className={`px-3 py-2 rounded-2xl border flex items-center gap-2 ${sym === a.symbol ? "border-brand bg-brand/10" : "bg-card border-line"}`}><AssetIcon symbol={a.symbol} size={22} />{a.symbol}</button>)}</div>
      <input inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value.replace(",", "."))} placeholder="0.00" className="w-full text-3xl font-semibold p-4 rounded-2xl bg-card border border-line outline-none focus:border-brand" />
      <div className="flex justify-between text-sm text-mute"><span>Available {fmt(bal, 8)} {sym}</span><button className="text-brand" onClick={() => setAmt(String(bal))}>Max</button></div></>}
    {step === 2 && <Card><div className="text-sm text-mute">You send</div><div className="text-3xl font-semibold">{amt} {sym}</div>
      <div className="mt-3 space-y-1 text-sm"><div className="flex justify-between"><span className="text-mute">To</span><span>@{rec.username || rec.id.slice(0, 8)}</span></div>
        <div className="flex justify-between"><span className="text-mute">Fee</span><span>{fee ? `${fee} ${sym}` : "None"}</span></div>
        <div className="flex justify-between"><span className="text-mute">Total</span><span className="font-medium">{Number(amt) + fee} {sym}</span></div></div>
      <div className="text-xs text-mute mt-3">Virtual transfer inside CryptoNOVA (DEMO). No real assets move.</div></Card>}
    {step === 3 && <div className="text-center py-8"><div className="text-5xl mb-3">✓</div><div className="text-xl font-semibold">Sent</div><div className="text-mute text-sm mt-1">{amt} {sym} → @{rec.username}</div></div>}
    {err && <div className="text-bad text-sm text-center">{err}</div>}
    <button disabled={busy || (step === 0 && !to.trim())} onClick={step === 3 ? onClose : next} className="w-full py-3.5 rounded-2xl btn-grad font-medium disabled:opacity-50">{busy ? "…" : ["Continue", "Review", "Confirm transfer", "Done"][step]}</button></div></Sheet>);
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
  const flip = () => { setFrom(to); setTo(from); };
  const confirm = async () => { setBusy(true); setErr("");
    try { const minRecv = (Number(quote.amount_out) * 0.99).toFixed(8);   // 1% slippage tolerance
      setDone(await api("/swap", { method: "POST", body: JSON.stringify({ from_symbol: from, to_symbol: to, amount: amt, min_receive: minRecv, idempotency_key: key }) }));
      tg()?.HapticFeedback?.notificationOccurred("success"); play("ok"); onDone(); }
    catch (e: any) { setErr(e.message); if (e.code === "price_changed") setQuote(null); } finally { setBusy(false); } };
  const Sel = ({ v, on }: any) => <select value={v} onChange={(e) => on(e.target.value)} className="bg-bg border border-line rounded-xl px-3 py-2 font-medium">{syms.map((s) => <option key={s}>{s}</option>)}</select>;
  return (<Sheet open={show} onClose={onClose} title="Swap"><div className="space-y-4">
    {done ? <div className="text-center py-8"><div className="text-5xl mb-3">✓</div><div className="text-xl font-semibold">Swapped</div>
        <div className="text-mute text-sm mt-1">{done.amount_in} {from} → {done.amount_out} {to}</div></div> : <>
      <Card className="space-y-3"><div className="flex items-center justify-between"><span className="text-sm text-mute">You pay</span><Sel v={from} on={setFrom} /></div>
        <input inputMode="decimal" value={amt} onChange={(e) => setAmt(e.target.value.replace(",", "."))} placeholder="0.00" className="w-full text-3xl font-semibold bg-transparent outline-none" />
        <div className="flex justify-between text-sm text-mute"><span>Available {fmt(bal, 8)} {from}</span><button className="text-brand" onClick={() => setAmt(String(bal))}>Max</button></div></Card>
      <div className="grid place-items-center -my-2"><button onClick={flip} className="w-10 h-10 rounded-full bg-card border border-line grid place-items-center text-brand"><Repeat size={18} /></button></div>
      <Card className="space-y-2"><div className="flex items-center justify-between"><span className="text-sm text-mute">You receive (estimate)</span><Sel v={to} on={setTo} /></div>
        <div className="text-3xl font-semibold">{quote ? fmt(quote.amount_out, 8) : "—"}</div>
        {quote && <div className="text-xs text-mute">1 {from} ≈ {fmt(quote.rate, 8)} {to} · fee {quote.fee_percent}% ({fmt(quote.fee, 8)} {to}) · DEMO prices</div>}</Card>
      {err && <div className="text-bad text-sm text-center">{err}</div>}
      <button disabled={busy || !quote || Number(amt) > bal} onClick={confirm} className="w-full py-3.5 rounded-2xl btn-grad font-medium disabled:opacity-50">{Number(amt) > bal ? "Insufficient balance" : busy ? "…" : "Confirm swap"}</button>
      <div className="text-xs text-mute text-center">Virtual exchange at demo prices. Min. received is protected (1% tolerance).</div></>}
    {done && <button onClick={onClose} className="w-full py-3.5 rounded-2xl btn-grad font-medium">Done</button>}</div></Sheet>);
}
