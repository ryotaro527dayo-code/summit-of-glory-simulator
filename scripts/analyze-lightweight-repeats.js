const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const data = JSON.parse(fs.readFileSync(path.join(root, "samples/lightweight-repeats-2026-05-01.json"), "utf8"));

function number(value) {
  return Number(value) || 0;
}

function pct(value) {
  return `${(value * 100).toFixed(2)}%`;
}

function fmt(value) {
  return Math.round(value).toLocaleString("ja-JP");
}

function metrics(side, opponent) {
  return {
    deathRate: number(side.deaths) / number(side.soldiers),
    survivalRate: number(side.survived) / number(side.soldiers),
    killRate: number(side.kills) / number(opponent.soldiers),
    powerLoss: Math.abs(number(side.powerDelta)),
    powerLossPerSoldier: Math.abs(number(side.powerDelta)) / number(side.soldiers),
  };
}

function bySlot() {
  const slots = new Map();
  for (const set of data.sets || []) {
    for (const match of set.matches || []) {
      const rows = slots.get(match.slot) || [];
      rows.push({ setId: set.id, match });
      slots.set(match.slot, rows);
    }
  }
  return slots;
}

console.log("Dataset: samples/lightweight-repeats-2026-05-01.json");
console.log(`Same-composition group: ${(data.sets && data.sets[0] && data.sets[0].sameCompositionGroup) || "unknown"}`);

for (const [slot, rows] of [...bySlot().entries()].sort()) {
  if (rows.length < 2) continue;
  console.log(`\n${slot} (${rows.length} repeats)`);

  const [first, second] = rows;
  const a1 = first.match.left;
  const b1 = first.match.right;
  const a2 = second.match.left;
  const b2 = second.match.right;
  const mA1 = metrics(a1, b1);
  const mB1 = metrics(b1, a1);
  const mA2 = metrics(a2, b2);
  const mB2 = metrics(b2, a2);

  console.log(`${a1.name} vs ${b1.name}`);
  console.log(`winner: ${first.match.actualWinner} -> ${second.match.actualWinner}`);
  console.log(`left deaths: ${fmt(a1.deaths)} -> ${fmt(a2.deaths)} (swing ${fmt(a2.deaths - a1.deaths)})`);
  console.log(`left survived: ${fmt(a1.survived)} -> ${fmt(a2.survived)} (swing ${fmt(a2.survived - a1.survived)})`);
  console.log(`right deaths: ${fmt(b1.deaths)} -> ${fmt(b2.deaths)} (swing ${fmt(b2.deaths - b1.deaths)})`);
  console.log(`right survived: ${fmt(b1.survived)} -> ${fmt(b2.survived)} (swing ${fmt(b2.survived - b1.survived)})`);
  console.log(`left death rate: ${pct(mA1.deathRate)} -> ${pct(mA2.deathRate)}`);
  console.log(`right death rate: ${pct(mB1.deathRate)} -> ${pct(mB2.deathRate)}`);
  console.log(`left power loss: ${fmt(mA1.powerLoss)} -> ${fmt(mA2.powerLoss)} (per soldier ${mA1.powerLossPerSoldier.toFixed(3)} -> ${mA2.powerLossPerSoldier.toFixed(3)})`);
  console.log(`right power loss: ${fmt(mB1.powerLoss)} -> ${fmt(mB2.powerLoss)} (per soldier ${mB1.powerLossPerSoldier.toFixed(3)} -> ${mB2.powerLossPerSoldier.toFixed(3)})`);
}
