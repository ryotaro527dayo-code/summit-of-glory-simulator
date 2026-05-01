const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");

function readJson(relativePath) {
  return JSON.parse(fs.readFileSync(path.join(root, relativePath), "utf8"));
}

function number(value) {
  return Number(value) || 0;
}

function divide(value, total) {
  return total ? value / total : 0;
}

function average(values) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}

function standardDeviation(values) {
  if (values.length < 2) return 0;
  const mean = average(values);
  const variance = average(values.map((value) => (value - mean) ** 2));
  return Math.sqrt(variance);
}

function formatRate(value) {
  return `${(value * 100).toFixed(2)}%`;
}

function formatNumber(value) {
  return Math.round(value).toLocaleString("ja-JP");
}

function formatDecimal(value) {
  return value.toFixed(3);
}

function sideMetrics(side, opponent) {
  const soldiers = number(side.soldiers);
  const opponentSoldiers = number(opponent.soldiers);
  const powerLoss = Math.abs(number(side.displayPowerDelta));
  return {
    deathRate: divide(number(side.deaths), soldiers),
    survivalRate: divide(number(side.survived), soldiers),
    killRate: divide(number(side.kills), opponentSoldiers),
    powerLoss,
    powerLossPerSoldier: divide(powerLoss, soldiers),
  };
}

function unitRows(side) {
  return side.unitBreakdown || [];
}

function summarizeUnitRows(rows) {
  const totals = { soldiers: 0, kills: 0, deaths: 0, wounded: 0, survived: 0 };
  const byTier = new Map();
  for (const row of rows) {
    const tier = `T${row.tier || "?"}`;
    const current = byTier.get(tier) || { soldiers: 0, kills: 0, deaths: 0, wounded: 0, survived: 0 };
    for (const key of Object.keys(totals)) {
      const value = number(row[key]);
      totals[key] += value;
      current[key] += value;
    }
    byTier.set(tier, current);
  }
  return { totals, byTier };
}

function compareTotals(expected, actual) {
  const keys = ["soldiers", "kills", "deaths", "wounded", "survived"];
  return keys.map((key) => `${key}:${formatNumber(actual[key] - number(expected[key]))}`).join(" ");
}

function sampleFromMatch(match, sourceLabel, slotKey) {
  const a = sideMetrics(match.a || {}, match.b || {});
  const b = sideMetrics(match.b || {}, match.a || {});
  return {
    slotKey,
    source: sourceLabel,
    actualWinner: match.actualWinner || "",
    aName: (match.a && match.a.name) || "A",
    bName: (match.b && match.b.name) || "B",
    matchSideA: match.a || {},
    matchSideB: match.b || {},
    a,
    b,
    diff: {
      deathRate: a.deathRate - b.deathRate,
      survivalRate: a.survivalRate - b.survivalRate,
      killRate: a.killRate - b.killRate,
      powerLoss: a.powerLoss - b.powerLoss,
      powerLossPerSoldier: a.powerLossPerSoldier - b.powerLossPerSoldier,
    },
  };
}

function collectSamples() {
  const samples = [];
  const april30 = readJson("samples/repeat-results-2026-04-30.json");
  for (const match of april30.matches || []) {
    samples.push(sampleFromMatch(match, `repeat ${match.repeat || "?"} ${match.slot}`, match.slot));
  }
  return samples;
}

function groupBySlot(samples) {
  const groups = new Map();
  for (const sample of samples) {
    const group = groups.get(sample.slotKey) || [];
    group.push(sample);
    groups.set(sample.slotKey, group);
  }
  return groups;
}

function buildStats(group) {
  const keys = ["deathRate", "survivalRate", "killRate", "powerLoss", "powerLossPerSoldier"];
  return Object.fromEntries(
    keys.map((key) => {
      const values = group.map((sample) => sample.diff[key]);
      return [key, { mean: average(values), sd: standardDeviation(values) }];
    }),
  );
}

function zScore(value, stat) {
  return stat.sd ? (value - stat.mean) / stat.sd : 0;
}

