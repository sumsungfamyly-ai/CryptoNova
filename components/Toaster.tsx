"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { onToast, type Toast } from "../lib/toast";
import { haptic } from "../lib/haptic";

const LIFE = 2600;
const TONE: Record<string, { c: string; glow: string }> = {
  ok: { c: "#22C997", glow: "rgba(34,201,151,.45)" },
  err: { c: "#F0616D", glow: "rgba(240,97,109,.45)" },
  info: { c: "#8B5CF6", glow: "rgba(139,92,246,.45)" },
};

/** Glass notification pills that drop in from the top with a countdown line. */
export default function Toaster() {
  const [items, setItems] = useState<Toast[]>([]);
  useEffect(() => onToast((t) => {
    setItems((p: Toast[]) => [...p.slice(-2), t]);
    if (t.kind === "err") haptic.err(); else if (t.kind === "ok") haptic.ok();
    setTimeout(() => setItems((p: Toast[]) => p.filter((x) => x.id !== t.id)), LIFE);
  }), []);
  return (
    <div className="fixed inset-x-0 z-[70] flex flex-col items-center gap-2 pointer-events-none px-4" style={{ top: "calc(env(safe-area-inset-top, 0px) + 12px)" }}>
      <AnimatePresence>
        {items.map((t) => {
          const tone = TONE[t.kind] || TONE.info;
          return (
            <motion.div key={t.id} layout initial={{ opacity: 0, y: -24, scale: 0.9, filter: "blur(6px)" }} animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -14, scale: 0.95, filter: "blur(4px)" }} transition={{ type: "spring", stiffness: 420, damping: 30 }}
              className="glass relative overflow-hidden rounded-2xl pl-3 pr-4 py-2.5 text-sm font-medium flex items-center gap-2.5 max-w-sm"
              style={{ boxShadow: `var(--shadow), 0 10px 30px -12px ${tone.glow}` }}>
              <span className="grid place-items-center w-7 h-7 rounded-full shrink-0" style={{ background: `${tone.c}22`, color: tone.c }}>
                {t.kind === "ok" ? <CheckCircle2 size={16} /> : t.kind === "err" ? <AlertTriangle size={16} /> : <Info size={16} />}
              </span>
              <span>{t.msg}</span>
              <motion.span className="absolute left-0 bottom-0 h-[2px]" style={{ background: tone.c }} initial={{ width: "100%" }} animate={{ width: "0%" }} transition={{ duration: LIFE / 1000, ease: "linear" }} />
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
