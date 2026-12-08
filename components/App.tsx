"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Home as HomeIcon, LineChart, User as UserIcon, Wallet as WalletIcon, History as HistoryIcon } from "lucide-react";
import { api, login, tg } from "../lib/api";
import { setLang } from "../lib/i18n";
import { play } from "../lib/sound";
import { haptic } from "../lib/haptic";
import Toaster from "./Toaster";
import Loader from "./Loader";
import { ReceiveSheet, SendSheet, SwapSheet } from "./screens";
import { Backdrop } from "./ui";
import { Activity, AssetSheet, Home, Markets, NotificationsSheet, Profile, TxSheet, WalletScreen } from "./views";

const TABS: [string, string, any][] = [["home", "Home", HomeIcon], ["markets", "Markets", LineChart], ["wallet", "Wallet", WalletIcon], ["activity", "History", HistoryIcon], ["profile", "Profile", UserIcon]];
type Theme = "light" | "dark";
const MIN_SPLASH_MS = 2400; // let the launch animation play out even on fast connections
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const pageVariants = {
  enter: (d: number) => ({ opacity: 0, x: d * 28, filter: "blur(6px)" }),
  center: { opacity: 1, x: 0, filter: "blur(0px)" },
  exit: (d: number) => ({ opacity: 0, x: d * -20, filter: "blur(4px)" }),
};

