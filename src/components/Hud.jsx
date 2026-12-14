import { PLANTS } from "../game/config.js";
import PlantCard, { TeachArrow } from "./PlantCard.jsx";
import { foeName } from "../game/quotes.js";

export default function Hud({ snap, selected, onPick, highlight, onRootAccess, meters }) {
  const foe = foeName(snap.foe ?? snap.act2);
  const ra = snap.rootAccess; // -1 used, 0 ready, >0 seconds to charge
  // with lots of cards (8+), they go compact so the HUD stays at two rows on desktop
  const many = Object.keys(PLANTS).filter((k) => !snap.plants || snap.plants.includes(k)).length + (snap.act2 || snap.act3 ? 1 : 0) >= 8; // the Act II meters take a card's width
  return (
    <div className={`hud${many ? " many" : ""}${snap.act2 ? " act2" : ""}`}>
      <div className={`dew${meters ? " teach" : ""}`} aria-label="Dew">
        <span className="drop" />
        <span className="dew-count">{snap.dew}</span>
      </div>
      {snap.act2 && (
        <div className="act2-meters">
          <div className={`watts${meters ? " teach" : ""}`} title="Watts: made by Thermal Moss on Heat Vents">⚡ <b>{snap.watts}</b></div>
          <div className="smog" title={`Smog ${Math.round(snap.smog * 100)}%: every plant makes dew and fires ${Math.round(snap.smog * 100)}% slower. Watt plants (⚡) ignore it.`}>
            <span>Smog {Math.round(snap.smog * 100)}%</span>
            <span className="smog-power">plants at {100 - Math.round(snap.smog * 100)}% power</span>
            <span className="smog-bar"><span style={{ width: `${snap.smog * 100}%` }} /></span>
          </div>
        </div>
      )}
      {snap.act3 && (
        <div className="act3-meters" title={`Sync ${Math.round(snap.sync * 100)}%: how much of Magenta the Coalition can hear. The higher it is, the slower Magenta thinks.`}>
          <span>Sync {Math.round(snap.sync * 100)}%</span>
          <span className="sync-note">{snap.sync >= 0.5 ? "Magenta is seeing things" : snap.sync > 0 ? "Magenta thinks slower" : "Magenta is all yours"}</span>
          <span className="sync-bar"><span style={{ width: `${snap.sync * 100}%` }} /></span>
        </div>
      )}
      <div className="cards">
      {Object.entries(PLANTS).filter(([key, d]) => !d.noCard && (!snap.plants || snap.plants.includes(key))).map(([key, def], i) => (
        <PlantCard
          key={key}
          type={key}
          def={def}
          selected={selected === key}
          affordable={snap.dew >= def.cost && (snap.watts ?? 0) >= (def.wattCost || 0)}
          cooldown={snap.cooldowns?.[key]}
          hotkey={i < 9 ? i + 1 : null}
          highlight={highlight === key}
          onPick={(e) => onPick(e, key)}
        />
      ))}
      <button className={`card recall${selected === "recall" ? " selected" : ""}${highlight === "recall" ? " teach" : ""}`} onPointerDown={(e) => onPick(e, "recall")}>
        {highlight === "recall" && <TeachArrow />}
        <span className="recall-icon">↩</span>
        <span className="name">Recall</span>
      </button>
      {ra !== null && ra !== undefined && <button className={`card root-access${ra === 0 ? " ready" : ""}${ra < 0 ? " used" : ""}`} disabled={ra !== 0 || snap.status !== "playing"}
        onClick={onRootAccess} title="Root Access (R): once per level, time stops and every enemy gets poked">
        <span className="ra-icon">☝</span>
        <span className="name">Root Access</span>
        <span className="ra-state">{ra < 0 ? "used" : ra > 0 ? `${Math.ceil(ra)}s` : "READY!"}</span>
      </button>}
      </div>
      <div className="wave">
        <div className="wave-labels">
          <span>{snap.endless ? `${snap.label || "Atlas Infinite"} · Wave ${snap.wave}` : snap.act3 ? "Bot invasion" : snap.act2 ? "Tusker stampede" : "Muse incursion"}</span>
          <span>{snap.endless ? `${snap.stats.musesDropped} ${foe} dropped` : `${snap.left} ${foe} left`}</span>
        </div>
        <div className="wave-bar">
          <div className="fill" style={{ width: `${Math.max(3, snap.progress * 100)}%` }} />
          {snap.checkpointAt !== null && <>
            <span className={`flag${snap.progress >= snap.checkpointAt ? " passed" : ""}`} style={{ left: `${snap.checkpointAt * 100}%` }} title="Checkpoint surge">⚑</span>
            {snap.eventAt !== null && snap.eventAt !== undefined && <span className={`flag event${snap.progress >= snap.eventAt ? " passed" : ""}`} style={{ left: `${snap.eventAt * 100}%` }} title="Something big happens here">★</span>}
            <span className={`flag final${snap.finalAt !== null && snap.progress >= snap.finalAt ? " passed" : ""}`} style={{ left: `${(snap.finalAt ?? 1) * 100}%` }} title={snap.finalAt !== null ? "Final wave" : "Final push"}>⚑</span>
          </>}
        </div>
        {snap.countdown > 0 && <div className="hint">{foe} arrive in {snap.countdown}s. {snap.label === "Magenta" || snap.act3 ? "The gardener is planting." : "Plant Mongo Leafs first!"}</div>}
      </div>
    </div>
  );
}
