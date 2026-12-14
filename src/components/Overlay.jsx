export default function Overlay({ status, paused, onRestart, onResume, title: custom, actions }) {
  if (status === "playing" && !paused) return null;
  const title = paused && status === "playing" ? "Paused"
    : custom ? custom : status === "won" ? "The Grove is safe!" : "The Muses got in!";
  return (
    <div className={`overlay ${status}`}>
      <h2>{title}</h2>
      {status === "playing"
        ? <button onClick={onResume}>Resume</button>
        : actions ? <div className="overlay-actions">{actions.map((a) => <button key={a.label} onClick={a.onClick}>{a.label}</button>)}</div>
        : <button onClick={onRestart}>Play again</button>}
    </div>
  );
}
