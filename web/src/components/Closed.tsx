import { DoorCheck } from "./DoorCheck";

/** A club room before the club contract is published: what happens here, and the door check that already works. */
export function Closed({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="split">
      <div>
        <h2>{title}</h2>
        {children}
      </div>
      <DoorCheck />
    </section>
  );
}
