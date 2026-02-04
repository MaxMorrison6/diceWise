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
  const [hitThreshold, setHitThreshold] = useState(3);
  const [woundThreshold, setWoundThreshold] = useState(3);
  const [staged, setStaged] = useState({ attacks: [], woundRolls: [], wounds: [], total: 0, showHits: false });

  function randDie(){ return Math.floor(Math.random()*6)+1 }

  async function rollServer() {
    const res = await fetch(`/dice/roll?count=${count}`);
    const json = await res.json();
    setResult(json);
    setHistory((h) => [
      { rolls: json.rolls, total: json.total, ts: Date.now() },
      ...h,
    ].slice(0, 50));
  }

  function rollAttacks(){
    const attacks = Array.from({length: count}, () => randDie());
    setStaged({ attacks, woundRolls: [], wounds: [], total: 0, showHits: true });
  }

  function rollHits(){
    // show hits for existing attacks; if none exist, generate attacks first
    if (!staged.attacks || staged.attacks.length === 0) {
      rollAttacks();
      return;
    }
    setStaged((s)=> ({ ...s, showHits: true }));
  }

  function rollWounds(){
    // requires attacks present (and we use hitThreshold to filter)
    const attacks = staged.attacks && staged.attacks.length ? staged.attacks : [];
    if (attacks.length === 0) {
      // nothing to wound
      return;
    }
    const woundRolls = attacks.filter(v => v >= hitThreshold).map(()=>randDie());
    const wounds = woundRolls.map(v => v);
    const savesNeeded = wounds.filter(v=>v >= woundThreshold).length;
    const newStaged = { attacks, woundRolls, wounds, total: savesNeeded, showHits: true };
    setStaged(newStaged);
    setHistory((h) => [
      { mode: 'staged', attacks: newStaged.attacks, wounds: newStaged.wounds, total: newStaged.total, ts: Date.now() },
      ...h,
    ].slice(0,50));
  }

  function rollAll(){
    const attacks = Array.from({length: count}, () => randDie());
    const woundRolls = attacks.filter(v => v >= hitThreshold).map(()=>randDie());
    const wounds = woundRolls.map(v => v);
    const savesNeeded = wounds.filter(v=>v >= woundThreshold).length;
    const newStaged = { attacks, woundRolls, wounds, total: savesNeeded, showHits: true };
    setStaged(newStaged);
    setHistory((h) => [
      { mode: 'staged', attacks: newStaged.attacks, wounds: newStaged.wounds, total: newStaged.total, ts: Date.now() },
      ...h,
    ].slice(0,50));
  }

  const sortedRolls = result
    ? result.mode === 'dependent'
      ? [...result.attacks].sort((a, b) => b - a)
      : [...result.rolls].sort((a, b) => b - a)
    : [];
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

          <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <input type="checkbox" checked={dependent} onChange={(e)=>setDependent(e.target.checked)} />
            <span className="muted">Dependent (Attack → Hit → Wound)</span>
          </label>

          {dependent && (
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <span className="muted">Hit ≥</span>
                <input className="dw-input" type="number" min="1" max="6" value={hitThreshold} onChange={(e)=>setHitThreshold(Math.max(1, Math.min(6, Number(e.target.value||3))))} />
              </label>
              <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <span className="muted">Wound ≥</span>
                <input className="dw-input" type="number" min="1" max="6" value={woundThreshold} onChange={(e)=>setWoundThreshold(Math.max(1, Math.min(6, Number(e.target.value||3))))} />
              </label>
            </div>
          )}

          <button onClick={roll} className="dw-btn">Roll</button>
        </div>
      </div>

      <div className="dw-main">
        <div className="dw-dice">
          {result ? (
            result.mode === 'dependent' ? (
              <>
                <div style={{ marginBottom: 12 }} className="muted">Attacks (showing hits in green)</div>
                <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                  {result.attacks.map((v,i)=>{
                    const hit = v >= result.hitThreshold;
                    return (
                      <div key={i} className="die" style={{ background: hit ? 'linear-gradient(180deg,#1f7a4a,#16683e)' : undefined, boxShadow: hit ? '0 8px 20px rgba(16,128,72,0.18)' : undefined}}>
                        {DICE_GLYPHS[v] || v}
                      </div>
                    )
                  })}
                </div>

                <div style={{ marginTop: 14, marginBottom: 6 }} className="muted">Wounds (only rolled for hits; successes highlighted)</div>
                <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                  {result.woundRolls.length === 0 ? (<div className="muted">No wound rolls (no hits)</div>) : (
                    result.woundRolls.map((v,i)=>{
                      const suc = v >= result.woundThreshold;
                      return <div key={i} className="die" style={{ fontSize: 36, width:56, height:56, background: suc ? 'linear-gradient(180deg,#1f7a4a,#16683e)' : undefined }}>{DICE_GLYPHS[v] || v}</div>
                    })
                  )}
                </div>

                <div className="dw-total">Saves Required: {result.total}</div>
              </>
            ) : (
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
            )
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
                  {h.mode === 'dependent' ? (
                    <>
                      <div style={{ display: 'flex', gap: 8 }}>
                        {[...h.attacks].sort((a,b)=>b-a).map((v,i)=> (
                          <span key={i} className="muted" style={{ fontSize: 18 }}>{DICE_GLYPHS[v] || v}</span>
                        ))}
                      </div>
                      <div className="history-total">{h.total}</div>
                    </>
                  ) : (
                    <>
                      <div className="history-rolls">
                        {[...h.rolls].sort((a,b)=>b-a).map((v,i)=> (
                          <span key={i} className="muted" style={{ fontSize: 20 }}>{DICE_GLYPHS[v] || v}</span>
                        ))}
                      </div>
                      <div className="history-total">{h.total}</div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}