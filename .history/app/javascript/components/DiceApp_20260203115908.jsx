import React, { useState } from "react";
export default function DiceApp() {
  const [count, setCount] = useState(1);
  const [result, setResult] = useState(null);
  async function roll() {
    const res = await fetch(`/dice/roll?count=${count}`);
    setResult(await res.json());
  }
  return (
    <div>
      <h1>diceWise — D6 Roller</h1>
      <label>Dice count: <input type="number" min="1" value={count} onChange={e=>setCount(+e.target.value)} /></label>
      <button onClick={roll}>Roll</button>
      <div style={{marginTop:12,fontWeight:600}}>
        {result ? `Rolls: ${result.rolls.join(", ")} — Total: ${result.total}` : ''}
      </div>
    </div>
  );
}