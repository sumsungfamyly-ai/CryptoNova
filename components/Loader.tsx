"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { RotateCw } from "lucide-react";

/**
 * Animated launch screen.
 * - warp starfield (canvas) that accelerates when loading completes
 * - orbit system with the five NOVA assets circling the logo
 * - letter-by-letter brand reveal, real stage text and a smoothed progress bar
 * - error state with a retry button
 */
type Props = { progress: number; stage: string; error?: string; onRetry?: () => void };

const COINS = [
  { g: "₿", from: "#FBBF24", to: "#EA580C", r: 118, dur: 14, start: 0 },
  { g: "Ξ", from: "#60A5FA", to: "#4F46E5", r: 118, dur: 14, start: 180 },
  { g: "$", from: "#2DD4BF", to: "#0D9488", r: 86, dur: 9, start: 60 },
  { g: "Au", from: "#FDE047", to: "#CA8A04", r: 86, dur: 9, start: 240 },
  { g: "✦", from: "#C4B5FD", to: "#7C3AED", r: 150, dur: 20, start: 120 },
];

function reducedMotion() {
  try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; } catch { return false; }
}

function Starfield({ warp }: { warp: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const warpRef = useRef(warp);
  warpRef.current = warp;
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const ctx = c.getContext("2d"); if (!ctx) return;
    const still = reducedMotion();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let w = 0, h = 0, raf = 0, speed = 0.9;
    const resize = () => { w = c.clientWidth; h = c.clientHeight; c.width = w * dpr; c.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    resize(); window.addEventListener("resize", resize);
    const COLORS = ["255,255,255", "196,181,253", "103,232,249", "255,255,255"];
    const N = Math.round(Math.min(220, (w * h) / 2600));
    const stars = Array.from({ length: N }, () => ({ x: (Math.random() - 0.5) * 2, y: (Math.random() - 0.5) * 2, z: Math.random() * 0.9 + 0.1, pz: 0, c: COLORS[(Math.random() * COLORS.length) | 0] }));
    stars.forEach((s) => (s.pz = s.z));
    const frame = () => {
      const target = warpRef.current ? 14 : 0.9;
      speed += (target - speed) * 0.05;
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2, cy = h * 0.42, f = Math.max(w, h) * 0.5;
      for (const s of stars) {
        s.pz = s.z;
        if (!still) s.z -= 0.0016 * speed;
        if (s.z <= 0.02) { s.x = (Math.random() - 0.5) * 2; s.y = (Math.random() - 0.5) * 2; s.z = 1; s.pz = 1; }
        const sx = cx + (s.x / s.z) * f * 0.5, sy = cy + (s.y / s.z) * f * 0.5;
        const px = cx + (s.x / s.pz) * f * 0.5, py = cy + (s.y / s.pz) * f * 0.5;
        if (sx < -20 || sx > w + 20 || sy < -20 || sy > h + 20) { s.z = 0; continue; }
        const a = Math.min(1, (1 - s.z) * 1.4);
        const size = Math.max(0.5, (1 - s.z) * 2.2);
        ctx.strokeStyle = `rgba(${s.c},${a})`; ctx.lineWidth = size; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(sx + 0.01, sy + 0.01); ctx.stroke();
      }
      if (!still) raf = requestAnimationFrame(frame);
    };
    frame();
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, []);
  return <canvas ref={ref} className="absolute inset-0 w-full h-full" aria-hidden />;
}

/** Smoothly follows the real progress and trickles forward so the bar never looks frozen. */
function useSmooth(target: number) {
  const [v, setV] = useState(0);
  const cur = useRef(0); const tgt = useRef(target); const since = useRef(0);
  useEffect(() => { tgt.current = target; since.current = performance.now(); }, [target]);
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const t = tgt.current;
      const trickle = t >= 1 ? 1 : Math.min(0.97, t + 0.14 * (1 - Math.exp(-(performance.now() - since.current) / 2200)));
      const goal = Math.max(t, trickle);
      cur.current += (goal - cur.current) * (t >= 1 ? 0.16 : 0.06);
      if (t >= 1 && 1 - cur.current < 0.002) cur.current = 1;
      setV(cur.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return v;
}

const LogoMark = ({ size = 84 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-label="CryptoNOVA">
    <defs>
      <linearGradient id="ld-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#C4B5FD" /><stop offset=".5" stopColor="#7C3AED" /><stop offset="1" stopColor="#2563EB" /></linearGradient>
      <linearGradient id="ld-s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#E0E7FF" /></linearGradient>
    </defs>
    <rect width="32" height="32" rx="9" fill="url(#ld-g)" />
    <rect x=".5" y=".5" width="31" height="31" rx="8.5" fill="none" stroke="rgba(255,255,255,.35)" />
    <motion.path d="M16 6l2.2 6.8L25 15l-6.8 2.2L16 26l-2.2-8.8L7 15l6.8-2.2z" fill="url(#ld-s)"
      initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ delay: 0.25, type: "spring", damping: 11, stiffness: 160 }}
      style={{ transformOrigin: "16px 16px" }} />
  </svg>
);

export default function Loader({ progress, stage, error, onRetry }: Props) {
  const p = useSmooth(progress);
  const done = progress >= 1 && !error;
  const pct = Math.round(p * 100);
  const word = "CryptoNOVA".split("");
  return (
    <motion.div className="fixed inset-0 z-[80] overflow-hidden select-none text-white" style={{ background: "#06060C" }}
      initial={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.6, ease: [0.4, 0, 0.2, 1] } }}>
      {/* nebula */}
      <div className="absolute inset-0 loader-nebula" />
      <Starfield warp={done} />
      <div className="absolute inset-0" style={{ background: "radial-gradient(120% 80% at 50% 42%, transparent 40%, rgba(6,6,12,.85) 100%)" }} />

      <div className="relative h-full flex flex-col items-center justify-center px-6" style={{ paddingBottom: "8vh" }}>
        {/* orbit system */}
        <motion.div className="relative" style={{ width: 320, height: 320 }}
          animate={done ? { scale: 1.35, opacity: 0, filter: "blur(6px)" } : { scale: 1, opacity: 1, filter: "blur(0px)" }}
          transition={done ? { duration: 0.7, ease: [0.6, 0, 0.4, 1] } : { duration: 0.4 }}>
          {[86, 118, 150].map((r, i) => (
            <motion.div key={r} className="absolute" style={{ width: r * 2, height: r * 2, left: 160 - r, top: 160 - r }}
              initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.1 + i * 0.12, duration: 0.8, ease: "easeOut" }}>
              <div className="w-full h-full rounded-full loader-ring" style={{ animationDuration: `${30 + i * 12}s`, animationDirection: i % 2 ? "reverse" : "normal" }} />
            </motion.div>
          ))}
          {COINS.map((c, i) => (
            <motion.div key={c.g} className="absolute left-1/2 top-1/2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 + i * 0.1 }}>
              <div className="loader-orbit" style={{ animationDuration: `${c.dur}s`, animationDelay: `-${(c.start / 360) * c.dur}s` }}>
                <div className="loader-coin" style={{ transform: `translate(-50%, -50%) translateY(-${c.r}px)` }}>
                  <div className="loader-counter" style={{ animationDuration: `${c.dur}s`, animationDelay: `-${(c.start / 360) * c.dur}s` }}>
                    <div className="grid place-items-center rounded-full font-semibold" style={{ width: 30, height: 30, fontSize: c.g.length > 1 ? 10 : 14, background: `linear-gradient(135deg,${c.from},${c.to})`, boxShadow: `0 0 18px ${c.to}aa, inset 0 1px 0 rgba(255,255,255,.4)` }}>{c.g}</div>
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
          {/* core */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            <div className="absolute -inset-10 rounded-full loader-core-glow" />
            <motion.div className="absolute -inset-[20px]" initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.35, duration: 0.6 }}>
              <div className="w-full h-full rounded-full loader-halo" />
            </motion.div>
            <motion.div initial={{ scale: 0.3, opacity: 0, rotate: -20 }} animate={{ scale: [0.3, 1.12, 1], opacity: 1, rotate: 0 }} transition={{ duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }}
              className="relative" style={{ filter: "drop-shadow(0 0 26px rgba(139,92,246,.9))" }}>
              <div className="loader-breathe"><LogoMark size={84} /></div>
            </motion.div>
          </div>
        </motion.div>

        {/* brand */}
        <motion.div className="-mt-6 text-center" animate={done ? { y: -10, opacity: 0 } : { y: 0, opacity: 1 }} transition={{ duration: 0.5 }}>
          <div className="text-[34px] font-bold tracking-tight leading-none" aria-label="CryptoNOVA">
            {word.map((ch, i) => (
              <motion.span key={i} className={i >= 6 ? "loader-grad-text" : ""} style={{ display: "inline-block" }}
                initial={{ opacity: 0, y: 18, filter: "blur(8px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ delay: 0.55 + i * 0.045, duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}>{ch}</motion.span>
            ))}
          </div>
          <motion.div className="mt-2 text-[13px] text-white/60 tracking-wide" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1, duration: 0.6 }}>
            Your Digital Assets. Your Universe.
          </motion.div>

          {error ? (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-8 mx-auto max-w-xs rounded-2xl p-4 text-sm"
              style={{ background: "rgba(240,97,109,.12)", border: "1px solid rgba(240,97,109,.45)", boxShadow: "0 0 40px -10px rgba(240,97,109,.6)" }}>
              <div className="text-[#FF9AA2] font-medium">{error}</div>
              {onRetry && <button onClick={onRetry} className="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-xl btn-grad font-medium"><RotateCw size={15} />Try again</button>}
            </motion.div>
          ) : (
            <motion.div className="mt-9 w-[240px] mx-auto" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }}>
              <div className="relative h-[5px] rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,.08)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,.06)" }}>
                <div className="absolute inset-y-0 left-0 rounded-full loader-bar" style={{ width: `${Math.max(3, p * 100)}%` }}>
                  <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-white" style={{ boxShadow: "0 0 12px 4px rgba(167,139,250,.9)" }} />
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between text-[12px]">
                <div className="relative h-4 flex-1 overflow-hidden text-left text-white/70">
                  <AnimatePresence mode="wait">
                    <motion.span key={stage} className="absolute left-0" initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} transition={{ duration: 0.25 }}>{stage}</motion.span>
                  </AnimatePresence>
                </div>
                <span className="font-semibold tabular-nums text-white/90">{pct}%</span>
              </div>
            </motion.div>
          )}
        </motion.div>

        <motion.div className="absolute bottom-0 inset-x-0 text-center text-[11px] text-white/40" style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 22px)" }}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.3 }}>
          <span className="px-1.5 py-0.5 mr-1.5 rounded-md text-[10px] font-semibold tracking-wider" style={{ background: "rgba(112,92,246,.2)", color: "#C4B5FD" }}>DEMO</span>
          Educational simulator · All assets are virtual
        </motion.div>
      </div>

      {/* completion flash */}
      <AnimatePresence>
        {done && (
          <motion.div key="flash" className="absolute left-1/2 top-[42%] rounded-full pointer-events-none" style={{ width: 40, height: 40, marginLeft: -20, marginTop: -20, background: "radial-gradient(circle, rgba(255,255,255,.95), rgba(167,139,250,.7) 35%, rgba(59,130,246,0) 70%)" }}
            initial={{ scale: 0, opacity: 0 }} animate={{ scale: 60, opacity: [0, 1, 0] }} transition={{ duration: 0.9, ease: [0.4, 0, 0.2, 1] }} />
        )}
      </AnimatePresence>
    </motion.div>
  );
}
