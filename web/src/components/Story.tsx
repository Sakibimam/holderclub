"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { Key, PushPin, Wallet } from "@phosphor-icons/react";

const MOMENTS = [
  { title: "The wallet knocks", text: "It shows the club's minimum shares. This one visit is public." },
  { title: "It drops a key and leaves", text: "A random key goes in the box. Disconnect the wallet; you will not need it again." },
  { title: "The key joins the others", text: "On Base the key is one of a group. Nothing marks which one is yours." },
  { title: "A proof does the talking", text: "Your browser proves it holds one of the keys. A relayer sends the note." },
];
const ease = [0.23, 1, 0.32, 1] as const;
const SEATS = [0, 1, 2, 3, 4, 5];

/** The privacy model, performed: the wallet leaves the door, the proof stays in the room. */
export function Story() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.4 });
  const reduced = useReducedMotion();
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(false);

  useEffect(() => {
    if (!inView || held || reduced) return;
    const t = setTimeout(() => setAt((a) => (a + 1) % MOMENTS.length), 3200);
    return () => clearTimeout(t);
  }, [at, inView, held, reduced]);

  const t = { duration: reduced ? 0 : 0.7, ease };
  return (
    <div className="story" ref={ref}>
      <div className="stage" role="img" aria-label={`${MOMENTS[at].title}. ${MOMENTS[at].text}`}>
        <div className="street"><span>Outside</span></div>
        <div className="inside"><span>Inside the club</span></div>
        <div className="frame"><motion.i animate={{ scaleX: at === 0 || at === 1 ? 0.18 : 1 }} transition={t} /></div>
        <motion.div className="s-wallet" animate={{ left: at === 0 ? "22%" : at === 1 ? "4%" : "-30%", opacity: at < 2 ? 1 : 0 }} transition={t} initial={false}>
          <Wallet size={30} weight="fill" aria-hidden />
          Your wallet
          <small>{at === 0 ? "shows its shares" : "goes home"}</small>
        </motion.div>
        <motion.div className="s-key" animate={{ left: at === 0 ? "26%" : at === 1 ? "58%" : "72%", top: at === 2 || at === 3 ? "72%" : "46%", scale: at === 0 ? 0.95 : 1, opacity: at === 1 ? 1 : 0 }} transition={t} initial={false}>
          <Key size={34} weight="fill" aria-hidden />
        </motion.div>
        <motion.ul className="s-plates" animate={{ opacity: at >= 1 ? 1 : 0.35 }} transition={t}>
          {SEATS.map((i) => (
            <motion.li key={i} layout={!reduced} animate={{ opacity: i === 5 && at < 2 ? 0 : 1, scale: i === 5 && at < 2 ? 0.95 : 1 }} transition={t} />
          ))}
        </motion.ul>
        <AnimatePresence>
          {at === 3 && (
            <motion.div className="s-note" initial={{ opacity: 0, y: reduced ? 0 : 24, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0 }} transition={t}>
              <PushPin size={20} weight="fill" aria-hidden />
              <p>one of the members</p>
              <small>sent by the relayer</small>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <ol className="moments">
        {MOMENTS.map((m, i) => (
          <li key={m.title}>
            <button type="button" aria-current={i === at ? "step" : undefined} onClick={() => { setAt(i); setHeld(true); }}>
              <b>{m.title}</b>
              <span>{m.text}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
