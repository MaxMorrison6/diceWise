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
  const [history, setHistory] = useState([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [alert, setAlert] = useState(null);
  const [criticalHit, setCriticalHit] = useState(false);
  const [savesCount, setSavesCount] = useState(0);
  const [saveThreshold, setSaveThreshold] = useState(4);
  const [savesHistory, setSavesHistory] = useState([]);
  const [savesHistoryOpen, setSavesHistoryOpen] = useState(false);
  const [damage, setDamage] = useState(1);
  const [rend, setRend] = useState(0);
  const [savesDamage, setSavesDamage] = useState(1);
  const [savesRend, setSavesRend] = useState(0);
  const [wardType, setWardType] = useState('none');
  const [wardRolls, setWardRolls] = useState([]);
  const [wardSaves, setWardSaves] = useState([]);
  const [wardHistory, setWardHistory] = useState([]);

  // Get CSRF token from meta tag
  const getCsrfToken = () => {
    const token = document.querySelector('meta[name="csrf-token"]');
    return token ? token.getAttribute('content') : '';
  };

  async function rollAttacks(){
    const res = await fetch(`/dice/attack?count=${count}`);
    const json = await res.json();
    setStaged({ attacks: json.attacks, woundRolls: [], wounds: [], total: 0, showHits: true });
  }

  async function rollWounds(){
    if (!staged.attacks || staged.attacks.length === 0) {
      return;
    }
    if (staged.woundRolls && staged.woundRolls.length > 0) {
      setAlert({ type: 'confirm', message: 'Wounds already rolled. Roll again to replace?', onConfirm: () => { proceedRollWounds(); setAlert(null); }, onCancel: () => setAlert(null) });
      return;
    }
    proceedRollWounds();
  }

  async function proceedRollWounds(){
    const hits = staged.attacks.filter(v => v >= hitThreshold);
    if (hits.length === 0) {
      setAlert({ type: 'alert', message: 'No hits to wound! Roll Attacks first or increase the hit threshold.', onClose: () => setAlert(null) });
      return;
    }
    
    const sixesFromHits = criticalHit ? hits.filter(v => v === 6) : [];
    const nonSixesFromHits = criticalHit ? hits.filter(v => v !== 6) : hits;
    
    if (nonSixesFromHits.length === 0) {
      const newStaged = { attacks: staged.attacks, woundRolls: sixesFromHits, wounds: sixesFromHits, total: sixesFromHits.length, showHits: true, criticalHitSixes: sixesFromHits };
      setStaged(newStaged);
      setHistory((h) => [
        { mode: 'staged', attacks: newStaged.attacks, woundRolls: newStaged.woundRolls, total: newStaged.total, ts: Date.now() },
        ...h,
      ].slice(0,50));
      return;
    }
    
    const res = await fetch('/dice/wounds', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'X-CSRF-Token': getCsrfToken()
      },
      body: JSON.stringify({ hits: nonSixesFromHits, wound_threshold: woundThreshold })
    });
    const json = await res.json();
    
    const allWoundRolls = [...json.wound_rolls, ...sixesFromHits];
    const allWounds = [...json.wounds, ...sixesFromHits];
    
    const newStaged = { attacks: staged.attacks, woundRolls: allWoundRolls, wounds: allWounds, total: json.saves_required + sixesFromHits.length, showHits: true, criticalHitSixes: sixesFromHits };
    setStaged(newStaged);
    setHistory((h) => [
      { mode: 'staged', attacks: newStaged.attacks, woundRolls: newStaged.woundRolls, total: newStaged.total, ts: Date.now() },
      ...h,
    ].slice(0,50));
    // Prepopulate saves count from staged total
    if (newStaged.total && newStaged.total > 0) setSavesCount(newStaged.total);
  }

  function loadHistoryItem(historyItem) {
    setStaged({
      attacks: historyItem.attacks,
      woundRolls: historyItem.woundRolls ? historyItem.woundRolls : [],
      wounds: historyItem.woundRolls ? historyItem.woundRolls : [],
      total: historyItem.total,
      showHits: true
    });
  }

  function loadSaveHistoryItem(item) {
    // move selected save item to top and set savesCount to its roll count
    setSavesHistory((h) => [item, ...h.filter(x => x.ts !== item.ts)].slice(0,50));
    setSavesCount((item.rolls || []).length);
  }

  async function rollBoth(){
    const res = await fetch('/dice/staged_roll', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'X-CSRF-Token': getCsrfToken()
      },
      body: JSON.stringify({ count: count, hit_threshold: hitThreshold, wound_threshold: woundThreshold })
    });
    const json = await res.json();
    
    if (criticalHit) {
      const sixesFromHits = json.attacks.filter(v => v >= hitThreshold && v === 6);
      const nonSixHits = json.attacks.filter(v => v >= hitThreshold && v !== 6);
      const trimmedWoundRolls = json.wound_rolls.slice(0, nonSixHits.length);
      
      const { successes: successWounds } = splitByThreshold(trimmedWoundRolls, woundThreshold);
      const allWoundRolls = [...trimmedWoundRolls, ...sixesFromHits];
      const allWounds = [...successWounds, ...sixesFromHits];
      const totalWounds = successWounds.length + sixesFromHits.length;
      
      const newStaged = { attacks: json.attacks, woundRolls: allWoundRolls, wounds: allWounds, total: totalWounds, showHits: true, criticalHitSixes: sixesFromHits };
      setStaged(newStaged);
      setHistory((h) => [
        { mode: 'staged', attacks: newStaged.attacks, woundRolls: newStaged.woundRolls, total: newStaged.total, ts: Date.now() },
        ...h,
      ].slice(0,50));
    } else {
      const newStaged = { attacks: json.attacks, woundRolls: json.wound_rolls, wounds: json.wounds, total: json.saves_required, showHits: true };
      setStaged(newStaged);
      setHistory((h) => [
        { mode: 'staged', attacks: newStaged.attacks, woundRolls: newStaged.woundRolls, total: newStaged.total, ts: Date.now() },
        ...h,
      ].slice(0,50));
    }
  }

  // Saves: roll a set of D6 to attempt to save damage
  async function rollSaves(){
    const n = Math.max(0, Number(savesCount || 0));
    if (n === 0) return;
    const res = await fetch(`/dice/attack?count=${n}`);
    const json = await res.json();
    const rolls = json.attacks || [];
    const effectiveSave = saveThreshold + (savesRend || 0);
    const successes = rolls.filter(v => v >= effectiveSave);
    const unsaved = n - successes.length;
    setSavesHistory((h) => [
      { rolls: rolls, successes: successes, successesCount: successes.length, unsaved: unsaved, ts: Date.now() },
      ...h,
    ].slice(0,50));
    setWardRolls([]);
    setWardSaves([]);
    return unsaved;
  }

  async function rollWards(unsavedCount = null){
    if (wardType === 'none') return;
    if (savesHistory.length === 0) return;
    const latest = savesHistory[0];
    const unsaved = latest.unsaved || 0;
    if (unsaved === 0) return;
    const damageToWard = unsaved * savesDamage;
    const res = await fetch(`/dice/attack?count=${damageToWard}`);
    const json = await res.json();
    const rolls = json.attacks || [];
    const wardThreshold = parseInt(wardType.split('+')[0]) || 6;
    const successes = rolls.filter(v => v >= wardThreshold);
    setWardRolls(rolls);
    setWardSaves(successes);
    setWardHistory((h) => [
      { rolls: rolls, successes: successes, successesCount: successes.length, wardType: wardType, ts: Date.now() },
      ...h,
    ].slice(0,50));
  }

  async function rollBothSaves(){
    const unsaved = await rollSaves();
    if (wardType !== 'none' && unsaved > 0) {
      await rollWards(unsaved);
    }
  }

  function transferToSaves(){
    if (staged.wounds && staged.wounds.length > 0) {
      setSavesCount(staged.total);
      setSavesDamage(damage);
      setSavesRend(rend);
    }
  }

  function splitByThreshold(values, threshold) {
    const sorted = [...values].sort((a, b) => b - a);
    const successes = sorted.filter(v => v >= threshold);
    const failures = sorted.filter(v => v < threshold);
    return { successes, failures, sorted };
  }

  const sortedRolls = result && result.rolls ? [...result.rolls].sort((a, b) => b - a) : [];

  return (
    <div className="dw-container" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#020617' }}>
      <div className="dw-top">
        <h1 style={{ margin: 0 }}>diceWise</h1>
      </div>

      <div className="dw-main" style={{ flex: 1 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Attack row: boxed attack area + right-hand history panel */}
          <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
            <section className="dw-attack" style={{ flex: 1, padding: 12, border: '1px solid rgba(255,255,255,0.04)', borderRadius: 10, background: '#041224' }}>
              <div style={{ marginBottom: 12, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ fontWeight: 700 }}>Attack Rolls</div>
                <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <span className="muted">Attacks</span>
                  <input
                    className="dw-input"
                    type="number"
                    min="1"
                    value={count}
                    onChange={(e) => setCount(Math.max(1, Number(e.target.value || 1)))}
                  />
                </label>

                <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <span className="muted">Hit ≥</span>
                  <input className="dw-input" type="number" min="1" max="6" value={hitThreshold} onChange={(e)=>setHitThreshold(Math.max(1, Math.min(6, Number(e.target.value||3))))} />
                </label>
                <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <span className="muted">Wound ≥</span>
                  <input className="dw-input" type="number" min="1" max="6" value={woundThreshold} onChange={(e)=>setWoundThreshold(Math.max(1, Math.min(6, Number(e.target.value||3))))} />
                </label>

                <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <input type="checkbox" checked={criticalHit} onChange={(e) => setCriticalHit(e.target.checked)} style={{ cursor: 'pointer', width: 16, height: 16 }} />
                  <span className="muted">Auto Wounds</span>
                </label>

                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={rollAttacks} className="dw-btn">Roll Attacks</button>
                  <button onClick={rollWounds} className="dw-btn">Roll Wounds</button>
                  <button onClick={rollBoth} className="dw-btn">Roll Both</button>
                </div>

                <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <span className="muted">Damage</span>
                    <input className="dw-input" type="number" min="0" value={damage} onChange={(e)=>setDamage(Math.max(0, Number(e.target.value||1)))} />
                  </label>
                  <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <span className="muted">Rend</span>
                    <input className="dw-input" type="number" min="0" value={rend} onChange={(e)=>setRend(Math.max(0, Number(e.target.value||0)))} />
                  </label>
                </div>
              </div>
              <div className="dw-dice">
                {staged.attacks && staged.attacks.length > 0 ? (
                  <>
                    <div style={{ marginBottom: 12 }} className="muted">Hits</div>
                    <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                      {(() => {
                        const { successes: sHits, failures: fHits } = splitByThreshold(staged.attacks, hitThreshold);
                        return (
                          <>
                            {sHits.map((v, i) => (
                              <div key={`s-${i}`} className="die" style={{ background: criticalHit && v === 6 ? 'linear-gradient(180deg,#b8860b,#8b6914)' : 'linear-gradient(180deg,#1f7a4a,#16683e)', boxShadow: criticalHit && v === 6 ? '0 8px 20px rgba(184,134,11,0.25)' : '0 8px 20px rgba(16,128,72,0.18)' }}>
                                {DICE_GLYPHS[v] || v}
                              </div>
                            ))}
                            {sHits.length > 0 && fHits.length > 0 && (
                              <div style={{ width: 3, height: 72, background: '#ef4444', margin: '0 8px' }} />
                            )}
                            {fHits.map((v, i) => (
                              <div key={`f-${i}`} className="die">{DICE_GLYPHS[v] || v}</div>
                            ))}
                          </>
                        );
                      })()}
                    </div>

                    <div style={{ marginTop: 14, marginBottom: 6 }} className="muted">Wounds</div>
                    <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                      {staged.woundRolls && staged.woundRolls.length === 0 ? (
                        criticalHit && staged.attacks && staged.attacks.length > 0 ? (
                          <>
                            {staged.attacks.filter(v => v >= hitThreshold && v === 6).map((v, i) => (
                              <div key={`auto-${i}`} className="die" style={{ fontSize: 36, width: 56, height: 56, background: 'linear-gradient(180deg,#b8860b,#8b6914)', opacity: 0.4, boxShadow: '0 8px 20px rgba(184,134,11,0.1)' }}>{DICE_GLYPHS[v] || v}</div>
                            ))}
                            {staged.attacks.filter(v => v >= hitThreshold && v === 6).length === 0 && (
                              <div className="muted">No wound rolls (no hits)</div>
                            )}
                          </>
                        ) : (
                          <div className="muted">No wound rolls (no hits)</div>
                        )
                      ) : (
                        (() => {
                          const { successes: sWounds, failures: fWounds } = splitByThreshold(staged.woundRolls || [], woundThreshold);
                          const criticalSixes = staged.criticalHitSixes || [];
                          const sixesInSuccesses = sWounds.filter(v => v === 6).length;
                          const numCriticalToHighlight = Math.min(sixesInSuccesses, criticalSixes.length);

                          const reordered = [];
                          for (let i = 0; i < numCriticalToHighlight; i++) {
                            reordered.push({ value: 6, auto: true });
                          }

                          let sixesSkipped = 0;
                          for (let v of sWounds) {
                            if (v === 6) {
                              if (sixesSkipped < numCriticalToHighlight) { sixesSkipped++; continue; }
                              reordered.push({ value: v, auto: false });
                            } else {
                              reordered.push({ value: v, auto: false });
                            }
                          }

                          return (
                            <>
                              {reordered.map((item, idx) => (
                                <div key={`ws-${idx}`} className="die" style={{ fontSize: 36, width: 56, height: 56, background: item.auto ? 'linear-gradient(180deg,#b8860b,#8b6914)' : 'linear-gradient(180deg,#1f7a4a,#16683e)', boxShadow: item.auto ? '0 8px 20px rgba(184,134,11,0.25)' : '0 8px 20px rgba(16,128,72,0.18)' }}>{DICE_GLYPHS[item.value] || item.value}</div>
                              ))}
                              {reordered.length > 0 && fWounds.length > 0 && (
                                <div style={{ width: 3, height: 56, background: '#ef4444', margin: '0 8px' }} />
                              )}
                              {fWounds.map((v, i) => (
                                <div key={`wf-${i}`} className="die" style={{ fontSize: 36, width: 56, height: 56 }}>{DICE_GLYPHS[v] || v}</div>
                              ))}
                            </>
                          );
                        })()
                      )}
                    </div>

                    <div className="dw-total">Saves Required: {staged.total}</div>
                  </>
                ) : result ? (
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
                ) }
              </div>
            </section>

            <aside style={{ width: historyOpen ? 300 : 48, padding: historyOpen ? 12 : 6, border: '1px solid rgba(255,255,255,0.04)', borderRadius: 10, background: '#041224', overflow: 'hidden', transition: 'width 0.22s ease, padding 0.22s ease' }}>
              {historyOpen ? (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <div style={{ fontWeight: 700 }}>Attack History</div>
                    <button onClick={() => setHistoryOpen(!historyOpen)} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0 }}>▼</button>
                  </div>
                  {history.length === 0 ? (
                    <div className="muted">No rolls yet</div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {history.map((h, idx) => (
                        <div key={h.ts + idx} className="history-item" onClick={() => loadHistoryItem(h)} style={{ cursor: 'pointer', transition: 'all 0.15s ease' }} onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(124,58,237,0.06)'; e.currentTarget.style.transform = 'scale(1.02)'; }} onMouseLeave={(e) => { e.currentTarget.style.background = ''; e.currentTarget.style.transform = 'scale(1)'; }}>
                          {(h.mode === 'dependent' || h.mode === 'staged') ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                              {h.attacks && h.attacks.length > 0 && (
                                <>
                                  <div className="muted" style={{ fontSize: 12 }}>Hits</div>
                                  <div style={{ display: 'flex', gap: 8, marginBottom: 4, justifyContent: 'flex-end' }}>
                                    {[...h.attacks].sort((a,b)=>b-a).map((v,i)=> (
                                      <span key={i} className="muted" style={{ fontSize: 18 }}>{DICE_GLYPHS[v] || v}</span>
                                    ))}
                                  </div>
                                </>
                              )}
                              {h.woundRolls && h.woundRolls.length > 0 && (
                                <>
                                  <div className="muted" style={{ fontSize: 12 }}>Wounds</div>
                                  <div style={{ display: 'flex', gap: 8, marginBottom: 4, justifyContent: 'flex-end' }}>
                                    {[...h.woundRolls].sort((a,b)=>b-a).map((v,i)=> (
                                      <span key={i} className="muted" style={{ fontSize: 16 }}>{DICE_GLYPHS[v] || v}</span>
                                    ))}
                                  </div>
                                </>
                              )}
                              <div className="history-total" style={{ textAlign: 'right' }}>{h.total}</div>
                            </div>
                          ) : (
                            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', alignItems: 'center' }}>
                              {[...h.rolls].sort((a,b)=>b-a).map((v,i)=> (
                                <span key={i} className="muted" style={{ fontSize: 20 }}>{DICE_GLYPHS[v] || v}</span>
                              ))}
                              <div className="history-total">{h.total}</div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <button onClick={() => setHistoryOpen(true)} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0, fontSize: '1.2em' }}>📝</button>
              )}
            </aside>
          </div>

          {/* Transfer button */}
          {staged.wounds && staged.wounds.length > 0 && (
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 8 }}>
              <button onClick={transferToSaves} className="dw-btn">Load Saves from Wounds</button>
            </div>
          )}

          {/* Saves row: boxed saves area + right-hand saves history panel */}
          <div style={{ display: 'flex', gap: 16, alignItems: 'flex-start' }}>
            <section className="dw-saves" style={{ flex: 1, padding: 12, border: '1px solid rgba(255,255,255,0.04)', borderRadius: 10, background: '#041224' }}>
              <div style={{ marginTop: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <div style={{ fontWeight: 700 }}>Save Rolls</div>
                </div>

                <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 8, flexWrap: 'wrap' }}>

                  <label style={{ display: 'flex', gap: 8, alignItems: 'center', position: 'relative' }}>
                    <span className="muted">Save ≥</span>
                    <input className="dw-input" type="number" min="1" max="6" value={saveThreshold} onChange={(e)=>setSaveThreshold(Math.max(1, Math.min(6, Number(e.target.value||4))))} />
                    {savesRend > 0 && (
                      <span style={{ color: '#eab308', fontWeight: 600, marginLeft: 8, fontSize: 13, background: 'rgba(234,179,8,0.08)', borderRadius: 4, padding: '2px 6px' }} title={`Rend ${savesRend} applied: Save ${saveThreshold}+ → ${saveThreshold + savesRend}+`}>
                        (Effective: {saveThreshold + savesRend}+)
                      </span>
                    )}
                  </label>

                  <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span className="muted">Saves Required</span>
                    <input className="dw-input" type="number" min="0" value={savesCount} onChange={(e)=>setSavesCount(Math.max(0, Number(e.target.value||0)))} />
                  </label>

                  <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span className="muted">Damage</span>
                    <input className="dw-input" type="number" min="1" value={savesDamage} onChange={(e)=>setSavesDamage(Math.max(1, Number(e.target.value||1)))} />
                  </label>

                  <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span className="muted">Rend</span>
                    <input className="dw-input" type="number" min="0" value={savesRend} onChange={(e)=>setSavesRend(Math.max(0, Number(e.target.value||0)))} />
                  </label>

                  <div style={{ display: 'flex', gap: 8 }}>
                    <button onClick={rollSaves} className="dw-btn">Roll Saves</button>
                  </div>
                </div>

                <div style={{ marginBottom: 12, display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                  <div>
                    <div className="muted" style={{ marginBottom: 8 }}>Ward Save</div>
                    <div style={{ display: 'flex', gap: 12 }}>
                      {['none', '4+', '5+', '6+'].map((ward) => (
                        <label key={ward} style={{ display: 'flex', gap: 6, alignItems: 'center', cursor: 'pointer' }}>
                          <input 
                            type="radio" 
                            checked={wardType === ward} 
                            onChange={() => setWardType(ward)}
                            style={{ cursor: 'pointer' }}
                          />
                          <span className="muted">{ward === 'none' ? 'No Ward' : `Ward ${ward}`}</span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div style={{ display: 'flex', alignItems: 'flex-start', flexWrap: 'wrap', gap: 8 }}>
                      <button onClick={rollWards} className="dw-btn" disabled={wardType === 'none'} style={{ alignItems: 'center', opacity: wardType === 'none' ? 0.5 : 1, cursor: wardType === 'none' ? 'not-allowed' : 'pointer' }}>Roll Wards</button>
                      <button onClick={rollBothSaves} className="dw-btn" disabled={wardType === 'none'} style={{ alignItems: 'center', opacity: wardType === 'none' ? 0.5 : 1, cursor: wardType === 'none' ? 'not-allowed' : 'pointer' }}>Roll Both</button>
                    </div>
                  </div>
                </div>

                <div style={{ marginBottom: 8 }}>
                  {savesHistory.length === 0 ? (
                    <div className="muted">No save rolls yet</div>
                  ) : (
                    (() => {
                      const latest = savesHistory[0];
                      const sorted = [...latest.rolls].sort((a,b)=>b-a);
                      const totalDamage = latest.unsaved * savesDamage;
                      const finalDamage = wardType === 'none' ? totalDamage : Math.max(0, totalDamage - wardSaves.length);
                      return (
                        <div>
                          <div style={{ display: 'flex', width: '100%', gap: 8, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-start', marginBottom: 8 }}>
                            {(() => {
                              const effectiveSave = saveThreshold + (savesRend || 0);
                              const successes = sorted.filter(v => v >= effectiveSave);
                              const failures = sorted.filter(v => v < effectiveSave);
                              return [
                                ...successes.map((v,i) => {
                                  const isRendFail = false;
                                  return (
                                    <div
                                      key={`save-s-${i}`}
                                      className="die"
                                      style={{ background: 'linear-gradient(180deg,#1f7a4a,#16683e)' }}
                                    >
                                      {DICE_GLYPHS[v] || v}
                                    </div>
                                  );
                                }),
                                successes.length > 0 && failures.length > 0 && (
                                  <div key="save-sep" style={{ width: 3, height: 40, background: '#ef4444', margin: '0 8px' }} />
                                ),
                                ...failures.map((v,i) => {
                                  const isRendFail = savesRend > 0 && v >= saveThreshold;
                                  return (
                                    <div
                                      key={`save-f-${i}`}
                                      className="die"
                                      style={{
                                        background: isRendFail
                                          ? 'linear-gradient(180deg,#eab308,#b45309)'
                                          : undefined,
                                        border: isRendFail ? '2px solid #eab308' : undefined,
                                        position: 'relative',
                                      }}
                                      title={isRendFail ? `Failed only due to Rend (${saveThreshold}+ → ${effectiveSave}+)` : undefined}
                                    >
                                      {DICE_GLYPHS[v] || v}
                                      {isRendFail && (
                                        <span style={{
                                          position: 'absolute',
                                          bottom: 2,
                                          right: 2,
                                          fontSize: 10,
                                          color: '#eab308',
                                          fontWeight: 700,
                                          pointerEvents: 'none',
                                        }} title="Failed due to Rend">R</span>
                                      )}
                                    </div>
                                  );
                                })
                              ];
                            })()}
                            <div style={{ marginLeft: 12 }} className="muted">Saved: {latest.successesCount}</div>
                          </div>
                          {wardType !== 'none' && wardRolls.length > 0 && (
                            <div style={{ marginBottom: 8 }}>
                              <div className="muted" style={{ marginBottom: 6 }}>Ward Saves</div>
                              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                {(() => {
                                  const wardThreshold = parseInt(wardType.split('+')[0]) || 6;
                                  const sortedWards = [...wardRolls].sort((a,b)=>b-a);
                                  const successes = sortedWards.filter(v => v >= wardThreshold);
                                  const failures = sortedWards.filter(v => v < wardThreshold);
                                  return [
                                    ...successes.map((v,i) => (
                                      <div key={`ward-s-${i}`} className="die" style={{ background: 'linear-gradient(180deg,#1f7a4a,#16683e)' }}>{DICE_GLYPHS[v] || v}</div>
                                    )),
                                    successes.length > 0 && failures.length > 0 && (
                                      <div key="ward-sep" style={{ width: 3, height: 40, background: '#ef4444', margin: '0 8px' }} />
                                    ),
                                    ...failures.map((v,i) => (
                                      <div key={`ward-f-${i}`} className="die">{DICE_GLYPHS[v] || v}</div>
                                    ))
                                  ];
                                })()}
                                <div style={{ marginLeft: 12 }} className="muted">Warded: {wardSaves.length}</div>
                              </div>
                            </div>
                          )}
                          <div className="dw-total" style={{ marginTop: 8 }}>
                            Total Damage: {wardType === 'none' ? totalDamage : finalDamage}
                          </div>
                        </div>
                      );
                    })()
                  )}
                </div>
              </div>
            </section>

            <aside style={{ width: savesHistoryOpen ? 300 : 48, padding: savesHistoryOpen ? 12 : 6, border: '1px solid rgba(255,255,255,0.04)', borderRadius: 10, background: '#041224', overflow: 'hidden', transition: 'width 0.22s ease, padding 0.22s ease' }}>
              {savesHistoryOpen ? (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <div style={{ fontWeight: 700 }}>Saves History</div>
                    <button onClick={() => setSavesHistoryOpen(!savesHistoryOpen)} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0 }}>▼</button>
                  </div>
                  <>
                {savesHistory.length === 0 ? (
                  <div className="muted">No saves history</div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {savesHistory.map((s, idx) => (
                      <div key={s.ts + idx} className="history-item" onClick={() => loadSaveHistoryItem(s)} style={{ cursor: 'pointer', transition: 'all 0.15s ease' }} onMouseEnter={(e)=>{e.currentTarget.style.background='rgba(124,58,237,0.06)'; e.currentTarget.style.transform='scale(1.02)'}} onMouseLeave={(e)=>{e.currentTarget.style.background=''; e.currentTarget.style.transform='scale(1)'}}>
                        <div style={{ display: 'flex', gap: 8, alignItems: 'center', justifyContent: 'flex-end' }}>
                          {[...s.rolls].sort((a,b)=>b-a).map((v,i)=> (
                            <span key={i} className="muted" style={{ fontSize: 16 }}>{DICE_GLYPHS[v] || v}</span>
                          ))}
                          <div style={{ fontWeight: 700 }}>{s.successesCount}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                  </>
                </>
              ) : (
                <button onClick={() => setSavesHistoryOpen(true)} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0, fontSize: '1.2em' }}>💾</button>
              )}
            </aside>
          </div>
        </div>
      </div>

      {alert && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div style={{ background: '#0b1220', padding: 20, borderRadius: 12, boxShadow: '0 8px 30px rgba(2,6,23,0.6)', maxWidth: 400, textAlign: 'center' }}>
            <p style={{ margin: '0 0 16px 0', color: '#e6eef8' }}>{alert.message}</p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
              {alert.type === 'confirm' ? (
                <>
                  <button onClick={alert.onConfirm} className="dw-btn">Yes</button>
                  <button onClick={alert.onCancel} className="dw-btn">No</button>
                </>
              ) : (
                <button onClick={alert.onClose} className="dw-btn">OK</button>
              )}
            </div>
          </div>
        </div>
      )}
      <footer style={{ width: '100%', background: '#0f172a', color: '#e0e7ef', textAlign: 'center', padding: '16px 0 12px 0', fontSize: 15, letterSpacing: 0.2, marginTop: 'auto', borderTop: '1px solid #1e293b' }}>
        <span>diceWise &copy; {new Date().getFullYear()} &mdash; Age of Sigmar Dice Roller</span>
      </footer>
    </div>
  );
}