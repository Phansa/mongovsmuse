export default function Overlay({ status, paused, onRestart, onResume }) {
  if (status === "playing" && !paused) return null;
  const title = paused && status === "playing" ? "Paused"
    : status === "won" ? "The Grove is safe!" : "The Muses got in!";
  return (
    <div className={`overlay ${status}`}>
      <h2>{title}</h2>
      {status === "playing"
        ? <button onClick={onResume}>Resume</button>
        : <button onClick={onRestart}>Play again</button>}
    </div>
  );
}
