/** One brass plate per member. Plates are identical on purpose: that sameness is the anonymity set. */
export function Plates({ count, mine = -1, small }: { count: number; mine?: number; small?: boolean }) {
  if (count === 0) return <p className="muted">The wall is waiting for its first plate.</p>;
  return (
    <ul className={small ? "plates small" : "plates"} aria-label={`${count} members, all shown identically`}>
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className={i === mine ? "plate mine" : "plate"}>
          {small ? null : i === mine ? "you" : "member"}
        </li>
      ))}
    </ul>
  );
}
