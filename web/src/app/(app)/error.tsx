"use client";

export default function ReadError({ reset }: { reset: () => void }) {
  return (
    <main className="room">
      <h1 className="room-title">Base did not answer</h1>
      <p className="lede">The public RPC refused or timed out while reading the club. Your keys and tickets are untouched.</p>
      <button type="button" className="btn brass" onClick={reset}>Read again</button>
    </main>
  );
}
