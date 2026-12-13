import { PLANTS } from "../game/config.js";
import PlantCard from "./PlantCard.jsx";

export default function Hud({ snap, selected, setSelected }) {
  const toggle = (key) => setSelected(selected === key ? null : key);
  return (
    <div className="hud">
      <div className="dew" aria-label="Dew">
        <span className="drop" />
        <span className="dew-count">{snap.dew}</span>
      </div>
      {Object.entries(PLANTS).map(([key, def]) => (
        <PlantCard
          key={key}
          type={key}
          def={def}
          selected={selected === key}
          affordable={snap.dew >= def.cost}
          onSelect={() => toggle(key)}
        />
      ))}
      <button className={`card recall${selected === "recall" ? " selected" : ""}`} onClick={() => toggle("recall")}>
        <span className="recall-icon">↩</span>
        <span className="name">Recall</span>
      </button>
      <div className="wave">
        <div className="wave-labels">
          <span>Muse incursion</span>
          <span>{snap.left} Muses left</span>
        </div>
        <div className="wave-bar"><div style={{ width: `${Math.max(6, snap.progress * 100)}%` }} /></div>
        {snap.countdown > 0 && <div className="hint">Muses arrive in {snap.countdown}s. Plant Mongo Leafs first!</div>}
      </div>
    </div>
  );
}
