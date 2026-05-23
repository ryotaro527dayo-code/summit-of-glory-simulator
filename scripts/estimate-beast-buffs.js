const fs = require("fs");

const FAMILY_LABELS = {
  brute: "蛮兵",
  cavalry: "騎兵",
  ranged: "射兵",
  beast: "巨獣",
};
const STAT_LABELS = {
  attackPercent: "攻撃",
  defensePercent: "防御",
  hpPercent: "HP",
  damagePercent: "与ダメ",
};
const BASE_BUFF = {
  attackPercent: 80,
  defensePercent: 80,
  hpPercent: 10,
  damagePercent: 10,
};

function normalizeName(value) {
  return String(value || "")
    .normalize("NFKC")
    .replace(/\s+/g, "")
    .toLowerCase();
}

function parseDinoArg(arg) {
  const parts = String(arg).split(",").map((part) => part.trim()).filter(Boolean);
  if (parts.length < 3) {
    throw new Error(`Invalid beast input: ${arg}. Use name,level,stars[,skill1/skill2/skill3]`);
  }
  const [name, level, stars, skills] = parts;
  return {
    name,
    level: Number(level),
    stars: Number(stars),
    skillLevels: skills ? skills.split(/[\/|:]/).map((v) => Number(v) || 0) : undefined,
  };
}

function findRule(rules, dino) {
  const name = normalizeName(dino.name);
  return (rules.rules || []).find((rule) => (rule.aliases || []).some((alias) => name.includes(normalizeName(alias))));
}

function addBuff(target, family, buff) {
  if (!family) return;
  const current = target[family] || {};
  const next = { ...current };
  for (const key of Object.keys(STAT_LABELS)) {
    next[key] = (next[key] || 0) + (Number(buff[key]) || 0);
  }
  target[family] = next;
}

function estimateSkillLevel(level, stars) {
  const starBonus = Number(stars) >= 5 ? 2 : Number(stars) >= 3 ? 1 : 0;
  return Math.max(1, Math.min(8, Math.round((Number(level) || 0) / 13) + starBonus));
}

function estimateBaseStats(dino, rule) {
  const anchor = rule.anchor || {};
  const levelGrowth = rule.levelGrowth || {};
  const starGrowth = rule.starGrowth || {};
  const attackPerLevel = Number(levelGrowth.attackPercentPerLevel);
  const defensePerLevel = Number(levelGrowth.defensePercentPerLevel);
  const attackPerStar = Number(starGrowth.attackPercentPerStar) || 0;
  const defensePerStar = Number(starGrowth.defensePercentPerStar) || 0;
  const anchorAttack = Number(anchor.attackPercent);
  const anchorDefense = Number(anchor.defensePercent);
  if (![attackPerLevel, defensePerLevel, anchorAttack, anchorDefense].every(Number.isFinite)) return null;

  const levelDelta = (Number(dino.level) || 0) - (Number(anchor.level) || 0);
  const starDelta = (Number(dino.stars) || 0) - (Number(anchor.stars) || 0);
  const attackPercent = anchorAttack + levelDelta * attackPerLevel + starDelta * attackPerStar;
  const defensePercent = anchorDefense + levelDelta * defensePerLevel + starDelta * defensePerStar;

  if (rule.id === "kouseki-rex") {
    return {
      source: "estimated-level-star-split",
      byFamily: {
        cavalry: { attackPercent },
        brute: { defensePercent },
      },
    };
  }
  if (rule.id === "haou-tiger") {
    return {
      source: "estimated-level-star-split",
      byFamily: {
        brute: { attackPercent },
        cavalry: { attackPercent: defensePercent },
      },
    };
  }
  if (rule.id === "velociraptor") {
    return {
      source: "estimated-level-star-split",
      byFamily: {
        cavalry: { attackPercent },
        ranged: { attackPercent: defensePercent },
      },
    };
  }
  if (rule.id === "sokan-ryu") {
    return {
      source: "estimated-level-star-split",
      byFamily: {
        brute: { attackPercent },
        ranged: { attackPercent: defensePercent },
      },
    };
  }
  return {
    source: "estimated-level-star",
    byFamily: {
      [rule.targetFamily]: { attackPercent, defensePercent },
    },
  };
}

