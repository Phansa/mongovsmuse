import { useEffect, useRef, useState } from "react";
import { interpretOrders, LABELS, FAVOR_PLANTS } from "../game/orders.js";
import MagentaFace from "./MagentaFace.jsx";

// Magenta's face follows the order log: what was said last, and how long ago.
// "You:" / "Orders:" lines: it's listening; its own lines: it talks (planting ones with a wink);
// a forged order: worried. away: taking a meeting (level 14). status: the game's, for win/loss.
export function magentaMood(line, age, { away, status, sync } = {}) {
  if (away) return "away";
  if (status === "won") return "cheer";
  if (status === "lost") return "sad";
  if (sync >= 0.9) return "hive";
  if (age < 2.5 && line) {
    if (line.startsWith("⚠")) return "worried";
    if (/^(You|Orders):/.test(line)) return "listening";
    if (/Sorry|can't|didn't catch/.test(line)) return "thinking";
    if (/^(Magenta|Gardener):.*(planted|on row|Emergency|Wall)/i.test(line)) return "planting";
  }
  if (age > 6 && sync > 0 && sync < 0.9 && line?.startsWith("⚠")) return "worried";
  return "happy";
}

const GROUPS = [
  { key: "economy", title: "Economy", opts: [["lean", "Lean"], ["balanced", "Balanced"], ["greedy", "Greedy"]] },
  { key: "focus", title: "Focus", opts: [["weakest", "Weakest lane"], ["even", "Spread evenly"]] },
  { key: "style", title: "Style", opts: [["turtle", "Turtle"], ["balanced", "Balanced"], ["glass", "Glass cannon"]] },
  { key: "bombs", title: "Bombs", opts: [["save", "Save for surges"], ["free", "Use freely"]] },
];

// Magenta mode: the player gives the AI gardener standing orders.
// plants: the plants this level has (only those can be a focus); act3: the campaign's Act III,
// where there are no high scores but forged orders can be undone.
export default function MagentaPanel({ orders, setOrders, log, addLog, history, plants, act3, onUndoForged, onCommand, sync = 0, status, away }) {
  const [text, setText] = useState("");
  // when the last log line arrived, so the face can react to it for a moment
  const lastAt = useRef({ n: 0, at: 0 });
  const [, setTick] = useState(0);
  if (log.length !== lastAt.current.n || log[log.length - 1] !== lastAt.current.line) lastAt.current = { n: log.length, line: log[log.length - 1], at: performance.now() };
  useEffect(() => { const id = setInterval(() => setTick((x) => x + 1), 500); return () => clearInterval(id); }, []);
  const last = log[log.length - 1] || "";
  const age = (performance.now() - lastAt.current.at) / 1000;
  const mood = magentaMood(last, age, { away, status, sync });
  const talking = age < 1.6 && /^(Magenta|Gardener):/.test(last);
  const [showRuns, setShowRuns] = useState(false);
  const change = (key, v) => {
    setOrders({ ...orders, [key]: v });
    addLog(`Orders: ${LABELS[key][v]}.`);
  };
  const toggleRow = (r) => {
    const priority = orders.priority.includes(r) ? orders.priority.filter((x) => x !== r) : [...orders.priority, r].sort();
    setOrders({ ...orders, priority });
    addLog(priority.length ? `Orders: protect row${priority.length > 1 ? "s" : ""} ${priority.map((x) => x + 1).join(", ")} first.` : "Orders: no priority rows.");
  };
  const send = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    addLog(`You: ${text.trim()}`);
    // level 15: a command for the game itself ("disconnect"), not an order for the gardener
    if (onCommand && onCommand(text)) { setText(""); return; }
    // interpretOrders may become async (an agent); await keeps that drop-in
    const { orders: next, notes } = await interpretOrders(text, orders);
    setOrders(next);
    addLog(notes.length ? `Magenta: On it. ${notes.map((n) => n[0].toUpperCase() + n.slice(1)).join("; ")}.` : "Magenta: Sorry, I didn't catch that. Try \"wall off row 3\" or \"go greedy\".");
    setText("");
  };
  return (
    <div className="magenta-panel">
      <div className="mg-head"><MagentaFace mood={mood} sync={sync} talking={talking} size={48} title={`Magenta (${mood})`} />
        <span className="mg-head-text"><b>Magenta</b>: you give the orders, the AI gardener plants{act3 ? ". Tap a lane to send help there." : ""}</span>
        {history && <button className={`mg-runs-btn${showRuns ? " on" : ""}`} onClick={() => setShowRuns((v) => !v)}>📈 High scores</button>}
      </div>
      {showRuns && history}
      <div className="mg-groups">
        {GROUPS.map((g) => (
          <div className="mg-group" key={g.key}>
            <span className="mg-title">{g.title}</span>
            {g.opts.map(([v, label]) => (
              <button key={v} className={orders[g.key] === v ? "on" : ""} onClick={() => change(g.key, v)}>{label}</button>
            ))}
          </div>
        ))}
        <div className="mg-group mg-wide">
          <span className="mg-title">Focus plant</span>
          {[[null, "Any"], ...Object.entries(FAVOR_PLANTS).filter(([k]) => !plants || plants.includes(k)).map(([k, p]) => [k, p.label.split(" ").slice(-1)[0]])].map(([k, label]) => (
            <button key={label} className={(orders.favor ?? null) === k ? "on" : ""} title={k ? `Build mostly ${FAVOR_PLANTS[k].label}` : "No favourite plant"}
              onClick={() => { setOrders({ ...orders, favor: k }); addLog(k ? `Orders: focus on ${FAVOR_PLANTS[k].label}.` : "Orders: no favourite plant."); }}>{label}</button>
          ))}
        </div>
        <div className="mg-group">
          <span className="mg-title">Priority rows</span>
          {[0, 1, 2, 3, 4].map((r) => (
            <button key={r} className={orders.priority.includes(r) ? "on" : ""} onClick={() => toggleRow(r)}>{r + 1}</button>
          ))}
        </div>
      </div>
      <form className="mg-order" onSubmit={send}>
        <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.stopPropagation()}
          placeholder='Type an order, e.g. "wall off row 3, save bombs for the boss"' aria-label="Order for the gardener" />
        <button type="submit">Send</button>
      </form>
      <div className="mg-log">
        {log.slice(-4).map((l, i) => <div key={log.length - 4 + i} className={l.startsWith("⚠") ? "forged" : ""}>{l}</div>)}
        {onUndoForged && <button className="mg-undo" onClick={onUndoForged}>↩ Undo forged order</button>}
      </div>
    </div>
  );
}
