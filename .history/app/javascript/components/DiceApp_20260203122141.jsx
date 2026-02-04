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

  async function roll() {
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
    <div style={{ fontFamily: "Arial, sans-serif", margin: "2rem" }}>
      <h1 style={{ marginBottom: "0.5rem" }}>diceWise — D6 Roller</h1>

      <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
        <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
          Dice count:
          <input
            type="number"
            min="1"
            value={count}
            onChange={(e) => setCount(Math.max(1, Number(e.target.value || 1)))}
            style={{ width: 64 }}
          />
        </label>
        <button onClick={roll} style={{ padding: "6px 12px" }}>
          Roll
        </button>
      </div>

      <div style={{ marginTop: 16, fontWeight: 600 }}>
        {result && (
          <div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              {sortedRolls.map((v, i) => (
                <span
                  key={i}
                  aria-label={`die-${v}`}
                  style={{ fontSize: 48, lineHeight: 1 }}
                >
                  {DICE_GLYPHS[v] || v}
                </span>
              ))}
            </div>
            <div style={{ marginTop: 8 }}>Total: {result.total}</div>
          </div>
        )}

        {history.length > 0 && (
          <div style={{ marginTop: 18 }}>
            <h3 style={{ margin: "8px 0" }}>History</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {history.map((h, idx) => (
                <div key={h.ts + idx} style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <div style={{ display: "flex", gap: 6 }}>
                    {[...h.rolls].sort((a,b)=>b-a).map((v,i)=> (
                      <span key={i} style={{ fontSize: 28 }}>{DICE_GLYPHS[v] || v}</span>
                    ))}
                  </div>
                  <div style={{ color: "#666", fontSize: 12 }}>Total: {h.total}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}