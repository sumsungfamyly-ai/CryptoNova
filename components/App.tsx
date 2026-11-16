"use client";
import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Home as HomeIcon, LineChart, User as UserIcon, Wallet as WalletIcon, History as HistoryIcon } from "lucide-react";
import { api, login, tg } from "../lib/api";
import { setLang } from "../lib/i18n";
import { play } from "../lib/sound";
import Toaster from "./Toaster";
import { ReceiveSheet, SendSheet, SwapSheet } from "./screens";
import { ErrorBox, NovaLogo, Splash } from "./ui";
import { Activity, AssetSheet, Home, Markets, NotificationsSheet, Profile, TxSheet, WalletScreen } from "./views";

const TABS: [string, string, any][] = [["home", "Home", HomeIcon], ["markets", "Markets", LineChart], ["wallet", "Wallet", WalletIcon], ["activity", "History", HistoryIcon], ["profile", "Profile", UserIcon]];
type Theme = "light" | "dark";

export default function App() {
  const [ready, setReady] = useState(false); const [fatal, setFatal] = useState("");
  const [tab, setTab] = useState<string>(() => { try { const p = new URLSearchParams(window.location.search).get("tab"); return p && TABS.some((x) => x[0] === p) ? p : "home"; } catch { return "home"; } });
  const [sheet, setSheet] = useState<any>(null); const [me, setMe] = useState<any>(null);
  const [pf, setPf] = useState<any>(null); const [txs, setTxs] = useState<any[] | null>(null); const [assets, setAssets] = useState<any[] | null>(null);
  const [notifs, setNotifs] = useState<any[]>([]); const [seen, setSeen] = useState(0);
  const [theme, setTheme] = useState<Theme>(() => {
    let t: Theme = tg()?.colorScheme === "light" ? "light" : "dark";
    try { const s = localStorage.getItem("nova_theme"); if (s === "light" || s === "dark") t = s; } catch { /* ignore */ }
    return t;
  });
  const changeTheme = (t: Theme) => { setTheme(t); try { localStorage.setItem("nova_theme", t); } catch { /* ignore */ } };

  useEffect(() => {
    const r = document.documentElement;
    r.classList.add("nova-app", "theme-fade");
    r.dataset.theme = theme;
    const c = theme === "dark" ? "#08080E" : "#F4F5FA";
    try { tg()?.setHeaderColor?.(c); tg()?.setBackgroundColor?.(c); } catch { /* ignore */ }
    const id = setTimeout(() => r.classList.remove("theme-fade"), 500);
    return () => clearTimeout(id);
  }, [theme]);

  const reload = useCallback(async () => {
    const [p, t, a, m, n] = await Promise.all([api("/portfolio"), api("/transactions?limit=20"), api("/assets"), api("/users/me"), api("/notifications").catch(() => [])]);
    setPf(p); setTxs(t); setAssets(a); setMe(m); setNotifs(Array.isArray(n) ? n : []);
    if (m.language) setLang(m.language);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        try { setSeen(Number(localStorage.getItem("nova_seen") || 0)); } catch { /* ignore */ }
        tg()?.ready(); tg()?.expand();
        await login(); await reload(); setReady(true);
      } catch (e: any) { setFatal(e.message === "not_in_telegram" ? "Please open CryptoNOVA from Telegram." : "Could not sign in. Please reopen the app."); }
    })();
  }, [reload]);

  const unseen = notifs.filter((n: any) => new Date(n.created_at).getTime() > seen).length;
  const open = (s: any) => {
    if (s === "notifications") { const now = Date.now(); setSeen(now); try { localStorage.setItem("nova_seen", String(now)); } catch { /* ignore */ } }
    setSheet(s);
  };

  if (fatal) return <div className="min-h-screen grid place-items-center p-6"><div className="text-center"><div className="mx-auto w-fit"><NovaLogo size={64} /></div><div className="mt-4"><ErrorBox msg={fatal} /></div></div></div>;
  if (!ready) return <Splash />;
  return (
    <div className="max-w-xl mx-auto px-4 pt-4 safe-b">
      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22 }}>
          {tab === "home" && <Home me={me} pf={pf} assets={assets} txs={txs} go={setTab} open={open} unseen={unseen} />}
          {tab === "markets" && <Markets open={open} />}
          {tab === "wallet" && <WalletScreen pf={pf} txs={txs} assets={assets} go={setTab} open={open} />}
          {tab === "activity" && <Activity open={open} />}
          {tab === "profile" && <Profile me={me} pf={pf} theme={theme} setTheme={changeTheme} />}
        </motion.div>
      </AnimatePresence>

      <nav className="fixed bottom-0 inset-x-0 z-30 nav-glass" style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}>
        <div className="max-w-xl mx-auto grid grid-cols-5 px-2">
          {TABS.map(([k, l, I]) => (
            <button key={k} onClick={() => { setTab(k); play("tap"); }} className="relative py-2.5 flex flex-col items-center gap-0.5 text-[11px]">
              {tab === k && <motion.span layoutId="navpill" className="absolute inset-x-3 top-1 bottom-1 rounded-2xl bg-brand/15" style={{ boxShadow: "0 0 24px rgba(124,58,237,.35)" }} transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
              <motion.span animate={{ scale: tab === k ? 1.18 : 1, y: tab === k ? -1 : 0 }} className={`relative ${tab === k ? "text-brand" : "text-mute"}`}><I size={21} /></motion.span>
              <span className={`relative ${tab === k ? "text-brand font-semibold" : "text-mute"}`}>{l}</span>
            </button>
          ))}
        </div>
      </nav>

      <SendSheet show={sheet === "send"} onClose={() => setSheet(null)} pf={pf} me={me} onDone={reload} openTx={(x: any) => setSheet({ tx: x })} goWallet={() => setTab("wallet")} onReceive={() => setSheet("receive")} />
      <ReceiveSheet show={sheet === "receive"} onClose={() => setSheet(null)} me={me} pf={pf} />
      <SwapSheet show={sheet === "swap" || !!(sheet && sheet.swap)} preset={sheet && sheet.swap} onClose={() => setSheet(null)} pf={pf} assets={assets} onDone={reload} />
      <AssetSheet symbol={sheet && sheet.asset} pf={pf} onClose={() => setSheet(null)} open={open} />
      <TxSheet tx={sheet && sheet.tx} onClose={() => setSheet(null)} />
      <NotificationsSheet show={sheet === "notifications"} onClose={() => setSheet(null)} items={notifs} />
      <Toaster />
    </div>
  );
}