function estimateSkillBuffs(dino, rule) {
  const byFamily = {};
  const baseEstimate = estimateSkillLevel(dino.level, dino.stars);
  for (const skill of rule.combatSkills || []) {
    if (!skill.targetFamily || skill.type === "trigger") continue;
    const index = skill.index != null ? skill.index : 0;
    const skillLevel = Array.isArray(dino.skillLevels)
      ? Number(dino.skillLevels[index]) || 0
      : Math.max(1, baseEstimate - index);
    if (!skillLevel) continue;
    addBuff(byFamily, skill.targetFamily, {
      attackPercent: skillLevel * (Number(skill.attackPercentPerLevel) || 0),
      defensePercent: skillLevel * (Number(skill.defensePercentPerLevel) || 0),
      hpPercent: skillLevel * (Number(skill.hpPercentPerLevel) || 0),
      damagePercent: skillLevel * (Number(skill.damagePercentPerLevel) || 0),
    });
  }
  return byFamily;
}

function triggerSummary(rule) {
  return (rule.combatSkills || [])
    .filter((skill) => skill.type === "trigger")
    .map((skill) => ({
      name: skill.name,
      condition: skill.triggerCondition,
      effectPercentPerLevel: skill.effectPercentPerLevel,
      cd: skill.cd,
      inactiveIfBruteRatioAbove: skill.inactiveIfBruteRatioAbove,
      inactiveIfCavalryRatioAbove: skill.inactiveIfCavalryRatioAbove,
    }));
}

function estimateDino(rules, dino) {
  const rule = findRule(rules, dino);
  if (!rule) return { input: dino, matched: false, buffs: {}, triggers: [] };
  const buffs = {};
  const base = estimateBaseStats(dino, rule);
  if (base) {
    for (const [family, buff] of Object.entries(base.byFamily)) addBuff(buffs, family, buff);
  }
  const skillBuffs = estimateSkillBuffs(dino, rule);
  for (const [family, buff] of Object.entries(skillBuffs)) addBuff(buffs, family, buff);
  return {
    input: dino,
    matched: true,
    id: rule.id,
    name: rule.aliases?.[0] || dino.name,
    source: base?.source || "unknown",
    buffs,
    triggers: triggerSummary(rule),
  };
}

function combineBuffs(results, includeBase) {
  const combined = {};
  if (includeBase) {
    for (const family of Object.keys(FAMILY_LABELS)) addBuff(combined, family, BASE_BUFF);
  }
  for (const result of results) {
    for (const [family, buff] of Object.entries(result.buffs || {})) addBuff(combined, family, buff);
  }
  return combined;
}

function formatPercent(value) {
  return `${(Math.round((Number(value) || 0) * 100) / 100).toFixed(2)}%`;
}

function printTable(title, buffs) {
  console.log(`\n${title}`);
  console.log("兵種\t攻撃\t防御\tHP\t与ダメ");
  for (const family of Object.keys(FAMILY_LABELS)) {
    const buff = buffs[family] || {};
    console.log([
      FAMILY_LABELS[family],
      formatPercent(buff.attackPercent),
      formatPercent(buff.defensePercent),
      formatPercent(buff.hpPercent),
      formatPercent(buff.damagePercent),
    ].join("\t"));
  }
}

function main() {
  const args = process.argv.slice(2);
  if (!args.length || args.includes("--help")) {
    console.log("Usage: node scripts/estimate-beast-buffs.js \"怪力コング,77,5\" \"鉱石レックス,60,3\" \"覇王タイガー,53,5\"");
    console.log("Optional skill levels: name,level,stars,skill0/skill1/skill2");
    process.exit(args.includes("--help") ? 0 : 1);
  }
  const jsonMode = args.includes("--json");
  const cleanArgs = args.filter((arg) => arg !== "--json");
  const rules = JSON.parse(fs.readFileSync("samples/beast-buff-rules.json", "utf8"));
  const dinos = cleanArgs.map(parseDinoArg);
  const results = dinos.map((dino) => estimateDino(rules, dino));
  const beastOnly = combineBuffs(results, false);
  const withBase = combineBuffs(results, true);
  const output = { results, beastOnly, withBase };
  if (jsonMode) {
    console.log(JSON.stringify(output, null, 2));
    return;
  }
  console.log("猛獣推定");
  for (const result of results) {
    const input = result.input;
    if (!result.matched) {
      console.log(`- ${input.name} Lv${input.level} ★${input.stars}: 未登録`);
      continue;
    }
    console.log(`- ${input.name} Lv${input.level} ★${input.stars} => ${result.name} (${result.id}, ${result.source})`);
    for (const trigger of result.triggers) {
      console.log(`  trigger: ${trigger.name} / ${trigger.condition} / ${trigger.effectPercentPerLevel || 0}% per Lv / CD${trigger.cd || "?"}`);
    }
  }
  printTable("猛獣由来のみ", beastOnly);
  printTable("予想用合計: 猛獣推定 + 最低プレイヤー基礎(攻防80/HP与ダメ10)", withBase);
}

main();
