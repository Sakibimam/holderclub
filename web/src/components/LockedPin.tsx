import { LockKey, PushPin } from "@phosphor-icons/react/ssr";
import { RULES } from "@/lib/chain";

/** The composer as a visitor meets it: shut, with the shape of the note a member would pin. */
export function LockedPin({ composer }: { composer?: boolean }) {
  return (
    <div className="locked">
      {composer && (
        <div className="composer">
          <label htmlFor="note-locked">Pin a note</label>
          <textarea id="note-locked" disabled rows={3} placeholder="Members write here once seated." />
          <div className="composer-row">
            <span className="soft">0 of {RULES.maxNoteBytes}</span>
            <span className="btn quiet" aria-disabled="true"><LockKey size={18} aria-hidden /> Members only</span>
          </div>
        </div>
      )}
      <figure className="note ghost">
        <PushPin size={18} weight="fill" aria-hidden />
        <p>Your words here, up to {RULES.maxNoteBytes} bytes.</p>
        <figcaption>one of the members, {RULES.notesPerDay} a day</figcaption>
      </figure>
    </div>
  );
}