export default function App() {
  const [ready, setReady] = useState(false); const [fatal, setFatal] = useState("");
  const [boot, setBoot] = useState({ p: 0.04, stage: "Connecting to Telegram…" });
  const [splash, setSplash] = useState(true);
  const [tab, setTabRaw] = useState<string>(() => { try { const p = new URLSearchParams(window.location.search).get("tab"); return p && TABS.some((x) => x[0] === p) ? p : "home"; } catch { return "home"; } });
  const dir = useRef(1);
  const tabRef = useRef(tab); tabRef.current = tab;
  const setTab = useCallback((k: string) => {
    const cur = tabRef.current;
    if (cur === k) return;
    dir.current = TABS.findIndex((x) => x[0] === k) >= TABS.findIndex((x) => x[0] === cur) ? 1 : -1;
    haptic.select();
    try { window.scrollTo({ top: 0, behavior: "smooth" }); } catch { /* ignore */ }
    setTabRaw(k);
  }, []);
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
    const c = splash ? "#06060C" : theme === "dark" ? "#07070D" : "#F3F4FB";
    try { tg()?.setHeaderColor?.(c); tg()?.setBackgroundColor?.(c); } catch { /* ignore */ }
    const id = setTimeout(() => r.classList.remove("theme-fade"), 500);
    return () => clearTimeout(id);
  }, [theme, splash]);

  const reload = useCallback(async () => {
    const [p, t, a, m, n] = await Promise.all([api("/portfolio"), api("/transactions?limit=20"), api("/assets"), api("/users/me"), api("/notifications").catch(() => [])]);
    setPf(p); setTxs(t); setAssets(a); setMe(m); setNotifs(Array.isArray(n) ? n : []);
    if (m.language) setLang(m.language);
  }, []);

  useEffect(() => {
    (async () => {
      const t0 = performance.now();
      try {
        try { setSeen(Number(localStorage.getItem("nova_seen") || 0)); } catch { /* ignore */ }
        tg()?.ready(); tg()?.expand();
        await sleep(350);
        setBoot({ p: 0.22, stage: "Signing in securely…" });
        await login();
        setBoot({ p: 0.48, stage: "Loading your portfolio…" });
        await reload();
        setBoot({ p: 0.82, stage: "Syncing markets…" });
        await sleep(Math.max(0, MIN_SPLASH_MS - (performance.now() - t0)));
        setBoot({ p: 1, stage: "Welcome aboard!" });
        await sleep(900); // completion flash + warp
        haptic.ok();
        setReady(true); setSplash(false);
      } catch (e: any) {
        haptic.err();
        setFatal(e.message === "not_in_telegram" ? "Please open CryptoNOVA from Telegram." : "Could not sign in. Please reopen the app.");
      }
    })();
  }, [reload]);

  const unseen = notifs.filter((n: any) => new Date(n.created_at).getTime() > seen).length;
  const open = (s: any) => {
    if (s === "notifications") { const now = Date.now(); setSeen(now); try { localStorage.setItem("nova_seen", String(now)); } catch { /* ignore */ } }
    haptic.tap();
    setSheet(s);
  };

  return (
    <>
      <Backdrop />
      {ready && (
        <div className="max-w-xl mx-auto px-4 pt-4 safe-b">
          <AnimatePresence mode="wait" custom={dir.current} initial={false}>
            <motion.div key={tab} custom={dir.current} variants={pageVariants} initial="enter" animate="center" exit="exit" transition={{ duration: 0.26, ease: [0.2, 0.8, 0.2, 1] }}>
              {tab === "home" && <Home me={me} pf={pf} assets={assets} txs={txs} go={setTab} open={open} unseen={unseen} />}
              {tab === "markets" && <Markets open={open} />}
              {tab === "wallet" && <WalletScreen pf={pf} txs={txs} assets={assets} go={setTab} open={open} me={me} />}
              {tab === "activity" && <Activity open={open} />}
              {tab === "profile" && <Profile me={me} pf={pf} theme={theme} setTheme={changeTheme} />}
            </motion.div>
          </AnimatePresence>

          <motion.nav className="fixed bottom-0 inset-x-0 z-30 px-3 pointer-events-none" style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 10px)" }}
            initial={{ y: 120, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.25, type: "spring", stiffness: 260, damping: 26 }}>
            <div className="pointer-events-auto max-w-xl mx-auto nav-island rounded-[26px] grid grid-cols-5 p-1.5">
              {TABS.map(([k, l, I]) => {
                const on = tab === k;
                return (
                  <button key={k} onClick={() => { setTab(k); play("tap"); }} aria-current={on ? "page" : undefined} className="relative h-[54px] flex flex-col items-center justify-center gap-0.5 text-[10.5px] rounded-[20px]">
                    {on && <motion.span layoutId="navpill" className="absolute inset-0 rounded-[20px] nav-pill" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                    <motion.span animate={{ scale: on ? 1.08 : 1, y: on ? -1 : 0 }} transition={{ type: "spring", stiffness: 500, damping: 28 }} className={`relative ${on ? "text-white" : "text-mute"}`}>
                      <I size={20} strokeWidth={on ? 2.4 : 2} />
                    </motion.span>
                    <span className={`relative leading-none ${on ? "text-white font-semibold" : "text-mute font-medium"}`}>{l}</span>
                  </button>
                );
              })}
            </div>
          </motion.nav>

          <SendSheet show={sheet === "send"} onClose={() => setSheet(null)} pf={pf} me={me} onDone={reload} openTx={(x: any) => setSheet({ tx: x })} goWallet={() => setTab("wallet")} onReceive={() => setSheet("receive")} />
          <ReceiveSheet show={sheet === "receive"} onClose={() => setSheet(null)} me={me} pf={pf} />
          <SwapSheet show={sheet === "swap" || !!(sheet && sheet.swap)} preset={sheet && sheet.swap} onClose={() => setSheet(null)} pf={pf} assets={assets} onDone={reload} />
          <AssetSheet symbol={sheet && sheet.asset} pf={pf} onClose={() => setSheet(null)} open={open} />
          <TxSheet tx={sheet && sheet.tx} onClose={() => setSheet(null)} />
          <NotificationsSheet show={sheet === "notifications"} onClose={() => setSheet(null)} items={notifs} />
        </div>
      )}
      <AnimatePresence>
        {(splash || fatal) && <Loader key="boot" progress={boot.p} stage={boot.stage} error={fatal} onRetry={() => window.location.reload()} />}
      </AnimatePresence>
      <Toaster />
    </>
  );
}
