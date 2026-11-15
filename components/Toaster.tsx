"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import { onToast, type Toast } from "../lib/toast";

/** Glass notification cards that slide in from the top. */
export default function Toaster() {
  const [items, setItems] = useState<Toast[]>([]);
  useEffect(() => onToast((t) => {
    setItems((p: Toast[]) => [...p, t]);
    setTimeout(() => setItems((p: Toast[]) => p.filter((x) => x.id !== t.id)), 2600);
  }), []);
  return (
    <div className="fixed top-3 inset-x-0 z-[70] flex flex-col items-center gap-2 pointer-events-none px-4">
      <AnimatePresence>
        {items.map((t) => (
          <motion.div key={t.id} initial={{ opacity: 0, y: -18, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -10 }}
            className="glass rounded-2xl px-4 py-2.5 text-sm flex items-center gap-2 max-w-sm">
            {t.kind === "ok" ? <CheckCircle2 size={18} className="text-ok" /> : t.kind === "err" ? <AlertTriangle size={18} className="text-bad" /> : <Info size={18} className="text-brand" />}
            <span>{t.msg}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
