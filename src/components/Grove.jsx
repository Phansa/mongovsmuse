import { Fragment, useEffect, useRef, useState } from "react";
import { drawLeafPlant, drawBraceSprout } from "../game/sprites.js";
import { GOLD, setGoldSkins } from "../game/skins.js";
import { POWERUPS, KERO_LINES, groveSave, buy, canBuy, setPowerUp, isOn, goldSkinsOn } from "../game/grove.js";
import { pick } from "../game/quotes.js";
import { TeachArrow } from "./PlantCard.jsx";

// The Atlas credits icon: a little green atlas (a book of maps), drawn here, no logo.
export function AtlasBook({ size = 20 }) {
  return (
    <svg className="atlas-book" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
      <path d="M4 4.5 Q4 3 5.5 3 H19 V19 H5.5 Q4 19 4 20.5 Z" fill="#1f8a5b" stroke="#0c3d28" strokeWidth="1.2" />
      <path d="M4 20.5 Q4 19 5.5 19 H19 V21.5 H5.5 Q4 21.5 4 20.5 Z" fill="#f3e6c4" stroke="#0c3d28" strokeWidth="1" />
      {/* a map on the cover: a meridian, a parallel and a route */}
      <circle cx="12" cy="10.5" r="4.6" fill="#8fe3b9" stroke="#f5d36b" strokeWidth="1" />
      <path d="M12 5.9 V15.1 M7.4 10.5 H16.6" stroke="#0c3d28" strokeWidth=".7" />
      <path d="M8.6 8.4 Q11 9.6 12.6 8.2 T15.6 12.6" stroke="#c2410c" strokeWidth=".9" fill="none" strokeDasharray="1.2 .9" />
    </svg>
  );
}

// A live drawing of a golden skin, for its row on the menu.
function SkinPreview({ type }) {
  const ref = useRef(null);
  useEffect(() => {
    let id;
    const draw = (now) => {
      const ctx = ref.current?.getContext("2d");
      if (ctx) {
        ctx.clearRect(0, 0, 64, 64);
        (type === "brace" ? drawBraceSprout : drawLeafPlant)(ctx, 32, 30, 0.7, now / 1000, false, false, null, GOLD);
      }
      id = requestAnimationFrame(draw);
    };
    id = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(id);
  }, [type]);
  return <canvas ref={ref} className="skin-preview" width={64} height={64} aria-hidden="true" />;
}

