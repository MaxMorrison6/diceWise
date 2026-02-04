import React, { useState } from "react";

const DICE_GLYPHS = {
  1: "\u2680",
  2: "\u2681",
  3: "\u2682",
  4: "\u2683",
  5: "\u2684",
  6: "\u2685",
};

export default function DiceApp() {
  const [count, setCount] = useState(1);
  const [result, setResult] = useState(null);
  const [dependent, setDependent] = useState(false);
  const [hitThreshold, setHitThreshold] = useState(3);
  const [woundThreshold, setWoundThreshold] = useState(3);

  function randDie(){ return Math.floor(Math.random()*6)+1 }

  async function roll() {
    if (dependent) {
      // client-side dependent simulation: attacks -> hits -> wounds
      const attacks = Array.from({length: count}, () => randDie());
      const hits = attacks.map((v, i) => ({v, i, success: v >= hitThreshold}));
      const woundRolls = hits.filter(h=>h.success).map(()=>randDie());
      const wounds = woundRolls.map((v,i)=>({v, i, success: v >= woundThreshold}));
      const savesNeeded = wounds.filter(w=>w.success).length;

      const json = { attacks, hits: hits.map(h=>h.v), woundRolls, wounds: wounds.map(w=>w.v), total: savesNeeded, mode: 'dependent', hitThreshold, woundThreshold };
      setResult(json);
      setHistory((h) => [
        { mode: 'dependent', attacks: json.attacks, wounds: json.wounds, total: json.total, ts: Date.now() },
        ...h,
      ].slice(0, 50));
      return;
    }

    const res = await fetch(`/dice/roll?count=${count}`);
    const json = await res.json();
    setResult(json);
    setHistory((h) => [
      { rolls: json.rolls, total: json.total, ts: Date.now() },
      ...h,
    ].slice(0, 50));
  }

  const sortedRolls = result ? [...result.rolls].sort((a, b) => b - a) : [];
  const [history, setHistory] = useState([]);

  return (
    <div className="dw-container">
      <div className="dw-top">
        <h1 style={{ margin: 0 }}>diceWise</h1>
        <div className="dw-controls">
          <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span className="muted">Count</span>
            <input
              className="dw-input"
              type="number"
              min="1"
              value={count}
              onChange={(e) => setCount(Math.max(1, Number(e.target.value || 1)))}
            />
          </label>
          <button onClick={roll} className="dw-btn">Roll</button>
        </div>
      </div>

      <div className="dw-main">
        <div className="dw-dice">
          {result ? (
            <>
              <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                {sortedRolls.map((v, i) => (
                  <div key={i} className="die" aria-label={`die-${v}`}>
                    {DICE_GLYPHS[v] || v}
                  </div>
                ))}
              </div>
              <div className="dw-total">Total: {result.total}</div>
            </>
          ) : (
            <div className="muted">Roll some dice to see results</div>
          )}
        </div>

        <aside className="dw-history">
          <h3 style={{ marginTop: 0 }}>History</h3>
          {history.length === 0 ? (
            <div className="muted">No rolls yet</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {history.map((h, idx) => (
                <div key={h.ts + idx} className="history-item">
                  <div className="history-rolls">
                    {[...h.rolls].sort((a,b)=>b-a).map((v,i)=> (
                      <span key={i} className="muted" style={{ fontSize: 20 }}>{DICE_GLYPHS[v] || v}</span>
                    ))}
                  </div>
                  <div className="history-total">{h.total}</div>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}