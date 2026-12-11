import { ArrowLeft, CheckCircle, Key, PaperPlaneRight, PushPin, Wallet } from "@phosphor-icons/react/ssr";

const SEATS = [0, 1, 2, 3, 4, 5];

function Plates({ keyed }: { keyed?: boolean }) {
  return (
    <ul className="s-plates">
      {SEATS.map((i) => <li key={i}>{keyed && <Key size={14} weight="fill" aria-hidden />}</li>)}
    </ul>
  );
}

const MOMENTS = [
  {
    title: "The wallet knocks",
    text: "It shows the club's minimum shares. This one visit is public.",
    scene: (
      <>
        <span className="s-wallet knocking"><Wallet size={22} weight="fill" aria-hidden />Your wallet<small><CheckCircle size={14} weight="fill" aria-hidden /> 0.01 share shown</small></span>
        <Plates />
      </>
    ),
  },
  {
    title: "It drops a key and leaves",
    text: "A random key goes in the box. Disconnect the wallet; you will not need it again.",
    scene: (
      <>
        <span className="s-wallet leaving"><Wallet size={22} weight="fill" aria-hidden />Your wallet<small><ArrowLeft size={14} aria-hidden /> goes home</small></span>
        <span className="s-key"><Key size={26} weight="fill" aria-hidden />your key</span>
        <Plates />
      </>
    ),
  },
  {
    title: "The key joins the others",
    text: "On Base the key is one of a group. Nothing marks which one is yours.",
    scene: (
      <>
        <span className="s-gone">no wallet here</span>
        <span className="s-group">Six identical keys</span>
        <Plates keyed />
      </>
    ),
  },
  {
    title: "A proof does the talking",
    text: "Your browser proves it holds one of the keys. A relayer sends your vote or note.",
    scene: (
      <>
        <span className="s-gone">no wallet here</span>
        <span className="s-note"><PushPin size={16} weight="fill" aria-hidden />one of the members<small><PaperPlaneRight size={13} weight="fill" aria-hidden /> sent by the relayer</small></span>
        <Plates keyed />
      </>
    ),
  },
];

/** The privacy model in four drawings that read with no motion: the wallet leaves, the proof stays. */
export function Story() {
  return (
    <ol className="story">
      {MOMENTS.map((m) => (
        <li key={m.title}>
          <div className="stage" aria-hidden>
            <span className="street">Outside</span>
            <span className="inside">Inside</span>
            <span className="frame" />
            {m.scene}
          </div>
          <h3>{m.title}</h3>
          <p>{m.text}</p>
        </li>
      ))}
    </ol>
  );
}