function printGroup(slotKey, group) {
  const stats = buildStats(group);
  const matchups = [...new Set(group.map((sample) => `${sample.aName} vs ${sample.bName}`))];
  console.log(`\n${slotKey} (${group.length} samples)`);
  console.log(`matchups: ${matchups.join(" | ")}`);
  if (matchups.length > 1) {
    console.log("warning: names differ inside this slot group; confirm these are truly same-condition repeats before using the swing as randomness.");
  }
  console.log(
    [
      "metric",
      "mean A-B",
      "sd(random swing)",
    ].join("\t"),
  );
  console.log(["deathRate", formatRate(stats.deathRate.mean), formatRate(stats.deathRate.sd)].join("\t"));
  console.log(["survivalRate", formatRate(stats.survivalRate.mean), formatRate(stats.survivalRate.sd)].join("\t"));
  console.log(["killRate", formatRate(stats.killRate.mean), formatRate(stats.killRate.sd)].join("\t"));
  console.log(["powerLoss", formatNumber(stats.powerLoss.mean), formatNumber(stats.powerLoss.sd)].join("\t"));
  console.log(["powerLossPerSoldier", formatDecimal(stats.powerLossPerSoldier.mean), formatDecimal(stats.powerLossPerSoldier.sd)].join("\t"));

  console.log("\nsample\twinner\tdeath z\tsurvival z\tkill z\tpower z\tA death/survive/kill/power\tB death/survive/kill/power");
  for (const sample of group) {
    const z = {
      deathRate: zScore(sample.diff.deathRate, stats.deathRate),
      survivalRate: zScore(sample.diff.survivalRate, stats.survivalRate),
      killRate: zScore(sample.diff.killRate, stats.killRate),
      powerLoss: zScore(sample.diff.powerLoss, stats.powerLoss),
    };
    const aSummary = `${formatRate(sample.a.deathRate)}/${formatRate(sample.a.survivalRate)}/${formatRate(sample.a.killRate)}/${formatNumber(sample.a.powerLoss)}`;
    const bSummary = `${formatRate(sample.b.deathRate)}/${formatRate(sample.b.survivalRate)}/${formatRate(sample.b.killRate)}/${formatNumber(sample.b.powerLoss)}`;
    console.log(
      [
        sample.source,
        sample.actualWinner.toUpperCase(),
        formatDecimal(z.deathRate),
        formatDecimal(z.survivalRate),
        formatDecimal(z.killRate),
        formatDecimal(z.powerLoss),
        aSummary,
        bSummary,
      ].join("\t"),
    );
  }
}

function printUnitBreakdowns(samples) {
  const withRows = samples.filter((sample) => unitRows(sample.matchSideA || {}).length || unitRows(sample.matchSideB || {}).length);
  if (!withRows.length) return;

  console.log("\nUnit breakdown checks");
  for (const sample of withRows) {
    console.log(`\n${sample.source}`);
    for (const [label, side] of [["A", sample.matchSideA], ["B", sample.matchSideB]]) {
      const rows = unitRows(side);
      if (!rows.length) {
        console.log(`${label}: no unitBreakdown rows yet`);
        continue;
      }
      const summary = summarizeUnitRows(rows);
      console.log(`${label}: rows=${rows.length} diff ${compareTotals(side, summary.totals)}`);
      for (const [tier, totals] of [...summary.byTier.entries()].sort().reverse()) {
        console.log(
          [
            `  ${tier}`,
            `soldiers=${formatNumber(totals.soldiers)}`,
            `kills=${formatNumber(totals.kills)}`,
            `deaths=${formatNumber(totals.deaths)}`,
            `survived=${formatNumber(totals.survived)}`,
            `deathRate=${formatRate(divide(totals.deaths, totals.soldiers))}`,
          ].join(" "),
        );
      }
    }
  }
}

function printTierSwing(samples) {
  const groups = groupBySlot(samples);
  console.log("\nTier swing from unitBreakdown");
  for (const [slotKey, group] of [...groups.entries()].sort()) {
    const usable = group.filter((sample) => unitRows(sample.matchSideA).length && unitRows(sample.matchSideB).length);
    if (usable.length < 2) continue;
    const statsBySideTier = new Map();
    for (const sample of usable) {
      for (const [sideLabel, side] of [["A", sample.matchSideA], ["B", sample.matchSideB]]) {
        const { byTier } = summarizeUnitRows(unitRows(side));
        for (const [tier, totals] of byTier.entries()) {
          const key = `${sideLabel}:${tier}`;
          const current = statsBySideTier.get(key) || [];
          current.push({
            source: sample.source,
            soldiers: totals.soldiers,
            kills: totals.kills,
            deaths: totals.deaths,
            survived: totals.survived,
            deathRate: divide(totals.deaths, totals.soldiers),
            survivalRate: divide(totals.survived, totals.soldiers),
            killShare: divide(totals.kills, number(side.kills)),
          });
          statsBySideTier.set(key, current);
        }
      }
    }

    console.log(`\n${slotKey}`);
    console.log("side/tier\tdeath rate swing\tkill share swing\trepeat values");
    for (const [key, rows] of [...statsBySideTier.entries()].sort()) {
      if (rows.length < 2) continue;
      const deathRates = rows.map((row) => row.deathRate);
      const killShares = rows.map((row) => row.killShare);
      console.log(
        [
          key,
          formatRate(Math.max(...deathRates) - Math.min(...deathRates)),
          formatRate(Math.max(...killShares) - Math.min(...killShares)),
          rows.map((row) => `${row.source}:d=${formatRate(row.deathRate)},kShare=${formatRate(row.killShare)}`).join(" | "),
        ].join("\t"),
      );
    }
  }
}

function main() {
  const samples = collectSamples();
  const groups = groupBySlot(samples);
  console.log("Repeat variance analysis");
  console.log("Dataset: samples/repeat-results-2026-04-30.json only.");
  console.log("2026-04-29 battles are intentionally excluded.");
  console.log("Rates are side metric differences from A perspective: A minus B.");
  console.log("z columns show how far each sample is from that slot's mean in standard deviations.");
  for (const slotKey of [...groups.keys()].sort()) {
    printGroup(slotKey, groups.get(slotKey));
  }
  printUnitBreakdowns(samples);
  printTierSwing(samples);
}

main();
