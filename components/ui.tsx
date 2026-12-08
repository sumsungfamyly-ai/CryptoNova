"use client";
import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useDragControls } from "framer-motion";

export const EASE = [0.22, 1, 0.36, 1] as const;
export const SPRING = { type: "spring", stiffness: 380, damping: 36, mass: 0.9 } as const;
import { Area, AreaChart, ResponsiveContainer, Tooltip, YAxis } from "recharts";
import { Check, Sparkles, X } from "lucide-react";
import { copyToClipboard } from "../lib/clipboard";
import { play } from "../lib/sound";
import { toast } from "../lib/toast";

export const NovaLogo = ({ size = 28 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-label="CryptoNOVA">
    <rect width="32" height="32" rx="9" fill="rgb(var(--ink))" />
    <path d="M16 6l2.2 6.8L25 15l-6.8 2.2L16 26l-2.2-8.8L7 15l6.8-2.2z" fill="rgb(var(--bg))" />
  </svg>
);

/** Colour identity of every asset: NBTC orange, NETH blue, NGOLD gold, NOVA violet, NUSD teal. */
export const ASSET_THEME: Record<string, { from: string; to: string; glyph: string }> = {
  NUSD: { from: "#2DD4BF", to: "#0D9488", glyph: "$" },
  NBTC: { from: "#FBBF24", to: "#EA580C", glyph: "₿" },
  NETH: { from: "#60A5FA", to: "#4F46E5", glyph: "Ξ" },
  NOVA: { from: "#C4B5FD", to: "#7C3AED", glyph: "✦" },
  NGOLD: { from: "#FDE047", to: "#CA8A04", glyph: "Au" },
};
export const assetTheme = (symbol: string) => ASSET_THEME[symbol] || { from: "#A78BFA", to: "#6D28D9", glyph: symbol.replace(/^N/, "").slice(0, 2) };

export const AssetIcon = ({ symbol, size = 40 }: { symbol: string; size?: number }) => {
  const th = assetTheme(symbol);
  return (
    <div style={{ width: size, height: size, background: `linear-gradient(135deg,${th.from},${th.to})`, fontSize: size * (th.glyph.length > 1 ? 0.32 : 0.42) }}
      className="rounded-full grid place-items-center text-white font-semibold shrink-0 select-none">{th.glyph}</div>
  );
};

export const Card = ({ children, className = "", onClick }: any) => (
  <motion.div whileTap={onClick ? { scale: 0.985 } : undefined} transition={SPRING} onClick={onClick} className={`glass rounded-[22px] p-4 ${onClick ? "glass-hover cursor-pointer" : ""} ${className}`}>{children}</motion.div>
);
export const Skeleton = ({ className = "" }: { className?: string }) => <div className={`skeleton ${className}`} />;

export const Empty = ({ title, hint }: { title: string; hint?: string }) => (
  <div className="text-center py-10">
    <div className="mx-auto mb-3 w-14 h-14 rounded-full grid place-items-center border border-line"><Sparkles size={20} className="text-mute" /></div>
    <div className="font-medium">{title}</div>
    {hint && <div className="text-mute text-sm mt-1">{hint}</div>}
  </div>
);

export const ErrorBox = ({ msg, retry }: { msg: string; retry?: () => void }) => (
  <div className="glass rounded-[22px] p-4 text-center" style={{ borderColor: "rgba(240,97,109,.45)" }}>
    <div className="text-bad font-medium">{msg}</div>
    {retry && <button onClick={retry} className="mt-3 font-medium underline underline-offset-4">Try again</button>}
  </div>
);

export const Change = ({ v }: { v?: string | null }) => v == null ? <span className="text-mute text-sm">—</span> : (
  <span className={`inline-block text-xs font-semibold px-1.5 py-0.5 rounded-md ${Number(v) >= 0 ? "bg-ok/15 text-ok" : "bg-bad/15 text-bad"}`}>{Number(v) >= 0 ? "+" : ""}{v}%</span>
);
export const DemoTag = () => <span className="text-[9px] font-mono font-medium tracking-[0.18em] px-1.5 py-0.5 rounded border border-line text-mute">DEMO</span>;

const ST: Record<string, [string, string]> = {
  completed: ["Completed", "bg-ok/15 text-ok"], pending: ["Pending", "bg-amber-400/15 text-amber-400"],
  failed: ["Failed", "bg-bad/15 text-bad"], cancelled: ["Cancelled", "bg-line text-mute"],
};
export const StatusBadge = ({ status }: { status: string }) => {
  const [label, cls] = ST[status] || [status, "bg-line text-mute"];
  return <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${cls}`}>{label}</span>;
};

export function Toggle({ on, onChange }: { on: boolean; onChange: () => void }) {
  return (
    <button role="switch" aria-checked={on} onClick={onChange} className={`relative w-11 h-[26px] rounded-full transition-colors duration-300 ${on ? "bg-ink" : "bg-line"}`}>
      <motion.span animate={{ x: on ? 18 : 0 }} transition={{ type: "spring", stiffness: 600, damping: 38 }} className="absolute top-[3px] left-[3px] w-5 h-5 rounded-full shadow-sm" style={{ background: "rgb(var(--bg))" }} />
    </button>
  );
}

/** Counts smoothly from the previous value to the new one. */
export function AnimatedNumber({ value, format }: { value: number; format: (n: number) => string }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    const start = from.current;
    if (start === value) return;
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / 700);
      const v = start + (value - start) * (1 - Math.pow(1 - k, 3));
      from.current = v;
      setShown(v);
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{format(shown)}</>;
}

/** Tiny trend line for market cards. */
export function Sparkline({ data, w = 64, h = 30 }: { data: number[]; w?: number; h?: number }) {
  const gid = "sp" + useId().replace(/:/g, "");
  if (data.length < 2) return <div style={{ width: w, height: h }} />;
  const min = Math.min(...data), max = Math.max(...data), span = max - min || 1;
  const pts = data.map((v, i) => [(i / (data.length - 1)) * w, h - 3 - ((v - min) / span) * (h - 6)]);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  const c = data[data.length - 1] >= data[0] ? "#22C997" : "#F0616D";
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="shrink-0">
      <defs><linearGradient id={gid} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c} stopOpacity=".35" /><stop offset="1" stopColor={c} stopOpacity="0" /></linearGradient></defs>
      <path d={`${d} L${w},${h} L0,${h} Z`} fill={`url(#${gid})`} />
      <path d={d} fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ChartTip({ active, payload, mask }: any) {
  if (!active || !payload || !payload.length) return null;
  const p = payload[0];
  return (
    <div className="glass rounded-xl px-3 py-2 text-xs">
      <div className="font-semibold">{mask ? "••••" : Number(p.value).toLocaleString("en-US", { maximumFractionDigits: 6 })}</div>
      <div className="text-mute">{new Date(p.payload.t).toLocaleString()}</div>
    </div>
  );
}

export function Chart({ data, h = 170, mask = false }: { data: { t: string; v: number }[]; h?: number; mask?: boolean }) {
  const gid = "cg" + useId().replace(/:/g, "");
  if (data.length < 2) return <Empty title="Not enough data yet" hint="The chart fills in as prices are recorded." />;
  const c = data[data.length - 1].v >= data[0].v ? "#22C997" : "#F0616D";
  return (
    <div style={{ height: h }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
          <defs><linearGradient id={gid} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c} stopOpacity={0.16} /><stop offset="1" stopColor={c} stopOpacity={0} /></linearGradient></defs>
          <YAxis hide domain={["auto", "auto"]} />
          <Tooltip content={<ChartTip mask={mask} />} cursor={{ stroke: c, strokeOpacity: 0.35, strokeDasharray: "3 3" }} />
          <Area type="monotone" dataKey="v" stroke={c} strokeWidth={1.75} fill={`url(#${gid})`} dot={false}
            activeDot={{ r: 4, stroke: "rgb(var(--bg))", strokeWidth: 2, fill: c }} animationDuration={700} animationEasing="ease-out" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function Sheet({ open, onClose, title, children }: any) {
  const drag = useDragControls();
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [open, onClose]);
  return (
    <AnimatePresence>{open && (<>
      <motion.div className="fixed inset-0 z-40 bg-black/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25, ease: EASE }} onClick={onClose} />
      <motion.div className="fixed inset-x-0 bottom-0 z-50 max-w-xl mx-auto max-h-[92vh] overflow-y-auto no-scrollbar rounded-t-[28px] border-t border-line px-5 pb-10 will-change-transform"
        style={{ background: "rgb(var(--bg))" }}
        initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%", transition: { duration: 0.28, ease: EASE } }} transition={SPRING}
        drag="y" dragControls={drag} dragListener={false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.7 }}
        onDragEnd={(_: any, i: any) => { if (i.offset.y > 110 || i.velocity.y > 650) onClose(); }}>
        <div className="sticky top-0 z-10 -mx-5 px-5 pt-3 pb-3 mb-2 cursor-grab active:cursor-grabbing" style={{ touchAction: "none", background: "rgb(var(--bg))" }}
          onPointerDown={(e) => drag.start(e)}>
          <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-line" />
          <div className="flex items-center justify-between">
            <div className="text-lg font-semibold tracking-tight">{title}</div>
            <button onPointerDown={(e) => e.stopPropagation()} onClick={onClose} aria-label="Close" className="p-2 rounded-full bg-line/60 press"><X size={15} /></button>
          </div>
        </div>
        {children}
      </motion.div></>)}
    </AnimatePresence>
  );
}

/** Thin segmented bar showing how the portfolio is split between assets. */
export function AllocationBar({ items }: { items: { symbol: string; value: number }[] }) {
  const total = items.reduce((s, x) => s + x.value, 0);
  if (!total) return null;
  const parts = items.filter((x) => x.value > 0).sort((a, b) => b.value - a.value);
  return (
    <div>
      <div className="flex h-1.5 rounded-full overflow-hidden gap-[2px]">
        {parts.map((x, i) => (
          <motion.div key={x.symbol} className="h-full origin-left" style={{ width: `${(x.value / total) * 100}%`, background: assetTheme(x.symbol).to }}
            initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.1 + i * 0.06, duration: 0.7, ease: EASE }} />
        ))}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2.5">
        {parts.map((x) => (
          <div key={x.symbol} className="flex items-center gap-1.5 text-[11px]"><span className="w-1.5 h-1.5 rounded-full" style={{ background: assetTheme(x.symbol).to }} /><span className="text-mute">{x.symbol}</span><span className="tabular-nums">{((x.value / total) * 100).toFixed(1)}%</span></div>
        ))}
      </div>
    </div>
  );
}

export const RANGES = ["1H", "24H", "7D", "30D", "90D", "ALL"];
export const RangeTabs = ({ v, on }: { v: string; on: (r: string) => void }) => { const RANGE_ID = useId().replace(/:/g, ""); return (
  <div className="flex gap-1 mt-3">{RANGES.map((r) => (
    <button key={r} onClick={() => on(r)} className={`relative flex-1 text-[11px] py-1.5 rounded-lg font-medium transition-colors duration-200 ${v === r ? "text-bg" : "text-mute"}`}>
      {v === r && <motion.span layoutId={`range-${RANGE_ID}`} className="absolute inset-0 rounded-lg bg-ink" transition={SPRING} />}
      <span className="relative">{r}</span></button>))}</div>
); };

/** Branded loading screen: logo with glow, floating particles, shimmer bar. */
export function Splash() {
  const dots = Array.from({ length: 16 }, (_, i) => i);
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center overflow-hidden" style={{ background: "rgb(var(--bg))" }}>
      <div className="absolute inset-0" style={{ background: "radial-gradient(50% 40% at 50% 45%, rgba(124,58,237,.38), transparent 70%)" }} />
      {dots.map((i) => (
        <span key={i} className="absolute rounded-full" style={{ left: `${(i * 37) % 100}%`, bottom: `${(i * 13) % 40}%`, width: 3 + (i % 3), height: 3 + (i % 3),
          background: i % 2 ? "#A78BFA" : "#22D3EE", boxShadow: `0 0 10px ${i % 2 ? "#A78BFA" : "#22D3EE"}`, animation: `floatUp ${5 + (i % 5)}s linear ${(i % 7) * 0.6}s infinite` }} />
      ))}
      <div className="relative text-center">
        <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", damping: 14 }} className="mx-auto w-fit"><NovaLogo size={76} /></motion.div>
        <div className="mt-4 text-2xl font-semibold tracking-wide glow-text">CryptoNOVA</div>
        <div className="mt-1 text-xs text-mute">Your Digital Assets. Your Universe.</div>
        <div className="skeleton mx-auto mt-6 h-1 w-40" />
      </div>
    </div>
  );
}

