import { AtlasBook, KeroSprite } from "./Grove.jsx";
import { TeachArrow } from "./PlantCard.jsx";
// Pause and end-of-level screens. On a finished level it shows a leaf rating
// and the run's stats as a little JSON document.
export default function Overlay({ foe = "Muses", status, paused, onRestart, onResume, title: custom, subtitle, actions, stats, time, stars, grove, children }) {
  if (status === "playing" && !paused) return null;
  const title = paused && status === "playing" ? "Paused"
    : custom ? custom : status === "won" ? "The Grove is safe!" : `The ${foe} got in!`;
  const done = status !== "playing";
  const mins = Math.floor((time || 0) / 60), secs = String(Math.floor((time || 0) % 60)).padStart(2, "0");
  const doc = stats && {
    [`${foe.toLowerCase()}_dropped`]: stats.musesDropped, dew_collected: stats.dewCollected, plants_planted: stats.planted,
    plants_lost: stats.plantsLost, rollbacks_used: stats.rollbacks, time: `${mins}:${secs}`,
    ...(grove ? { atlas_credits_earned: grove.earned } : {}),
    ...(grove?.hard ? { hard_mode: "on" } : {}),
  };
  return (
    <div className={`overlay ${status}`}>
      <h2>{title}</h2>
      {done && subtitle && <div className="subtitle">{subtitle}</div>}
      {done && children}
      {done && stars && (
        <div className="stars" title="1 for winning, 1 for no Rollbacks used, 1 for no plants lost">
          {[1, 2, 3].map((n) => <span key={n} className={n <= stars ? "" : "off"}>🍃</span>)}
        </div>
      )}
      <div className="overlay-row">
      {done && doc && (
        <pre className="stats-card">{"{\n"}{Object.entries(doc).map(([k, v], i, a) => (
          <span key={k}>  <span className="k">"{k}"</span>: <span className="v">{typeof v === "string" ? `"${v}"` : v}</span>{i < a.length - 1 ? "," : ""}{"\n"}</span>
        ))}{"}"}</pre>
      )}
      {done && grove && grove.gift && (
        // after Day One, Kero hops in to introduce the Grove, and a yellow arrow points at it
        <div className="kero-intro">
          <div className="kero-hop"><KeroSprite /></div>
          <div className="kero-intro-says"><b>Kero:</b> Ribbit! I&apos;m Kero. I run the Lily Pad Noodle Bar in the Grove. Every Muse you drop earns an <b>Atlas credit</b>, and I trade credits for power-ups. My first bowl is only <b>10 credits</b> for <b>+25 starting dew</b>, and you just earned enough. Tap the Grove!</div>
        </div>
      )}
      </div>
      {done && grove && (
        <span className={`grove-nudge-wrap${grove.gift ? " teach" : ""}`}>
          {grove.gift && <TeachArrow />}
          <button className="grove-nudge" onClick={grove.onOpen}>
            <AtlasBook size={18} /> +{grove.earned} Atlas credits. <b>Spend your credits for power-ups</b> in the Grove!
          </button>
        </span>
      )}
      {status === "playing"
        ? <button onClick={onResume}>Resume</button>
        : actions ? <div className="overlay-actions">{actions.map((a) => <button key={a.label} onClick={a.onClick}>{a.label}</button>)}</div>
        : <button onClick={onRestart}>Play again</button>}
    </div>
  );
}
