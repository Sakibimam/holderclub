import { Clubs } from "@/components/Clubs";

export default function Home() {
  return (
    <main>
      <section className="hero">
        <h1>
          The club knows you hold.
          <br />
          <em>It never learns which one you are.</em>
        </h1>
        <p>
          Show your tokenized shares at the door once. Inside, every note you pin and every perk you claim is a zero knowledge
          proof from <b>one of the members</b>, sent by a relayer, with no wallet attached.
        </p>
        <ol className="how">
          <li><span>1</span> Your wallet shows the minimum share balance and drops an anonymous key in the box.</li>
          <li><span>2</span> The key joins the club&apos;s Semaphore group on Base. Disconnect the wallet.</li>
          <li><span>3</span> Your browser proves membership for each action. Sell the shares and the seat closes.</li>
        </ol>
      </section>
      <Clubs />
    </main>
  );
}