/** Two stacked rounded cards. */
export const CopyIcon = ({ size = 14 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="9" y="9" width="12" height="12" rx="3" /><path d="M15 9V6a3 3 0 0 0-3-3H6a3 3 0 0 0-3 3v6a3 3 0 0 0 3 3h3" />
  </svg>
);

/** Copy button: icon -> check mark + "Copied" toast, then back to the icon. Never use it for secrets. */
export function CopyBtn({ value, className = "", size = 14 }: { value: string; className?: string; size?: number }) {
  const [done, setDone] = useState(false);
  const onClick = async (e: any) => {
    e.stopPropagation();
    if (await copyToClipboard(value)) { setDone(true); toast("Copied", "ok"); play("tap"); setTimeout(() => setDone(false), 1600); }
    else toast("Could not copy", "err");
  };
  return (
    <button type="button" onClick={onClick} aria-label="Copy" className={`inline-flex items-center justify-center p-1 rounded-md text-mute hover:text-ink align-middle ${className}`}>
      <AnimatePresence mode="wait" initial={false}>
        {done
          ? <motion.span key="ok" initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.4, opacity: 0 }} className="text-ok inline-flex"><Check size={size} /></motion.span>
          : <motion.span key="cp" initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} className="inline-flex"><CopyIcon size={size} /></motion.span>}
      </AnimatePresence>
    </button>
  );
}

/** Animated "done" mark: glow burst + drawn check. */
export function SuccessMark({ size = 84 }: { size?: number }) {
  return (
    <div className="relative mx-auto" style={{ width: size, height: size }}>
      <motion.div className="absolute inset-0 rounded-full" style={{ background: "radial-gradient(circle, rgba(34,201,151,.5), transparent 70%)" }}
        initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: [0.6, 1.6, 1.3], opacity: [0, 1, 0.7] }} transition={{ duration: 0.9 }} />
      <motion.svg viewBox="0 0 52 52" width={size} height={size} className="relative" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", damping: 12 }}>
        <circle cx="26" cy="26" r="23" fill="rgba(34,201,151,.15)" stroke="#22C997" strokeWidth="2.5" />
        <motion.path d="M15 27l8 8 14-16" fill="none" stroke="#22C997" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"
          initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.25, duration: 0.45 }} />
      </motion.svg>
    </div>
  );
}
