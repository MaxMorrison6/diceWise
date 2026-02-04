import React from "react";
import { createRoot } from "react-dom/client";
import DiceApp from "./components/DiceApp";

document.addEventListener("DOMContentLoaded", () => {
  const el = document.getElementById("dice-root");
  if (el) createRoot(el).render(<DiceApp />);
});