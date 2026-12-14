// Magenta high scores over time: the best wave, and a bar for each recent run.
export default function MagentaHistory({ runs, best, latest = false }) {
  if (!runs.length) return <div className="mg-history empty">No Magenta runs yet. Your score is the wave you reach.</div>;
  const recent = runs.slice(-12);
  const top = Math.max(best, ...recent.map((r) => r.wave), 1);
  const day = (ms) => new Date(ms).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  return (
    <div className="mg-history">
      <div className="mg-history-head">🏆 High score: wave {best} · {runs.length} run{runs.length === 1 ? "" : "s"}</div>
      <div className="mg-bars" role="img" aria-label={`Last ${recent.length} runs: waves ${recent.map((r) => r.wave).join(", ")}`}>
        {recent.map((r, i) => (
          <div key={r.at + "-" + i} className={`mg-bar${r.wave >= best ? " best" : ""}${latest && i === recent.length - 1 ? " now" : ""}`}
            style={{ height: `${Math.max(8, (r.wave / top) * 100)}%` }}
            title={`${day(r.at)}: wave ${r.wave}, ${r.stopped} stopped, ${Math.floor(r.secs / 60)}:${String(r.secs % 60).padStart(2, "0")}`}>
            <span>{r.wave}</span>
          </div>
        ))}
      </div>
      <div className="mg-history-foot">{day(recent[0].at)} → {day(recent[recent.length - 1].at)}</div>
    </div>
  );
}