// Kero, the toad behind the counter (an original design: round, olive, with a headband engraved { leaf }).
function Kero({ talking }) {
  return (
    <g className={`kero${talking ? " talking" : ""}`}>
      <ellipse cx="200" cy="200" rx="62" ry="44" fill="#6f8f3a" stroke="#2f3f14" strokeWidth="3" />
      <ellipse cx="200" cy="212" rx="40" ry="26" fill="#d9d59a" />
      {/* arms resting on the counter */}
      <ellipse cx="146" cy="236" rx="16" ry="9" fill="#6f8f3a" stroke="#2f3f14" strokeWidth="3" />
      <ellipse cx="254" cy="236" rx="16" ry="9" fill="#6f8f3a" stroke="#2f3f14" strokeWidth="3" />
      {/* head */}
      <ellipse cx="200" cy="152" rx="58" ry="36" fill="#7a9c40" stroke="#2f3f14" strokeWidth="3" />
      {[[168, 168], [214, 140], [232, 162], [180, 136]].map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4" fill="#5d7a2c" />)}
      {/* bulging eyes */}
      {[170, 230].map((x) => (
        <g key={x}>
          <circle cx={x} cy="124" r="18" fill="#7a9c40" stroke="#2f3f14" strokeWidth="3" />
          <circle cx={x} cy="124" r="11" fill="#f4d35e" />
          <rect className="pupil" x={x - 7} y="121" width="14" height="6" rx="3" fill="#1d1d1d" />
          <rect className="lid" x={x - 19} y="105" width="38" height="0" fill="#6f8f3a" />
        </g>
      ))}
      {/* headband: cloth band with a metal plate engraved { leaf } (the Grove's own emblem), worn above the eyes */}
      <g transform="translate(0 -17)">
      <path d="M252 112 Q272 108 282 120 Q270 118 262 126 Q268 112 252 118 Z" fill="#1f3f6b" stroke="#0e2240" strokeWidth="1.5" />
      <path d="M252 116 Q276 124 280 140 Q268 130 258 134 Q264 124 252 120 Z" fill="#1f3f6b" stroke="#0e2240" strokeWidth="1.5" />
      <path d="M144 116 Q200 98 256 116 L254 130 Q200 112 146 130 Z" fill="#1f3f6b" stroke="#0e2240" strokeWidth="2" />
      <rect x="168" y="100" width="64" height="26" rx="4" fill="#c9d2dc" stroke="#55606c" strokeWidth="2" />
      <rect x="171" y="103" width="58" height="20" rx="3" fill="none" stroke="#eef3f7" strokeWidth="1" opacity=".8" />
      {[[172, 106], [228, 106], [172, 120], [228, 120]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="1.6" fill="#7b8794" />)}
      <text x="200" y="119.5" textAnchor="middle" fontSize="17" fontWeight="800" fill="#3d4a57" fontFamily="monospace">{"{   }"}</text>
      <g transform="rotate(-28 200 113)">
        <path d="M200 103.5 Q208 109 200 122.5 Q192 109 200 103.5 Z" fill="#3fa34d" stroke="#3d4a57" strokeWidth="1.3" />
        <path d="M200 106 V121" stroke="#3d4a57" strokeWidth=".9" />
        <path d="M200 110 L203.5 107.5 M200 114 L196.5 111.5 M200 117 L203 115" stroke="#3d4a57" strokeWidth=".7" />
      </g>
      </g>
      {/* mouth */}
      <path className="mouth-shut" d="M160 166 Q200 186 240 166" stroke="#2f3f14" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <path className="mouth-open" d="M164 166 Q200 196 236 166 Q200 178 164 166 Z" fill="#7a2e2e" stroke="#2f3f14" strokeWidth="3" />
      <ellipse cx="156" cy="160" rx="7" ry="4" fill="#e69a8d" opacity=".55" />
      <ellipse cx="244" cy="160" rx="7" ry="4" fill="#e69a8d" opacity=".55" />
    </g>
  );
}

// Kero on his own (no shop around him), for when he hops onto the screen after Day One.
export function KeroSprite({ talking = true }) {
  return (
    <svg className="kero-sprite" viewBox="124 70 152 184" aria-hidden="true"><Kero talking={talking} /></svg>
  );
}

function Scene({ talking }) {
  const lanterns = [40, 100, 160, 240, 300, 360];
  return (
    <svg className="grove-scene" viewBox="0 0 400 290" role="img" aria-label="Kero the toad behind the counter of the Lily Pad Noodle Bar in Mossgate Village">
      <defs>
        <linearGradient id="gv-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2b2a6b" /><stop offset=".55" stopColor="#c0587a" /><stop offset="1" stopColor="#f2a65a" />
        </linearGradient>
        <linearGradient id="gv-wood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a0683a" /><stop offset="1" stopColor="#6b3f20" />
        </linearGradient>
      </defs>
      <rect width="400" height="290" fill="url(#gv-sky)" />
      {/* village on the hillside: round canopy trees and tiled roofs */}
      <path d="M0 150 Q60 110 120 135 Q190 95 260 130 Q330 100 400 128 V290 H0 Z" fill="#244a3a" />
      {[[30, 128, 26], [92, 118, 22], [330, 112, 28], [380, 124, 20], [270, 116, 18]].map(([x, y, r], i) => (
        <g key={i}><rect x={x - 3} y={y} width="6" height="22" fill="#3b2a1a" /><circle cx={x} cy={y - 4} r={r} fill="#2f7a4a" /><circle cx={x - r / 3} cy={y - r / 2} r={r / 2} fill="#3d9a5d" /></g>
      ))}
      {[[130, 132], [196, 122], [250, 136]].map(([x, y], i) => (
        <g key={i}>
          <rect x={x - 18} y={y} width="36" height="22" fill="#e8d7b0" />
          <path d={`M${x - 26} ${y + 2} Q${x} ${y - 20} ${x + 26} ${y + 2} Z`} fill="#8b3a3a" />
          <rect x={x - 5} y={y + 8} width="10" height="14" fill="#f9d77e" />
        </g>
      ))}
      {/* lantern string */}
      <path d="M0 30 Q100 60 200 34 Q300 60 400 30" stroke="#3a2a1a" strokeWidth="1.5" fill="none" />
      {lanterns.map((x, i) => {
        const y = 30 + 20 * Math.sin(((x % 200) / 200) * Math.PI) + 6;
        return <g key={x} className="lantern" style={{ animationDelay: `${i * 0.4}s` }}><line x1={x} y1={y - 6} x2={x} y2={y} stroke="#3a2a1a" /><ellipse cx={x} cy={y + 9} rx="8" ry="10" fill="#ff8a3d" /><ellipse cx={x} cy={y + 9} rx="4" ry="6" fill="#ffd27a" /></g>;
      })}
      {/* the noodle bar: posts, roof and curtain */}
      <rect x="40" y="70" width="12" height="200" fill="url(#gv-wood)" />
      <rect x="348" y="70" width="12" height="200" fill="url(#gv-wood)" />
      <path d="M20 78 L200 54 L380 78 L372 84 L28 84 Z" fill="#5a3a24" stroke="#2c1a0e" strokeWidth="2" />
      <rect x="110" y="82" width="180" height="20" rx="3" fill="#f3ead3" stroke="#5a3a24" strokeWidth="2" />
      <text x="200" y="97" textAnchor="middle" fontSize="13" fontWeight="800" fill="#5a3a24" letterSpacing="2" fontFamily="Georgia, serif">LILY PAD NOODLES</text>
      {/* short shop curtains on either side of the sign */}
      {[60, 84, 292, 316].map((x) => <rect key={x} x={x} y="86" width="22" height="30" fill="#1e5a8c" stroke="#0e2f4c" strokeWidth="1.5" />)}
      <g transform="translate(20 26) scale(0.9)"><Kero talking={talking} /></g>
      {/* counter, bowls and steam */}
      <rect x="20" y="238" width="360" height="18" rx="4" fill="#c98b4f" stroke="#6b3f20" strokeWidth="2" />
      <rect x="30" y="256" width="340" height="34" fill="url(#gv-wood)" />
      {[[90, 1], [310, 2]].map(([x, k]) => (
        <g key={x}>
          <path d={`M${x - 22} 230 Q${x} 254 ${x + 22} 230 Z`} fill="#f2efe6" stroke="#8a8370" strokeWidth="2" />
          <rect x={x - 22} y="228" width="44" height="4" rx="2" fill="#e0b25c" />
          <path className="steam" style={{ animationDelay: `${k * 0.7}s` }} d={`M${x - 6} 222 q-6 -10 0 -18 q6 -8 0 -16 M${x + 6} 222 q-6 -10 0 -18 q6 -8 0 -16`} stroke="#ffffff" strokeWidth="2" fill="none" opacity=".7" />
          <line x1={x + 10} y1="226" x2={x + 30} y2="206" stroke="#7a4a22" strokeWidth="2.5" />
        </g>
      ))}
    </svg>
  );
}

export default function Grove({ onClose, fresh }) {
  const [save, setSave] = useState(groveSave);
  const [line, setLine] = useState(() => pick(fresh ? KERO_LINES.gift : KERO_LINES.hello));
  const [talkKey, setTalkKey] = useState(0);
  const say = (list) => { setLine((l) => pick(list, l)); setTalkKey((k) => k + 1); };
  const refresh = () => { setSave(groveSave()); setGoldSkins(goldSkinsOn()); };
  const onBuy = (id) => {
    const p = POWERUPS[id];
    if (buy(id)) say(p.skin ? KERO_LINES.skinBought : KERO_LINES.bought);
    else if (p.needs && !save.owned.includes(p.needs)) say([`Order the ${POWERUPS[p.needs].name} first, then we'll talk ladles.`]);
    else say(p.skin ? KERO_LINES.skinBroke : KERO_LINES.broke);
    refresh();
  };
  const onToggle = (id) => { const on = !isOn(id, save); setPowerUp(id, on); say(KERO_LINES.toggled.slice(on ? 1 : 0, on ? 2 : 1)); refresh(); };
  return (
    <div className="grove" role="dialog" aria-label="The Grove">
      <div className="grove-inner">
        <div className="grove-head">
          <div className="grove-title">The Grove<small>Mossgate Village · Lily Pad Noodle Bar</small></div>
          <div className="grove-credits" title="1 Atlas credit for every Muse or Tusker you defeat"><AtlasBook size={26} /> <b>{save.credits}</b> Atlas credits</div>
        </div>
        <div className="grove-body">
          <div className="grove-stage">
            <Scene key={talkKey} talking />
            <div className="kero-says" key={`s${talkKey}`}><b>Kero:</b> {line}</div>
          </div>
          <div className="grove-menu">
            <div className="menu-head">Today&apos;s bowls <small>Power-ups start with your next level · {save.defeated} foes defeated in all</small></div>
            {Object.entries(POWERUPS).map(([id, p], i, all) => {
              const owned = save.owned.includes(id), on = isOn(id, save);
              const locked = p.needs && !save.owned.includes(p.needs);
              // the golden skins get their own heading, under the bowls
              const skinsStart = p.skin && !all[i - 1][1].skin;
              return (
                <Fragment key={id}>
                {skinsStart && <div className="menu-head skins-head">Golden skins <small>Gilded plants, in every level and mode</small></div>}
                <div className={`bowl${p.skin ? " skin" : ""}${owned ? " owned" : ""}${on ? " on" : ""}`}>
                  <span className="bowl-icon">{p.skin ? <SkinPreview type={p.skin} /> : p.icon}</span>
                  <span className="bowl-text"><b>{p.name}</b><small>{p.info}{locked ? ` Needs ${POWERUPS[p.needs].name} first.` : ""}</small></span>
                  {owned ? (
                    <button className={`bowl-toggle${on ? " on" : ""}`} onClick={() => onToggle(id)} aria-pressed={on}>{on ? "On" : "Off"}</button>
                  ) : (
                    <span className="bowl-buy-wrap">
                    {fresh && p.starter && <TeachArrow />}
                    <button className={`bowl-buy${canBuy(id, save) ? "" : " cant"}${fresh && p.starter ? " teach" : ""}`} onClick={() => onBuy(id)}>
                      <AtlasBook size={15} /> {p.cost}
                    </button>
                    </span>
                  )}
                </div>
                </Fragment>
              );
            })}
            <div className="menu-foot">Every Muse or Tusker you defeat earns 1 Atlas credit (not in Magenta mode).</div>
          </div>
        </div>
        <button className="back grove-back" onClick={onClose}>← Leave the Grove</button>
      </div>
    </div>
  );
}
