const FAMILY_LABELS = {
  infantry: "蛮兵",
  brute: "蛮兵",
  cavalry: "騎兵",
  ranged: "射兵",
  beast: "巨獣",
};

const FAMILY_ORDER = ["infantry", "cavalry", "ranged", "beast"];
const NAME_OVERRIDES = {
  "1:a": "A1 Ratnik",
  "1:b": "B1 준준",
  "2:a": "A2 maldw",
  "2:b": "B2 Altriga",
  "3:a": "A3 돌돌",
  "3:b": "B3 킬방원",
};

const ROLE_RULES = {
  infantry: {
    shield: [10, 7, 6, 4, 2, 1],
    firepower: [9, 8, 5, 3],
  },
  ranged: {
    frontMidFire: [10, 8, 6, 5, 2, 1],
    wideFire: [9, 7, 4, 3],
  },
  beast: {
    rearFire: [10, 8, 7, 5, 3, 1],
    frontBruiser: [9, 6, 4, 2],
  },
  cavalry: {
    frontWideFire: [10, 8, 6, 3, 2, 1],
    midWideFire: [9, 7, 5, 4],
  },
};

const matchTemplate = document.querySelector("#match-template");
const fighterTemplate = document.querySelector("#fighter-template");
const matchesEl = document.querySelector("#matches");

Object.assign(NAME_OVERRIDES, {
  "4:a": "Repeat A1 Ratnik",
  "4:b": "Repeat B1",
  "5:a": "Repeat A2 maldw",
  "5:b": "Repeat B2 Altriga",
  "6:a": "Repeat A3",
  "6:b": "Repeat B3",
});

let battleData = null;
let unitReference = null;
let repeatData = null;
let beastBuffRules = null;
let lightweightRepeatData = null;
let repeatCalibration = { bySlot: new Map(), defaultNoise: 0.012 };
let unitStats = new Map();
let manualMatch = null;

function $(selector) {
  return document.querySelector(selector);
}

function formatNumber(value) {
  return Math.round(Number(value) || 0).toLocaleString("ja-JP");
}

function formatPercent(value) {
  return `${((Number(value) || 0) * 100).toFixed(1)}%`;
}

function getControl(id) {
  return Number($(`#${id}`).value);
}

function normalizeType(type) {
  return type === "brute" ? "infantry" : type;
}

function rowList(side) {
  return side.unitBreakdown || side.unitBreakdownPartial || [];
}

function displayName(match, sideKey) {
  return NAME_OVERRIDES[`${match.slot}:${sideKey}`] || match[sideKey].name || `${sideKey.toUpperCase()}${match.slot}`;
}

function cloneData(value) {
  return JSON.parse(JSON.stringify(value));
}

function mergeSideFromBase(baseSide, currentSide) {
  const inherited = cloneData(baseSide || {});
  const current = cloneData(currentSide || {});
  return {
    ...inherited,
    ...current,
    warriorStatusBuffs: current.warriorStatusBuffs || inherited.warriorStatusBuffs,
    dinosaurs: current.dinosaurs || inherited.dinosaurs,
    unitBreakdown: current.unitBreakdown || inherited.unitBreakdown,
    unitBreakdownPartial: current.unitBreakdownPartial || inherited.unitBreakdownPartial,
  };
}

function resolveMatches(matches) {
  const bySlot = new Map((matches || []).map((match) => [match.slot, match]));
  return (matches || []).map((match) => {
    if (!match.sameSetupAsSlot) return match;
    const base = bySlot.get(match.sameSetupAsSlot);
    if (!base) return match;
    return {
      ...cloneData(base),
      ...cloneData(match),
      a: mergeSideFromBase(base.a, match.a),
      b: mergeSideFromBase(base.b, match.b),
      inheritedFrom: base.slot,
    };
  });
}

function buildUnitStats(reference) {
  unitStats = new Map();
  for (const unit of reference.units || []) {
    unitStats.set(`${normalizeType(unit.family)}:${unit.tier}`, unit.stats);
  }
}

function getUnitStat(type, tier) {
  const stats = unitStats.get(`${normalizeType(type)}:${tier}`);
  if (stats) return stats;
  const fallbackPower = Math.max(1, tier || 1);
  return {
    power: fallbackPower,
    attack: fallbackPower * 7,
    defense: fallbackPower * 5,
    hp: fallbackPower * 3,
    speed: 8,
  };
}

function normalizeBeastName(name) {
  return String(name || "").replace(/\s+/g, "").toLowerCase();
}

function findBeastRule(dino) {
  if (!beastBuffRules) return null;
  const name = normalizeBeastName(dino.name);
  return (beastBuffRules.rules || []).find((rule) => {
    return (rule.aliases || []).some((alias) => name.includes(normalizeBeastName(alias)));
  });
}

function triggerConditionsForSide(side) {
  const conditions = new Set();
  for (const dino of side.dinosaurs || []) {
    const rule = findBeastRule(dino);
    if (!rule) continue;
    for (const skill of rule.combatSkills || []) {
      if (skill.type === "trigger" && skill.triggerCondition) conditions.add(skill.triggerCondition);
    }
  }
  return conditions;
}

function statKeyForFamily(family, stat) {
  return `${family}${stat === "attack" ? "AttackPercent" : "DefensePercent"}`;
}

function inferDinoFamilyStats(dino, rule) {
  const family = rule.targetFamily;
  const combat = dino.combatStats || {};
  if (rule.id === "kouseki-rex") {
    const directCavalryAttack = Number(combat.cavalryAttackPercent);
    const directBruteDefense = Number(combat.bruteDefensePercent);
    if (Number.isFinite(directCavalryAttack) && Number.isFinite(directBruteDefense)) {
      return {
        source: "visible-combat-split",
        statsByFamily: {
          cavalry: { attackPercent: directCavalryAttack },
          brute: { defensePercent: directBruteDefense },
        },
      };
    }
  }
  if (rule.id === "haou-tiger") {
    const directBruteAttack = Number(combat.bruteAttackPercent);
    const directCavalryAttack = Number(combat.cavalryAttackPercent);
    if (Number.isFinite(directBruteAttack) && Number.isFinite(directCavalryAttack)) {
      return {
        source: "visible-combat-split",
        statsByFamily: {
          brute: { attackPercent: directBruteAttack },
          cavalry: { attackPercent: directCavalryAttack },
        },
      };
    }
  }
  if (rule.id === "velociraptor") {
    const directCavalryAttack = Number(combat.cavalryAttackPercent);
    const directRangedAttack = Number(combat.rangedAttackPercent);
    if (Number.isFinite(directCavalryAttack) && Number.isFinite(directRangedAttack)) {
      return {
        source: "visible-combat-split",
        statsByFamily: {
          cavalry: { attackPercent: directCavalryAttack },
          ranged: { attackPercent: directRangedAttack },
        },
      };
    }
  }
  if (rule.id === "sokan-ryu") {
    const directBruteAttack = Number(combat.bruteAttackPercent);
    const directRangedAttack = Number(combat.rangedAttackPercent);
    if (Number.isFinite(directBruteAttack) && Number.isFinite(directRangedAttack)) {
      return {
        source: "visible-combat-split",
        statsByFamily: {
          brute: { attackPercent: directBruteAttack },
          ranged: { attackPercent: directRangedAttack },
        },
      };
    }
  }
  const directAttack = Number(combat[statKeyForFamily(family, "attack")]);
  const directDefense = Number(combat[statKeyForFamily(family, "defense")]);
  if (Number.isFinite(directAttack) && Number.isFinite(directDefense)) {
    return { family, attackPercent: directAttack, defensePercent: directDefense, source: "visible-combat" };
  }

  const anchor = rule.anchor || {};
  const levelGrowth = rule.levelGrowth || {};
  const starGrowth = rule.starGrowth || {};
  const attackPerLevel = Number(levelGrowth.attackPercentPerLevel);
  const defensePerLevel = Number(levelGrowth.defensePercentPerLevel);
  const attackPerStar = Number(starGrowth.attackPercentPerStar) || 0;
  const defensePerStar = Number(starGrowth.defensePercentPerStar) || 0;
  const anchorAttack = Number(anchor.attackPercent);
  const anchorDefense = Number(anchor.defensePercent);
  if (
    !Number.isFinite(anchorAttack) ||
    !Number.isFinite(anchorDefense) ||
    !Number.isFinite(attackPerLevel) ||
    !Number.isFinite(defensePerLevel)
  ) {
    return null;
  }

  const levelDelta = (Number(dino.level) || 0) - (Number(anchor.level) || 0);
  const starDelta = (Number(dino.stars) || 0) - (Number(anchor.stars) || 0);
  const estimated = {
    family,
    attackPercent: anchorAttack + levelDelta * attackPerLevel + starDelta * attackPerStar,
    defensePercent: anchorDefense + levelDelta * defensePerLevel + starDelta * defensePerStar,
    source: "estimated-level-star",
  };
  if (rule.id === "kouseki-rex") {
    return {
      source: "estimated-level-star-split",
      statsByFamily: {
        cavalry: { attackPercent: estimated.attackPercent },
        brute: { defensePercent: estimated.defensePercent },
      },
    };
  }
  if (rule.id === "haou-tiger") {
    return {
      source: "estimated-level-star-split",
      statsByFamily: {
        brute: { attackPercent: estimated.attackPercent },
        cavalry: { attackPercent: estimated.defensePercent },
      },
    };
  }
  if (rule.id === "velociraptor") {
    return {
      source: "estimated-level-star-split",
      statsByFamily: {
        cavalry: { attackPercent: estimated.attackPercent },
        ranged: { attackPercent: estimated.defensePercent },
      },
    };
  }
  if (rule.id === "sokan-ryu") {
    return {
      source: "estimated-level-star-split",
      statsByFamily: {
        brute: { attackPercent: estimated.attackPercent },
        ranged: { attackPercent: estimated.defensePercent },
      },
    };
  }
  return estimated;
}

function estimateSkillLevel(dinoLevel, dinoStars) {
  const level = Number(dinoLevel) || 0;
  const stars = Number(dinoStars) || 1;
  // Base estimate from level. Stars bonus: higher stars → players tend to invest more.
  // +0 for ★1-2, +1 for ★3-4, +2 for ★5
  const starBonus = stars >= 5 ? 2 : stars >= 3 ? 1 : 0;
  return Math.max(1, Math.min(8, Math.round(level / 13) + starBonus));
}

function inferDinoSkillContribs(dino, rule) {
  const result = {};
  const baseEstimate = estimateSkillLevel(dino.level, dino.stars);
  (rule.combatSkills || []).forEach((skill) => {
    if (!skill.targetFamily || skill.type === "trigger") return;
    const index = skill.index != null ? skill.index : 0;
    let skillLevel;
    if (Array.isArray(dino.skillLevels)) {
      skillLevel = Number(dino.skillLevels[index]) || 0;
    } else {
      // Estimate all combat skills. Secondary skills tend to be close to primary
      // for high-level/high-star beasts (user confirmed). Use same base estimate
      // with a slight reduction for later indices to reflect typical investment order.
      skillLevel = Math.max(1, baseEstimate - index);
    }
    if (!skillLevel) return;
    const cur = result[skill.targetFamily] || {};
    result[skill.targetFamily] = {
      attackPercent: (cur.attackPercent || 0) + skillLevel * (skill.attackPercentPerLevel || 0),
      defensePercent: (cur.defensePercent || 0) + skillLevel * (skill.defensePercentPerLevel || 0),
      hpPercent: (cur.hpPercent || 0) + skillLevel * (skill.hpPercentPerLevel || 0),
      damagePercent: (cur.damagePercent || 0) + skillLevel * (skill.damagePercentPerLevel || 0),
    };
  });
  return result;
}

// Estimate casualty rates from score/shield analysis.
// winnerProbability: 0.5–1.0 (probability that winnerModel wins).
// Calibrated from 6 observed battles. Loser rates tend to under-predict near-wipes.
function estimateCasualtyRates(winnerModel, loserModel, winnerProbability) {
  const certainty = Math.min(1, Math.max(0, (winnerProbability - 0.5) * 2));

  const loserShield = Math.min(2.0, Math.max(0, loserModel.shieldCoverage || 0));
  const winnerShield = Math.min(2.0, Math.max(0, winnerModel.shieldCoverage || 0));
  const winnerBruteCoreGap = (winnerModel.buffedBruteCorePower + 1) / Math.max(1, loserModel.buffedBruteCorePower + 1);
  const loserCavalryReliance = safeDivide(
    loserModel.cavalryFirepowerPower,
    loserModel.highTierFirepowerPower + loserModel.eliteTierPower + loserModel.cavalryFirepowerPower,
  );
  const bruteCoreStopsCavalry = winnerBruteCoreGap >= 1.22
    && loserCavalryReliance >= 0.28
    && winnerModel.skillPressure >= loserModel.skillPressure * 1.03;

  // Loser death rate: 55% at even match → 97% at decisive.
  // Thin shield wall pushes toward higher casualties (front collapses early).
  const shieldPenalty = Math.max(0, 0.7 - loserShield) * 0.15;
  const loserRate = Math.min(0.99, 0.55 + certainty * 0.42 + shieldPenalty + (bruteCoreStopsCavalry ? 0.035 : 0));

  // Winner death rate: 27% at even → 14% at decisive.
  // More loser shields = longer battle = more winner casualties.
  const baseWinnerRate = 0.27 - certainty * 0.13;
  const winnerRate = Math.max(0.05, Math.min(0.50,
    baseWinnerRate + loserShield * 0.07 - winnerShield * 0.03 - (bruteCoreStopsCavalry ? 0.085 : 0)
  ));

  return { winnerRate, loserRate };
}

function closeMirrorVarianceProfile(aModel, bModel, probability) {
  const aSoldiers = Math.max(1, aModel.totalSoldiers || aModel.rowSummary?.totals?.soldiers || 0);
  const bSoldiers = Math.max(1, bModel.totalSoldiers || bModel.rowSummary?.totals?.soldiers || 0);
  const soldierGap = aSoldiers / bSoldiers;
  const aProtectedPerSoldier = aModel.protectedFirepower / aSoldiers;
  const bProtectedPerSoldier = bModel.protectedFirepower / bSoldiers;
  const protectedEfficiencyGap = aProtectedPerSoldier / Math.max(1, bProtectedPerSoldier);
  const aHighTierDensity = safeDivide(aModel.highTierFirepowerPower + aModel.eliteTierPower, aModel.rawPower);
  const bHighTierDensity = safeDivide(bModel.highTierFirepowerPower + bModel.eliteTierPower, bModel.rawPower);
  const highTierDensityGap = (aHighTierDensity + 0.01) / Math.max(0.01, bHighTierDensity + 0.01);
  const skillPressureGap = (aModel.skillPressure + 1) / Math.max(1, bModel.skillPressure + 1);
  const beastPressureGap = (aModel.beastPressure + 1) / Math.max(1, bModel.beastPressure + 1);
  const familyBuffGap = (aModel.weightedFamilyBuff + 0.2) / Math.max(0.2, bModel.weightedFamilyBuff + 0.2);
  const lowerTierSimilarity = compositionSimilarity(aModel.lowerTierByType, bModel.lowerTierByType);
  const highTierEdge = Math.sqrt(highTierDensityGap * protectedEfficiencyGap);
  const isClose = probability > 0.32 && probability < 0.68;
  const similarSoldierCount = soldierGap >= 1 / 1.18 && soldierGap <= 1.18;
  const similarHighTierDensity = highTierDensityGap >= 0.88 && highTierDensityGap <= 1 / 0.88;
  const similarProtectedEfficiency = protectedEfficiencyGap >= 0.88 && protectedEfficiencyGap <= 1 / 0.88;
  const similarBuffPressure = skillPressureGap >= 0.88 && skillPressureGap <= 1 / 0.88
    && beastPressureGap >= 0.88 && beastPressureGap <= 1 / 0.88
    && familyBuffGap >= 0.86 && familyBuffGap <= 1 / 0.86;
  const similarLowerTier = lowerTierSimilarity >= 0.86;
  const balancedFamilyMix = (aModel.activeFamilyCount || 0) >= 3 && (bModel.activeFamilyCount || 0) >= 3;
  const applies = isClose && similarSoldierCount && similarBuffPressure && similarLowerTier && balancedFamilyMix;
  const nearlyIdenticalHighTier = similarHighTierDensity && similarProtectedEfficiency
    && highTierEdge > 1 / 1.04 && highTierEdge < 1.04;
  return {
    applies,
    nearlyIdenticalHighTier,
    modestHighTierEdge: highTierEdge >= 1.04 && highTierEdge <= 1.18,
    modestHighTierDisadvantage: highTierEdge <= 1 / 1.04 && highTierEdge >= 1 / 1.18,
    highTierEdge,
  };
}

// Pre-battle power delta estimate for one side.
// aProbability: probability that A (this side when sideKey="a") wins.
// Uses estimated death count fed into deathOrderPrediction to distribute by exposure.
function preBattleEstimate(side, thisSideModel, opponentModel, aProbability) {
  const isSideWinner = aProbability >= 0.5;
  const winnerModel = isSideWinner ? thisSideModel : opponentModel;
  const loserModel = isSideWinner ? opponentModel : thisSideModel;
  const winnerProb = isSideWinner ? aProbability : 1 - aProbability;

  const { winnerRate, loserRate } = estimateCasualtyRates(winnerModel, loserModel, winnerProb);
  const thisRate = isSideWinner ? winnerRate : loserRate;

  const soldiers = Number(side.soldiers) || 0;
  const estimatedDeaths = Math.round(soldiers * thisRate);
  const { rows, predictedDeathPowerLoss } = deathOrderPrediction(side, estimatedDeaths);
  const maxPowerLoss = Number(thisSideModel.rawPower) || predictedDeathPowerLoss;
  const cappedPowerLoss = Math.min(predictedDeathPowerLoss, maxPowerLoss);
  const mirror = closeMirrorVarianceProfile(thisSideModel, opponentModel, aProbability);
  const lowFactor = mirror.applies && mirror.nearlyIdenticalHighTier ? 0.68 : mirror.applies ? 0.72 : 0.80;
  const highFactor = mirror.applies && mirror.nearlyIdenticalHighTier ? 1.32 : mirror.applies ? 1.30 : 1.20;
  const low = Math.min(maxPowerLoss, Math.round(cappedPowerLoss * lowFactor));
  const high = Math.min(maxPowerLoss, Math.round(cappedPowerLoss * highFactor));

  return {
    deathRate: thisRate,
    estimatedDeaths,
    deathOrderRows: rows,
    estimatedPowerLoss: cappedPowerLoss,
    maxPowerLoss,
    low,
    high,
    rangeLowFactor: lowFactor,
    rangeHighFactor: highFactor,
    rangeVolatility: mirror.applies ? "close-mirror" : "normal",
  };
}

function attachPowerLossRatios(aPreBattle, bPreBattle) {
  const aLoss = Number(aPreBattle.estimatedPowerLoss) || 0;
  const bLoss = Number(bPreBattle.estimatedPowerLoss) || 0;
  aPreBattle.powerLossRatio = bLoss ? aLoss / bLoss : null;
  bPreBattle.powerLossRatio = aLoss ? bLoss / aLoss : null;
  aPreBattle.powerLossGapToOpponent = aLoss - bLoss;
  bPreBattle.powerLossGapToOpponent = bLoss - aLoss;
}

function estimateTriggerCount(skill, rows, side) {
  const cd = Number(skill.cd) || 3;
  const maxT = Number(skill.maxTriggersPerBattle) || 10;
  const totalSoldiers = rows.reduce((sum, r) => sum + (Number(r.soldiers) || 0), 1);
  const totalDeaths = Number(side.deaths) || 0;
  const lossRate = totalDeaths > 0 ? totalDeaths / totalSoldiers : null;
  // CD3→5, CD2→7.5 as mid-battle baseline; scale ±50% by loss intensity
  const cdBase = 15 / cd;
  const intensity = lossRate !== null ? Math.min(1.5, 0.5 + lossRate * 2) : 0.8;

  if (skill.triggerCondition === "non-brute-ally-row") {
    // Fires when non-brute row is attacked. Same count shared across all dinos with this skill.
    const nonBruteRows = rows.filter((r) => normalizeType(r.type) !== "infantry").length;
    return Math.min(Math.round(nonBruteRows * cdBase / 3 * intensity), maxT);
  }
  if (skill.triggerCondition === "brute-attacks" || skill.triggerCondition === "brute-receives-damage") {
    // ブラッドレイジ等: fires when brute acts or takes damage, limited by CD.
    const bruteRows = rows.filter((r) => normalizeType(r.type) === "infantry").length;
    return Math.min(Math.round(bruteRows * cdBase / 2 * intensity), maxT);
  }
  if (skill.triggerCondition === "ranged-attacks") {
    const rangedRows = rows.filter((r) => normalizeType(r.type) === "ranged").length;
    return Math.min(Math.round(rangedRows * cdBase / 2 * intensity), maxT);
  }
  if (skill.triggerCondition === "dead-cavalry-row") {
    // 死騎の復讐: fires when cavalry receives mortal blow.
    const cavalryRows = rows.filter((r) => normalizeType(r.type) === "cavalry");
    const wipedRows = cavalryRows.filter((r) => {
      const s = Number(r.soldiers) || 1;
      return (Number(r.deaths) || 0) / s >= 0.5;
    }).length;
    return Math.min(wipedRows > 0 ? wipedRows : Math.round(cavalryRows.length * 0.35), maxT);
  }
  return 0;
}

function calcTriggerBonus(side, rows, bruteAttackBase, cavalryAttackBase) {
  if (!$("#trigger-skills").checked) return 0;
  const totalSoldiers = rows.reduce((sum, r) => sum + (Number(r.soldiers) || 0), 1);
  const bruteSoldiers = rows.filter((r) => normalizeType(r.type) === "infantry").reduce((sum, r) => sum + (Number(r.soldiers) || 0), 0);
  const cavalrySoldiers = rows.filter((r) => normalizeType(r.type) === "cavalry").reduce((sum, r) => sum + (Number(r.soldiers) || 0), 0);
  const rangedSoldiers = rows.filter((r) => normalizeType(r.type) === "ranged").reduce((sum, r) => sum + (Number(r.soldiers) || 0), 0);
  const bruteRatio = bruteSoldiers / totalSoldiers;
  const cavalryRatio = cavalrySoldiers / totalSoldiers;
  const rangedRatio = rangedSoldiers / totalSoldiers;
  const rangedAttackBase = rows.filter((r) => normalizeType(r.type) === "ranged").reduce((sum, r) => {
    const stats = getUnitStat("ranged", r.tier);
    const buffs = buffMultipliers(side, "ranged");
    return sum + (Number(r.soldiers) || 0) * stats.attack * buffs.attack * buffs.damage * 1.12;
  }, 0);

  let bonus = 0;
  for (const dino of side.dinosaurs || []) {
    const rule = findBeastRule(dino);
    if (!rule) continue;
    for (const skill of rule.combatSkills || []) {
      if (skill.type !== "trigger") continue;
      if (skill.inactiveIfBruteRatioAbove != null && bruteRatio > Number(skill.inactiveIfBruteRatioAbove)) continue;
      if (skill.inactiveIfCavalryRatioAbove != null && cavalryRatio > Number(skill.inactiveIfCavalryRatioAbove)) continue;
      if (skill.inactiveIfRangedRatioAbove != null && rangedRatio > Number(skill.inactiveIfRangedRatioAbove)) continue;
      const index = skill.index != null ? skill.index : 0;
      let skillLevel;
      if (Array.isArray(dino.skillLevels)) {
        skillLevel = Number(dino.skillLevels[index]) || 0;
      } else {
        skillLevel = estimateSkillLevel(dino.level, dino.stars);
      }
      if (!skillLevel) continue;
      const effectPct = Number(skill.effectPercentPerLevel) || 0;
      const triggers = estimateTriggerCount(skill, rows, side);
      const base = skill.triggerCondition === "dead-cavalry-row" ? cavalryAttackBase
        : skill.triggerCondition === "ranged-attacks" ? rangedAttackBase
        : bruteAttackBase;
      bonus += triggers * base * skillLevel * effectPct / 100;
    }
  }
  return bonus;
}

function estimatePlayerBaseBuffs(totalPower) {
  // Confirmed from user: player research gives ~80% attack/defense and ~10% HP/damage to all families.
  const atk = 80;
  const hp = 10;
  return ["brute", "cavalry", "ranged", "beast"].reduce((acc, family) => {
    acc[family] = { attackPercent: atk, defensePercent: atk, hpPercent: hp, damagePercent: hp };
    return acc;
  }, {});
}

function inferWarriorStatusBuffs(side) {
  const inferred = {};

  function addBuff(family, buff) {
    const cur = inferred[family] || {};
    inferred[family] = {
      attackPercent: (cur.attackPercent || 0) + (buff.attackPercent || 0),
      defensePercent: (cur.defensePercent || 0) + (buff.defensePercent || 0),
      hpPercent: (cur.hpPercent || 0) + (buff.hpPercent || 0),
      damagePercent: (cur.damagePercent || 0) + (buff.damagePercent || 0),
    };
  }

  for (const dino of side.dinosaurs || []) {
    const rule = findBeastRule(dino);
    if (!rule) continue;
    const stats = inferDinoFamilyStats(dino, rule);
    if (stats?.statsByFamily) {
      for (const [family, buff] of Object.entries(stats.statsByFamily)) addBuff(family, buff);
    } else if (stats) {
      addBuff(stats.family, { attackPercent: stats.attackPercent, defensePercent: stats.defensePercent });
    }
    const skillBuffs = inferDinoSkillContribs(dino, rule);
    for (const [family, buff] of Object.entries(skillBuffs)) addBuff(family, buff);
  }

  const base = estimatePlayerBaseBuffs(side.totalPower);
  for (const [family, buff] of Object.entries(base)) addBuff(family, buff);

  return inferred;
}

function getBuff(side, type) {
  const buffs = side.warriorStatusBuffs || side.estimatedWarriorStatusBuffs || inferWarriorStatusBuffs(side);
  const family = type === "infantry" ? "brute" : type;
  return buffs[family] || {};
}

function buffMultipliers(side, type) {
  const buff = getBuff(side, type);
  const attack = 1 + (Number(buff.attackPercent) || 0) / 100;
  const defense = 1 + (Number(buff.defensePercent) || 0) / 100;
  const hp = 1 + (Number(buff.hpPercent) || 0) / 100;
  const damage = 1 + (Number(buff.damagePercent) || 0) / 100;
  return { attack, defense, hp, damage };
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function includesTier(list, tier) {
  return (list || []).includes(Number(tier));
}

function unitRoleProfile(type, tier) {
  const family = normalizeType(type);
  const rules = ROLE_RULES[family] || {};

  if (family === "infantry") {
    if (includesTier(rules.shield, tier)) {
      return { role: "shield", label: "shield", position: "front", shieldWeight: 1.42, firepowerWeight: 0.36, exposure: 1.34, reachWeight: 0.82 };
    }
    return { role: "firepower", label: "firepower", position: "protected", shieldWeight: 0.72, firepowerWeight: 1.34, exposure: 0.82, reachWeight: 1 };
  }

  if (family === "ranged") {
    const wide = includesTier(rules.wideFire, tier);
    return { role: "firepower", label: wide ? "wide fire" : "front-mid fire", position: wide ? "mid" : "rear", shieldWeight: 0.62, firepowerWeight: wide ? 1.28 : 1.14, exposure: wide ? 0.82 : 0.68, reachWeight: wide ? 1.18 : 1.04 };
  }

  if (family === "beast") {
    if (includesTier(rules.frontBruiser, tier)) {
      return { role: "bruiser", label: "front bruiser", position: "front", shieldWeight: 1.2, firepowerWeight: 0.92, exposure: 1.18, reachWeight: 0.96 };
    }
    return { role: "firepower", label: "rear fire", position: "rear", shieldWeight: 0.7, firepowerWeight: 1.28, exposure: 0.72, reachWeight: 1.12 };
  }

  if (family === "cavalry") {
    const front = includesTier(rules.frontWideFire, tier);
    return { role: "wide-attacker", label: front ? "front wide fire" : "mid wide fire", position: front ? "front" : "mid", shieldWeight: front ? 0.98 : 0.78, firepowerWeight: front ? 1.08 : 1.22, exposure: front ? 1.22 : 0.92, reachWeight: 1.2 };
  }

  return { role: "unknown", label: "unknown", position: "mid", shieldWeight: 1, firepowerWeight: 1, exposure: 1, reachWeight: 1 };
}

function highTierMultiplier(tier) {
  const value = Number(tier) || 0;
  if (value >= 10) return 1.55;
  if (value >= 9) return 1.38;
  if (value >= 8) return 1.22;
  return 1;
}

function visibleBeastPressure(side) {
  return (side.dinosaurs || []).reduce((sum, dino) => {
    const level = Number(dino.level) || 0;
    const stars = Number(dino.stars) || 1;
    const skillLevels = Array.isArray(dino.skillLevels)
      ? dino.skillLevels.reduce((skillSum, value) => skillSum + (Number(value) || 0), 0)
      : estimateSkillLevel(level, stars) * 3;
    return sum + level * Math.max(1, stars) + skillLevels * 18;
  }, 0);
}

function dinosaurScore(side) {
  return (side.dinosaurs || []).reduce((sum, dino) => {
    const visible = dino.visibleCombat || {};
    const combat = dino.combatStats || {};
    const crossed = Number(visible.crossedSwords) || 0;
    const claw = Number(visible.claw) || 0;
    const levelStars = (Number(dino.level) || 0) * Math.max(1, Number(dino.stars) || 1);
    const limit = Number(combat.warriorLimit) || 0;
    return sum + crossed + claw * 220 + levelStars * 18 + limit * 0.04;
  }, 0);
}

function summarizeRows(rows) {
  const byType = new Map();
  const totals = { soldiers: 0, kills: 0, deaths: 0, wounded: 0, survived: 0 };
  for (const row of rows) {
    const type = normalizeType(row.type);
    const current = byType.get(type) || { soldiers: 0, kills: 0, deaths: 0, survived: 0 };
    for (const key of Object.keys(totals)) totals[key] += Number(row[key]) || 0;
    current.soldiers += Number(row.soldiers) || 0;
    current.kills += Number(row.kills) || 0;
    current.deaths += Number(row.deaths) || 0;
    current.survived += Number(row.survived) || 0;
    byType.set(type, current);
  }
  return { byType, totals };
}

function safeDivide(value, total) {
  return total ? value / total : 0;
}

function compositionSimilarity(aByType = {}, bByType = {}) {
  const aTotal = FAMILY_ORDER.reduce((sum, type) => sum + (Number(aByType[type]) || 0), 0);
  const bTotal = FAMILY_ORDER.reduce((sum, type) => sum + (Number(bByType[type]) || 0), 0);
  if (!aTotal || !bTotal) return 0;
  const diff = FAMILY_ORDER.reduce((sum, type) => {
    const aShare = (Number(aByType[type]) || 0) / aTotal;
    const bShare = (Number(bByType[type]) || 0) / bTotal;
    return sum + Math.abs(aShare - bShare);
  }, 0);
  return clamp(1 - diff / 2, 0, 1);
}

function deathOrderPhase(profile) {
  if (profile.role === "shield" || profile.role === "bruiser") return 1;
  if (profile.position === "front") return 1;
  if (profile.position === "mid") return 2;
  if (profile.position === "protected") return 3;
  return 4;
}

function deathOrderWeight(profile, tier) {
  const tierDurability = 1 + Math.max(0, (Number(tier) || 1) - 6) * 0.08;
  return Math.max(0.1, profile.exposure / tierDurability);
}

function deathPhaseLabel(phase) {
  return {
    1: "front",
    2: "mid",
    3: "protected",
    4: "rear",
  }[phase] || "line";
}

function deathOrderPrediction(side, incomingKills) {
  const rows = rowList(side);
  const kills = Number(incomingKills) || 0;
  if (!rows.length || kills === 0) return { rows: [], predictedDeathPowerLoss: 0 };

  const weighted = rows.map((row) => {
    const type = normalizeType(row.type);
    const profile = unitRoleProfile(type, row.tier);
    const stats = getUnitStat(type, row.tier);
    const soldiers = Number(row.soldiers) || 0;
    return {
      row,
      stats,
      profile,
      soldiers,
      phase: deathOrderPhase(profile),
      exposureScore: soldiers * deathOrderWeight(profile, row.tier),
      predictedDeaths: 0,
    };
  });

  let remainingKills = Math.min(kills, weighted.reduce((sum, item) => sum + item.soldiers, 0));
  for (const phase of [1, 2, 3, 4]) {
    if (remainingKills <= 0) break;
    const phaseRows = weighted.filter((item) => item.phase === phase && item.predictedDeaths < item.soldiers);
    const phaseCapacity = phaseRows.reduce((sum, item) => sum + item.soldiers - item.predictedDeaths, 0);
    if (!phaseCapacity) continue;

    const phaseKills = Math.min(remainingKills, phaseCapacity);
    const totalWeight = phaseRows.reduce((sum, item) => sum + item.exposureScore, 0);
    let assigned = 0;

    phaseRows.forEach((item, index) => {
      const capacity = item.soldiers - item.predictedDeaths;
      const isLast = index === phaseRows.length - 1;
      const share = totalWeight > 0 ? item.exposureScore / totalWeight : 1 / phaseRows.length;
      const target = isLast ? phaseKills - assigned : Math.round(phaseKills * share);
      const deaths = Math.min(capacity, Math.max(0, target));
      item.predictedDeaths += deaths;
      assigned += deaths;
    });

    remainingKills -= assigned;
  }

  let predictedDeathPowerLoss = 0;
  const predictedRows = weighted.map(({ row, stats, soldiers, predictedDeaths, phase }) => {
    const powerLoss = predictedDeaths * (Number(stats.power) || 1);
    predictedDeathPowerLoss += powerLoss;
    return { type: row.type, tier: row.tier, soldiers, predictedDeaths, powerLoss, deathOrderPhase: phase };
  });

  return { rows: predictedRows, predictedDeathPowerLoss };
}

function mean(values) {
  return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
}

function standardDeviation(values) {
  if (values.length < 2) return 0;
  const avg = mean(values);
  return Math.sqrt(mean(values.map((value) => (value - avg) ** 2)));
}

function sideRepeatMetrics(side, opponent) {
  const soldiers = Number(side.soldiers) || 0;
  const opponentSoldiers = Number(opponent.soldiers) || 0;
  const powerLoss = Math.abs(Number(side.displayPowerDelta ?? side.powerDelta) || 0);
  return {
    deathRate: safeDivide(Number(side.deaths) || 0, soldiers),
    survivalRate: safeDivide(Number(side.survived) || 0, soldiers),
    killRate: safeDivide(Number(side.kills) || 0, opponentSoldiers),
    powerLossPerSoldier: safeDivide(powerLoss, soldiers),
  };
}

function collectRepeatMatches(data) {
  const matches = [...(data.matches || [])];
  for (const set of data.sets || []) {
    for (const match of set.matches || []) {
      matches.push({
        slot: match.slot,
        actualWinner: match.actualWinner === "left" ? "a" : match.actualWinner === "right" ? "b" : match.actualWinner,
        a: match.left,
        b: match.right,
      });
    }
  }
  return matches;
}

function buildRepeatCalibration(...datasets) {
  const groups = new Map();
  for (const match of datasets.flatMap((data) => collectRepeatMatches(data || {}))) {
    const a = sideRepeatMetrics(match.a || {}, match.b || {});
    const b = sideRepeatMetrics(match.b || {}, match.a || {});
    const rows = groups.get(match.slot) || [];
    rows.push({
      deathRate: a.deathRate - b.deathRate,
      survivalRate: a.survivalRate - b.survivalRate,
      killRate: a.killRate - b.killRate,
      powerLossPerSoldier: a.powerLossPerSoldier - b.powerLossPerSoldier,
    });
    groups.set(match.slot, rows);
  }

  const bySlot = new Map();
  const noises = [];
  for (const [slot, rows] of groups.entries()) {
    const sd = {
      deathRate: standardDeviation(rows.map((row) => row.deathRate)),
      survivalRate: standardDeviation(rows.map((row) => row.survivalRate)),
      killRate: standardDeviation(rows.map((row) => row.killRate)),
      powerLossPerSoldier: standardDeviation(rows.map((row) => row.powerLossPerSoldier)),
    };
    const probabilityNoise = Math.min(
      0.08,
      Math.max(0.012, 0.008 + sd.deathRate * 0.55 + sd.killRate * 0.22 + sd.powerLossPerSoldier * 0.012),
    );
    const calibration = { samples: rows.length, sd, probabilityNoise };
    bySlot.set(slot, calibration);
    noises.push(probabilityNoise);
  }

  return { bySlot, defaultNoise: mean(noises) || 0.012 };
}

function repeatSlotKey(match) {
  if (typeof match.slot === "string" && match.slot.includes("B")) return match.slot;
  const slot = Number(match.sameSetupAsSlot || match.slot);
  return slot === 1 ? "A1B1" : slot === 2 ? "A2B2" : slot === 3 ? "A3B3" : String(match.slot);
}

function calibratedNoiseForMatch(match) {
  const calibration = repeatCalibration.bySlot.get(repeatSlotKey(match));
  return calibration ? calibration.probabilityNoise : repeatCalibration.defaultNoise;
}

function sideModel(side) {
  const rows = rowList(side);
  const totalSoldiers = Number(side.soldiers) || rows.reduce((sum, row) => sum + (Number(row.soldiers) || 0), 0);
  let attackBase = 0;
  let defenseBase = 0;
  let roleAttackBase = 0;
  let roleShieldBase = 0;
  let firepowerSurvivalBase = 0;
  let shieldSoldiers = 0;
  let firepowerSoldiers = 0;
  let exposedFirepowerSoldiers = 0;
  let rawPower = 0;
  let deathPowerLoss = 0;
  let familyBuffPower = 0;
  let bruteAttackBase = 0;
  let cavalryAttackBase = 0;
  let cavalryFirepowerPower = 0;
  let highTierFirepowerPower = 0;
  let eliteTierPower = 0;
  let t8PlusPower = 0;
  let t7BruteShieldPower = 0;
  let t7BruteShieldSoldiers = 0;
  let t10BruteShieldPower = 0;
  let t10BruteShieldSoldiers = 0;
  let t9BruteFirepowerPower = 0;
  let t9BruteFirepowerSoldiers = 0;
  let t9BruteRoleAttackBase = 0;
  let t8BruteFirepowerPower = 0;
  let t8BruteFirepowerSoldiers = 0;
  let t8BruteRoleAttackBase = 0;
  let buffedBruteSecondLinePower = 0;
  let bruteSecondLineSoldiers = 0;
  let directHighTierMainDeathPower = 0;
  let directBruteMainDeathPower = 0;
  let nonBruteHighTierFirepowerPower = 0;
  let nonBruteFireBuffPower = 0;
  let legacyShieldPower = 0;
  let buffedBruteShieldPower = 0;
  let buffedBruteCorePower = 0;
  let triggerBaitRows = 0;
  let nonBruteTriggerRows = 0;
  let cavalryMortalTriggerRows = 0;
  let cavalryMortalTriggerMass = 0;
  let bruteTriggerRows = 0;
  let bruteTriggerMass = 0;
  const triggerConditions = triggerConditionsForSide(side);
  const smallRowLimit = Math.max(250, (Number(side.soldiers) || 0) * 0.006);
  const roleByType = new Map();
  const lowerTierByType = { infantry: 0, cavalry: 0, ranged: 0, beast: 0 };
  const activeFamilyRows = { infantry: 0, cavalry: 0, ranged: 0, beast: 0 };

  for (const row of rows) {
    const type = normalizeType(row.type);
    const stats = getUnitStat(type, row.tier);
    const buffs = buffMultipliers(side, type);
    const soldiers = Number(row.soldiers) || 0;
    const survived = Number(row.survived) || 0;
    const deaths = Number(row.deaths) || 0;
    const profile = unitRoleProfile(type, row.tier);
    const attackRole = type === "ranged" ? 1.12 : type === "cavalry" ? 1.08 : type === "beast" ? 1.04 : 1;
    const frontRole = type === "infantry" ? 1.22 : type === "cavalry" ? 1.04 : type === "beast" ? 1.02 : 0.88;
    const rowPower = soldiers * (Number(stats.power) || 1);
    const rowBuffValue = buffs.attack * Math.sqrt(buffs.defense * buffs.hp) * buffs.damage;
    const unitAttack = soldiers * stats.attack * buffs.attack * buffs.damage * attackRole;
    const unitDefense = soldiers * (stats.defense + stats.hp * 1.8) * buffs.defense * buffs.hp * frontRole;
    const tierMultiplier = highTierMultiplier(row.tier);
    const roleAttack = unitAttack * profile.firepowerWeight * profile.reachWeight * tierMultiplier / Math.sqrt(profile.exposure);
    const roleShield = unitDefense * profile.shieldWeight * Math.sqrt(tierMultiplier) / profile.exposure;
    const survivedAttack = survived * stats.attack * buffs.attack * buffs.damage * profile.firepowerWeight * profile.reachWeight * tierMultiplier;
    attackBase += unitAttack;
    defenseBase += unitDefense;
    roleAttackBase += roleAttack;
    if (type === "infantry") bruteAttackBase += unitAttack;
    if (type === "cavalry") cavalryAttackBase += unitAttack;
    if (type === "cavalry" && profile.role !== "shield") cavalryFirepowerPower += rowPower * tierMultiplier * buffs.attack;
    if (Number(row.tier) >= 8) t8PlusPower += rowPower * tierMultiplier;
    if (type === "infantry" && Number(row.tier) === 7 && (profile.role === "shield" || profile.role === "bruiser")) {
      t7BruteShieldPower += rowPower;
      t7BruteShieldSoldiers += soldiers;
    }
    if (type === "infantry" && Number(row.tier) === 10 && (profile.role === "shield" || profile.role === "bruiser")) {
      t10BruteShieldPower += unitDefense * profile.shieldWeight * Math.sqrt(tierMultiplier);
      t10BruteShieldSoldiers += soldiers;
    }
    if (type === "infantry" && Number(row.tier) >= 8 && profile.role !== "shield") {
      t8BruteFirepowerPower += rowPower * tierMultiplier * Math.sqrt(buffs.attack * buffs.defense);
      buffedBruteSecondLinePower += rowPower * tierMultiplier * Math.sqrt(buffs.attack * buffs.defense * buffs.hp);
      bruteSecondLineSoldiers += soldiers;
    }
    if (type === "infantry" && Number(row.tier) === 9 && profile.role !== "shield") {
      t9BruteFirepowerPower += roleAttack * Math.sqrt(buffs.defense);
      t9BruteFirepowerSoldiers += soldiers;
      t9BruteRoleAttackBase += roleAttack;
    }
    if (type === "infantry" && Number(row.tier) === 8 && profile.role !== "shield") {
      t8BruteFirepowerSoldiers += soldiers;
      t8BruteRoleAttackBase += roleAttack;
    }
    if (type !== "infantry" && profile.role !== "shield" && Number(row.tier) >= 8) {
      nonBruteHighTierFirepowerPower += rowPower * tierMultiplier * buffs.attack * buffs.damage;
    }
    if (type !== "infantry" && Number(row.tier) >= 8) {
      nonBruteFireBuffPower += rowPower * Math.max(0, rowBuffValue - 1);
    }
    roleShieldBase += roleShield;
    firepowerSurvivalBase += survivedAttack;
    if (profile.role === "shield" || profile.role === "bruiser") shieldSoldiers += soldiers;
    if (profile.role !== "shield") firepowerSoldiers += soldiers;
    if (profile.role !== "shield" && profile.position === "front") exposedFirepowerSoldiers += soldiers;
    if (profile.role !== "shield" && Number(row.tier) >= 8) highTierFirepowerPower += rowPower * tierMultiplier;
    if (Number(row.tier) >= 9) eliteTierPower += rowPower * tierMultiplier;
    if (profile.role !== "shield" && Number(row.tier) >= 8) {
      const directDeathPower = deaths * (Number(stats.power) || 1);
      directHighTierMainDeathPower += directDeathPower;
      if (type === "infantry") directBruteMainDeathPower += directDeathPower;
    }
    if ((profile.role === "shield" || profile.role === "bruiser") && Number(row.tier) <= 7) legacyShieldPower += rowPower;
    if (Number(row.tier) <= 7) lowerTierByType[type] = (lowerTierByType[type] || 0) + soldiers;
    if (soldiers > 0) activeFamilyRows[type] = (activeFamilyRows[type] || 0) + 1;
    if (type === "infantry" && (profile.role === "shield" || profile.role === "bruiser") && Number(row.tier) <= 7) {
      buffedBruteShieldPower += unitDefense * profile.shieldWeight;
    }
    if (type === "infantry") {
      buffedBruteCorePower += rowPower * tierMultiplier * Math.sqrt(buffs.attack * buffs.defense);
    }
    const smallLowTierRow = Number(row.tier) <= 5 && soldiers > 0 && soldiers <= smallRowLimit;
    if (triggerConditions.has("non-brute-ally-row") && smallLowTierRow && type !== "infantry") {
      nonBruteTriggerRows += 1;
      triggerBaitRows += 1;
    }
    if (triggerConditions.has("dead-cavalry-row") && type === "cavalry") {
      cavalryMortalTriggerRows += 1;
      const tierWeight = Number(row.tier) <= 5 ? 1 : Number(row.tier) <= 7 ? 0.55 : 0.22;
      cavalryMortalTriggerMass += Math.min(soldiers, smallRowLimit * 2) * tierWeight;
    }
    if ((triggerConditions.has("brute-attacks") || triggerConditions.has("brute-receives-damage")) && type === "infantry") {
      bruteTriggerRows += 1;
      bruteTriggerMass += soldiers * (profile.role === "shield" ? 1 : 0.55);
    }
    rawPower += rowPower;
    familyBuffPower += rowPower * rowBuffValue;
    deathPowerLoss += deaths * (Number(stats.power) || 1);

    const roleType = roleByType.get(type) || { shield: 0, firepower: 0, survivedFirepower: 0, exposed: 0 };
    roleType.shield += profile.role === "shield" || profile.role === "bruiser" ? soldiers : 0;
    roleType.firepower += profile.role !== "shield" ? soldiers : 0;
    roleType.survivedFirepower += survivedAttack;
    roleType.exposed += profile.role !== "shield" && profile.position === "front" ? soldiers : 0;
    roleByType.set(type, roleType);
  }

  const dinoWeight = getControl("dino-weight") / 100;
  const casualtyWeight = getControl("casualty-weight") / 100;
  const triggerAttackBonus = calcTriggerBonus(side, rows, bruteAttackBase, cavalryAttackBase);
  attackBase += triggerAttackBonus;
  roleAttackBase += triggerAttackBonus;
  const dino = dinosaurScore(side) * dinoWeight;
  const beastPressure = visibleBeastPressure(side);
  const killEfficiency = side.soldiers ? side.kills / side.soldiers : 0;
  const lossRate = side.soldiers ? side.deaths / side.soldiers : 0;
  const observed = Math.max(0.35, 1 + killEfficiency * 0.22 - lossRate * 0.28 * casualtyWeight);
  if (!rows.length && Number(side.soldiers)) {
    const soldiers = Number(side.soldiers) || 0;
    const survived = Number(side.survived) || 0;
    const aggregatePower = Math.max(1, soldiers);
    attackBase = aggregatePower * (1 + killEfficiency) * 120;
    defenseBase = aggregatePower * (1 + safeDivide(survived, soldiers)) * (1.35 - Math.min(0.85, lossRate * 0.55)) * 120;
    roleAttackBase = attackBase;
    roleShieldBase = defenseBase;
    firepowerSurvivalBase = survived * (1 + killEfficiency) * 120;
    shieldSoldiers = Math.max(0, survived);
    firepowerSoldiers = soldiers;
    rawPower = soldiers;
    deathPowerLoss = Math.abs(Number(side.displayPowerDelta ?? side.powerDelta) || 0);
    highTierFirepowerPower = soldiers * 0.42;
    eliteTierPower = soldiers * 0.12;
    t8PlusPower = highTierFirepowerPower + eliteTierPower;
    nonBruteHighTierFirepowerPower = highTierFirepowerPower * 0.55;
    nonBruteFireBuffPower = highTierFirepowerPower * 0.18;
    buffedBruteCorePower = soldiers * 0.18;
  }
  const predictedOrder = deathOrderPrediction(side, Number(side.deaths) || 0);
  const predictedDeathPowerLoss = rows.length ? predictedOrder.predictedDeathPowerLoss : deathPowerLoss;
  const t9BruteShare = safeDivide(t9BruteFirepowerSoldiers, Math.max(1, totalSoldiers));
  const t8BruteShare = safeDivide(t8BruteFirepowerSoldiers, Math.max(1, totalSoldiers));
  const nonBruteHighSupport = safeDivide(
    nonBruteHighTierFirepowerPower,
    Math.max(1, nonBruteHighTierFirepowerPower + t9BruteFirepowerPower + t8BruteFirepowerPower),
  );
  const bruteFireCrowdingRelief = clamp(nonBruteHighSupport * 1.45, 0, 1);
  const t9ToT10BruteRatio = safeDivide(t9BruteFirepowerSoldiers, Math.max(1, t10BruteShieldSoldiers));
  const t10BruteCoverRelief = clamp((1.05 - t9ToT10BruteRatio) / 0.55, 0, 0.42);
  const t9OverT10Pressure = clamp((t9ToT10BruteRatio - 1.15) / 0.85, 0, 1);
  const t9Overstack = clamp((t9BruteShare - 0.34) / 0.26, 0, 1);
  const t8Overstack = clamp((t8BruteShare - 0.22) / 0.24, 0, 1);
  const t9CrowdingMultiplier = 1 - bruteFireCrowdingRelief - t10BruteCoverRelief + t9OverT10Pressure * 0.35;
  const t8CrowdingMultiplier = 1 - bruteFireCrowdingRelief;
  const t9BruteCongestionPenalty = t9Overstack * clamp(t9CrowdingMultiplier, 0, 1.15) * 0.24;
  const t8BruteCongestionPenalty = t8Overstack * clamp(t8CrowdingMultiplier, 0, 1) * 0.18;
  const t9BruteCongestionFactor = 1 - t9BruteCongestionPenalty;
  const t8BruteCongestionFactor = 1 - t8BruteCongestionPenalty;
  if (t9BruteCongestionPenalty > 0 && t9BruteRoleAttackBase > 0) {
    const roleAttackLoss = t9BruteRoleAttackBase * t9BruteCongestionPenalty;
    roleAttackBase = Math.max(1, roleAttackBase - roleAttackLoss);
    t9BruteFirepowerPower *= t9BruteCongestionFactor;
  }
  if (t8BruteCongestionPenalty > 0 && t8BruteRoleAttackBase > 0) {
    const roleAttackLoss = t8BruteRoleAttackBase * t8BruteCongestionPenalty;
    roleAttackBase = Math.max(1, roleAttackBase - roleAttackLoss);
    t8BruteFirepowerPower *= t8BruteCongestionFactor;
  }

  const t8BruteCoverRatio = safeDivide(
    t7BruteShieldSoldiers + t10BruteShieldSoldiers * 2.2 + t9BruteFirepowerSoldiers * 0.42,
    Math.max(1, t8BruteFirepowerSoldiers),
  );
  const t8BruteProtectedFactor = t8BruteFirepowerSoldiers > 0
    ? 1 + clamp(t8BruteCoverRatio, 0, 3) * 0.035 * (1 - t8Overstack * 0.75)
    : 1;
  if (t8BruteProtectedFactor > 1 && t8BruteRoleAttackBase > 0) {
    const protectedGain = t8BruteRoleAttackBase * (t8BruteProtectedFactor - 1);
    roleAttackBase += protectedGain;
    t8BruteFirepowerPower *= t8BruteProtectedFactor;
  }
  const shieldCoverage = roleShieldBase / Math.max(1, roleAttackBase * 0.42);
  const exposurePenalty = clamp(1 - safeDivide(exposedFirepowerSoldiers, firepowerSoldiers) * 0.22, 0.72, 1);
  const protectedFirepower = Math.max(
    firepowerSurvivalBase,
    roleAttackBase * clamp(0.52 + shieldCoverage * 0.16, 0.58, 1.28) * exposurePenalty,
  );
  const roleCore = Math.sqrt(Math.max(1, protectedFirepower) * Math.max(1, roleShieldBase)) / 1000;
  const baseCore = Math.sqrt(Math.max(1, attackBase) * Math.max(1, defenseBase)) / 1000;
  const nonBruteTriggerScore = nonBruteTriggerRows * beastPressure * 0.12;
  const cavalryMortalDensity = safeDivide(cavalryMortalTriggerMass, Math.max(1, (Number(side.soldiers) || 1) * 0.015));
  const cavalryMortalTriggerScore = triggerConditions.has("dead-cavalry-row")
    ? Math.min(1.2, cavalryMortalDensity) * beastPressure * 0.025
    : 0;
  const bruteTriggerDensity = safeDivide(bruteTriggerMass, Math.max(1, Number(side.soldiers) || 1));
  const bruteTriggerScore = (triggerConditions.has("brute-attacks") || triggerConditions.has("brute-receives-damage"))
    ? Math.min(1.1, bruteTriggerDensity * 1.4) * beastPressure * 0.045
    : 0;
  const triggerSetupScore = nonBruteTriggerScore + cavalryMortalTriggerScore + bruteTriggerScore;
  const skillPressure = beastPressure + triggerSetupScore;
  const shieldPlanPower = t10BruteShieldPower + buffedBruteShieldPower + legacyShieldPower * 18 + nonBruteTriggerScore * 120 + bruteTriggerScore * 60;
  const breakthroughPower = highTierFirepowerPower + eliteTierPower * 0.75 + t9BruteFirepowerPower * 0.18 + skillPressure * 42;
  const activeFamilyCount = FAMILY_ORDER.filter((type) => (activeFamilyRows[type] || 0) > 0).length;
  const weightedFamilyBuff = safeDivide(familyBuffPower, rawPower);
  const mainTierSpendRate = safeDivide(directHighTierMainDeathPower, Math.max(1, rawPower));
  const bruteMainSpendRate = safeDivide(directBruteMainDeathPower, Math.max(1, rawPower));
  const score = (baseCore * 0.72 + roleCore * 0.48 + rawPower * 18 + dino * 21) * observed;

  return {
    attackBase,
    defenseBase,
    roleAttackBase,
    roleShieldBase,
    protectedFirepower,
    firepowerSurvivalBase,
    shieldCoverage,
    exposurePenalty,
    shieldSoldiers,
    firepowerSoldiers,
    exposedFirepowerSoldiers,
    highTierFirepowerPower,
    eliteTierPower,
    t8PlusPower,
    t7BruteShieldPower,
    t7BruteShieldSoldiers,
    t10BruteShieldPower,
    t10BruteShieldSoldiers,
    t9BruteFirepowerPower,
    t9BruteFirepowerSoldiers,
    t9BruteCongestionFactor,
    t9BruteCongestionPenalty,
    t9BruteShare,
    t9ToT10BruteRatio,
    t10BruteCoverRelief,
    t9OverT10Pressure,
    t8BruteFirepowerPower,
    buffedBruteSecondLinePower,
    bruteSecondLineSoldiers,
    directHighTierMainDeathPower,
    directBruteMainDeathPower,
    mainTierSpendRate,
    bruteMainSpendRate,
    nonBruteHighTierFirepowerPower,
    nonBruteFireBuffPower,
    legacyShieldPower,
    buffedBruteShieldPower,
    triggerBaitRows,
    nonBruteTriggerRows,
    cavalryMortalTriggerRows,
    bruteTriggerRows,
    nonBruteTriggerScore,
    cavalryMortalTriggerScore,
    bruteTriggerScore,
    triggerSetupScore,
    skillPressure,
    shieldPlanPower,
    buffedBruteCorePower,
    cavalryFirepowerPower,
    beastPressure,
    breakthroughPower,
    rawPower,
    familyBuffPower,
    weightedFamilyBuff,
    activeFamilyCount,
    dino,
    killEfficiency,
    lossRate,
    observed,
    score,
    rowSummary: summarizeRows(rows),
    roleByType,
    totalSoldiers,
    lowerTierByType,
    powerLoss: Math.abs(Number(side.displayPowerDelta ?? side.powerDelta) || 0),
    deathPowerLoss,
    deathPowerLossDiff: deathPowerLoss - Math.abs(Number(side.displayPowerDelta ?? side.powerDelta) || 0),
    predictedDeathPowerLoss,
    deathOrderRows: predictedOrder.rows,
    triggerAttackBonus,
  };
}

function duelProbability(a, b) {
  const variance = Math.max(0.05, getControl("variance") / 100);
  const ratio = Math.log(Math.max(1, a.score) / Math.max(1, b.score));
  return Math.min(0.995, Math.max(0.005, 1 / (1 + Math.exp(-ratio / variance))));
}

function closeHighTierVarianceAdjustment(aModel, bModel, probability) {
  const mirror = closeMirrorVarianceProfile(aModel, bModel, probability);
  if (mirror.applies) {
    if (mirror.nearlyIdenticalHighTier) {
      return 0.5 + (probability - 0.5) * 0.82;
    }
    if (mirror.modestHighTierEdge) {
      return Math.min(0.76, probability + 0.045);
    }
    if (mirror.modestHighTierDisadvantage) {
      return Math.max(0.24, probability - 0.045);
    }
  }
  return probability;
}

function midfightT8SlugfestProfile(bruteModel, counterModel) {
  const bruteCoreGap = (bruteModel.buffedBruteCorePower + 1) / Math.max(1, counterModel.buffedBruteCorePower + 1);
  const brutePlanGap = (bruteModel.shieldPlanPower + 1) / Math.max(1, counterModel.shieldPlanPower + 1);
  const bruteT8Plus = Math.max(1, bruteModel.t8PlusPower || bruteModel.highTierFirepowerPower || 0);
  const counterT8Plus = Math.max(0, counterModel.t8PlusPower || counterModel.highTierFirepowerPower || 0);
  const t8Parity = counterT8Plus / bruteT8Plus;
  const bruteT7ShieldShare = safeDivide(bruteModel.t7BruteShieldPower, bruteT8Plus);
  const bruteT10ShieldShare = safeDivide(bruteModel.t10BruteShieldPower, Math.max(1, bruteModel.roleShieldBase));
  const legacyShieldShare = safeDivide(bruteModel.legacyShieldPower, bruteT8Plus);
  const bruteShieldThin = bruteT7ShieldShare < 0.24 || bruteModel.shieldCoverage < 0.86;
  const explicitShieldThin = bruteT7ShieldShare < 0.20 && legacyShieldShare < 0.18 && bruteT10ShieldShare < 0.18;
  const secondLineBruteShare = safeDivide(bruteModel.buffedBruteSecondLinePower, Math.max(1, bruteModel.buffedBruteCorePower));
  const secondLineCarriesFront = explicitShieldThin && secondLineBruteShare >= 0.55;
  const counterNonBruteEdge = safeDivide(
    counterModel.nonBruteHighTierFirepowerPower,
    Math.max(1, bruteModel.nonBruteHighTierFirepowerPower),
  );
  const counterBuffEdge = safeDivide(
    counterModel.nonBruteFireBuffPower,
    Math.max(1, bruteModel.nonBruteFireBuffPower),
  );
  const nonBruteFireEdge = Math.max(counterNonBruteEdge, counterBuffEdge);
  const hasBrutePlanEdge = bruteCoreGap >= 1.14 || brutePlanGap >= 1.12;
  const applies = hasBrutePlanEdge && bruteShieldThin && t8Parity >= 0.84 && nonBruteFireEdge >= 1.08;
  const strongCounter = t8Parity >= 0.95 && nonBruteFireEdge >= 1.18;
  const cap = strongCounter ? 0.58 : secondLineCarriesFront ? 0.64 : 0.70;
  return {
    applies,
    hasBrutePlanEdge,
    bruteShieldThin,
    explicitShieldThin,
    secondLineCarriesFront,
    t8Parity,
    bruteT7ShieldShare,
    bruteT10ShieldShare,
    legacyShieldShare,
    secondLineBruteShare,
    nonBruteFireEdge,
    strongCounter,
    cap,
  };
}

function applyMidfightT8SlugfestCap(bruteProbability, profile) {
  if (!profile.applies) return bruteProbability;
  return Math.min(profile.cap, bruteProbability);
}
function decisiveProbability(aModel, bModel) {
  const scoreGap = aModel.score / Math.max(1, bModel.score);
  const protectedFireGap = aModel.protectedFirepower / Math.max(1, bModel.protectedFirepower);
  const shieldGap = aModel.roleShieldBase / Math.max(1, bModel.roleShieldBase);
  const eliteGap = (aModel.eliteTierPower + 1) / Math.max(1, bModel.eliteTierPower + 1);
  const breakthroughGap = (aModel.breakthroughPower + 1) / Math.max(1, bModel.breakthroughPower + 1);
  const beastGap = (aModel.beastPressure + 1) / Math.max(1, bModel.beastPressure + 1);
  const skillGap = (aModel.skillPressure + 1) / Math.max(1, bModel.skillPressure + 1);
  const shieldPlanGap = (aModel.shieldPlanPower + 1) / Math.max(1, bModel.shieldPlanPower + 1);
  const bruteCoreGap = (aModel.buffedBruteCorePower + 1) / Math.max(1, bModel.buffedBruteCorePower + 1);
  const t10BruteShieldGap = (aModel.t10BruteShieldPower + 1) / Math.max(1, bModel.t10BruteShieldPower + 1);
  const t9BruteFireGap = (aModel.t9BruteFirepowerPower + 1) / Math.max(1, bModel.t9BruteFirepowerPower + 1);
  const aCavalryReliance = safeDivide(aModel.cavalryFirepowerPower, aModel.highTierFirepowerPower + aModel.eliteTierPower + aModel.cavalryFirepowerPower);
  const bCavalryReliance = safeDivide(bModel.cavalryFirepowerPower, bModel.highTierFirepowerPower + bModel.eliteTierPower + bModel.cavalryFirepowerPower);
  const aLegacyShieldReliance = safeDivide(aModel.legacyShieldPower, aModel.legacyShieldPower + aModel.eliteTierPower + aModel.highTierFirepowerPower);
  const bLegacyShieldReliance = safeDivide(bModel.legacyShieldPower, bModel.legacyShieldPower + bModel.eliteTierPower + bModel.highTierFirepowerPower);
  const aLoss = aModel.powerLoss || 0;
  const bLoss = bModel.powerLoss || 0;
  const powerLossGapForA = bLoss && aLoss ? bLoss / Math.max(1, aLoss) : 1;
  const powerLossGapForB = bLoss && aLoss ? aLoss / Math.max(1, bLoss) : 1;
  const aMidfightRisk = midfightT8SlugfestProfile(aModel, bModel);
  const bMidfightRisk = midfightT8SlugfestProfile(bModel, aModel);

  if (shieldPlanGap >= 1.35 && skillGap >= 1.10 && aModel.eliteTierPower >= bModel.eliteTierPower * 0.55) {
    return applyMidfightT8SlugfestCap(0.985, aMidfightRisk);
  }
  if (shieldPlanGap <= 1 / 1.35 && skillGap <= 1 / 1.10 && bModel.eliteTierPower >= aModel.eliteTierPower * 0.55) {
    return 1 - applyMidfightT8SlugfestCap(0.985, bMidfightRisk);
  }
  if (t10BruteShieldGap >= 1.22 && t9BruteFireGap >= 1.12 && skillGap >= 0.92) {
    return applyMidfightT8SlugfestCap(0.965, aMidfightRisk);
  }
  if (t10BruteShieldGap <= 1 / 1.22 && t9BruteFireGap <= 1 / 1.12 && skillGap <= 1 / 0.92) {
    return 1 - applyMidfightT8SlugfestCap(0.965, bMidfightRisk);
  }
  if (bruteCoreGap >= 1.22 && shieldPlanGap >= 1.10 && skillGap >= 1.03 && bCavalryReliance >= 0.28) {
    return applyMidfightT8SlugfestCap(0.94, aMidfightRisk);
  }
  if (bruteCoreGap <= 1 / 1.22 && shieldPlanGap <= 1 / 1.10 && skillGap <= 1 / 1.03 && aCavalryReliance >= 0.28) {
    return 1 - applyMidfightT8SlugfestCap(0.94, bMidfightRisk);
  }
  if (shieldPlanGap >= 1.18 && skillGap >= 1.06 && protectedFireGap >= 0.88) {
    return applyMidfightT8SlugfestCap(0.82, aMidfightRisk);
  }
  if (shieldPlanGap <= 1 / 1.18 && skillGap <= 1 / 1.06 && protectedFireGap <= 1 / 0.88) {
    return 1 - applyMidfightT8SlugfestCap(0.82, bMidfightRisk);
  }
  if (breakthroughGap >= 1.42 && eliteGap >= 1.18 && beastGap >= 1.12 && bLegacyShieldReliance >= 0.34) return 0.995;
  if (breakthroughGap <= 1 / 1.42 && eliteGap <= 1 / 1.18 && beastGap <= 1 / 1.12 && aLegacyShieldReliance >= 0.34) return 0.005;
  if (breakthroughGap >= 1.25 && eliteGap >= 1.08 && beastGap >= 1.06 && protectedFireGap >= 1.12) return 0.985;
  if (breakthroughGap <= 1 / 1.25 && eliteGap <= 1 / 1.08 && beastGap <= 1 / 1.06 && protectedFireGap <= 1 / 1.12) return 0.015;
  if (scoreGap >= 2.6 && protectedFireGap >= 1.75 && shieldGap >= 1.18) return 0.995;
  if (scoreGap <= 1 / 2.6 && protectedFireGap <= 1 / 1.75 && shieldGap <= 1 / 1.18) return 0.005;
  if (powerLossGapForA >= 6 && protectedFireGap >= 1.25) return 0.995;
  if (powerLossGapForB >= 6 && protectedFireGap <= 1 / 1.25) return 0.005;
  if (scoreGap >= 1.85 && protectedFireGap >= 1.45 && shieldGap >= 1.05) return 0.985;
  if (scoreGap <= 1 / 1.85 && protectedFireGap <= 1 / 1.45 && shieldGap <= 1 / 1.05) return 0.015;
  return null;
}

function survivalWinner(match) {
  const aSurvived = Number(match.a.survived) || 0;
  const bSurvived = Number(match.b.survived) || 0;
  if (aSurvived === 0 && bSurvived > 0) return "b";
  if (bSurvived === 0 && aSurvived > 0) return "a";
  return null;
}

function adjustedProbability(match, aModel, bModel) {
  const survival = survivalWinner(match);
  if (survival === "a") return 0.995;
  if (survival === "b") return 0.005;
  const decisive = decisiveProbability(aModel, bModel);
  if (decisive !== null) return decisive;
  return closeHighTierVarianceAdjustment(aModel, bModel, duelProbability(aModel, bModel));
}

function predictedWinner(match, probability) {
  return survivalWinner(match) || (probability >= 0.5 ? "a" : "b");
}

function randomNormal() {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function runSeries(probabilities, iterations, matches = []) {
  const result = { aWins: 0, patterns: { "A 3-0": 0, "A 2-1": 0, "B 3-0": 0, "B 2-1": 0 }, singleWins: [0, 0, 0] };
  for (let i = 0; i < iterations; i += 1) {
    let aScore = 0;
    let bScore = 0;
    probabilities.forEach((probability, index) => {
      const noise = matches[index] ? calibratedNoiseForMatch(matches[index]) : repeatCalibration.defaultNoise;
      const noisy = Math.min(0.999, Math.max(0.001, probability + randomNormal() * noise));
      if (Math.random() < noisy) {
        aScore += 1;
        result.singleWins[index] += 1;
      } else {
        bScore += 1;
      }
    });
    if (aScore > bScore) {
      result.aWins += 1;
      result.patterns[aScore === 3 ? "A 3-0" : "A 2-1"] += 1;
    } else {
      result.patterns[bScore === 3 ? "B 3-0" : "B 2-1"] += 1;
    }
  }
  return result;
}

function setText(selector, value) {
  const el = typeof selector === "string" ? $(selector) : selector;
  if (el) el.textContent = value;
}

function normalizeManualUnitType(value) {
  const raw = String(value || "").trim().toLowerCase();
  const compact = raw.replace(/\s+/g, "");
  if (["蛮兵", "ばん兵", "brute", "infantry"].includes(compact)) return "infantry";
  if (["騎兵", "cavalry"].includes(compact)) return "cavalry";
  if (["射兵", "弓兵", "ranged", "archer"].includes(compact)) return "ranged";
  if (["巨獣", "巨兽", "beast"].includes(compact)) return "beast";
  return null;
}

function parseManualUnits(text, sideLabel) {
  const rows = [];
  const lines = String(text || "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  lines.forEach((line, index) => {
    const match = line.match(/^T?\s*(\d+)[,\s、]+([^,\s、]+)[,\s、]+([\d,]+)$/i);
    if (!match) throw new Error(`${sideLabel} 兵士内訳 ${index + 1}行目を読めません: ${line}`);
    const tier = Number(match[1]);
    const type = normalizeManualUnitType(match[2]);
    const soldiers = Number(match[3].replace(/,/g, ""));
    if (!type) throw new Error(`${sideLabel} 兵種が不明です: ${match[2]}`);
    if (!Number.isFinite(tier) || tier < 1 || tier > 10) throw new Error(`${sideLabel} Tierは1-10で入力してください: ${line}`);
    if (!Number.isFinite(soldiers) || soldiers <= 0) throw new Error(`${sideLabel} 兵士数が不明です: ${line}`);
    rows.push({ tier, type, soldiers, kills: 0, deaths: 0, wounded: 0, survived: 0 });
  });
  if (!rows.length) throw new Error(`${sideLabel} 兵士内訳を1行以上入力してください`);
  return rows;
}

function parseManualDinos(text, sideLabel) {
  return String(text || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, index) => {
      const parts = line.split(/[,\t、]+/).map((part) => part.trim()).filter(Boolean);
      if (parts.length < 3) {
        const fallback = line.match(/^(.+?)\s+(?:Lv)?(\d+)\s+(?:星|★)?(\d)(?:\s+(.+))?$/i);
        if (!fallback) throw new Error(`${sideLabel} 猛獣 ${index + 1}行目を読めません: ${line}`);
        parts.splice(0, parts.length, fallback[1], fallback[2], fallback[3], fallback[4] || "");
      }
      const name = parts[0];
      const level = Number(String(parts[1]).replace(/lv/i, ""));
      const stars = Number(String(parts[2]).replace(/[★星]/g, ""));
      if (!name || !Number.isFinite(level) || !Number.isFinite(stars)) {
        throw new Error(`${sideLabel} 猛獣 ${index + 1}行目は「猛獣名,Lv,星,スキルLv」で入力してください`);
      }
      const skillText = parts.slice(3).join("/");
      const skillLevels = skillText
        ? skillText.split(/[\/\s]+/).map((value) => Number(value)).filter((value) => Number.isFinite(value) && value > 0)
        : undefined;
      return { name, level, stars, skillLevels };
    });
}

function buildManualSide(prefix, sideLabel) {
  const unitBreakdown = parseManualUnits($(`#manual-${prefix}-units`).value, sideLabel);
  const soldiers = unitBreakdown.reduce((sum, row) => sum + row.soldiers, 0);
  return {
    name: $(`#manual-${prefix}-name`).value.trim() || sideLabel,
    soldiers,
    kills: 0,
    deaths: 0,
    wounded: 0,
    survived: 0,
    dinosaurs: parseManualDinos($(`#manual-${prefix}-dinos`).value, sideLabel),
    unitBreakdown,
  };
}

function buildManualMatch() {
  return {
    slot: "予想",
    a: buildManualSide("a", "A側"),
    b: buildManualSide("b", "B側"),
  };
}

function renderManualPrediction() {
  const resultEl = $("#manual-result");
  if (!resultEl || !manualMatch || !unitReference) return;
  resultEl.innerHTML = "";
  const aModel = sideModel(manualMatch.a);
  const bModel = sideModel(manualMatch.b);
  const probability = adjustedProbability(manualMatch, aModel, bModel);
  const predicted = predictedWinner(manualMatch, probability);
  const node = matchTemplate.content.cloneNode(true);
  setText(node.querySelector(".match-label"), "PRE-BATTLE");
  setText(node.querySelector(".match-title"), `${displayName(manualMatch, "a")} vs ${displayName(manualMatch, "b")}`);
  setText(node.querySelector(".match-winrate"), `A ${formatPercent(probability)}`);
  const aPreBattle = preBattleEstimate(manualMatch.a, aModel, bModel, probability);
  const bPreBattle = preBattleEstimate(manualMatch.b, bModel, aModel, 1 - probability);
  attachPowerLossRatios(aPreBattle, bPreBattle);
  renderFighter(node.querySelector(".fighter-a"), manualMatch, "a", aModel, aPreBattle);
  renderFighter(node.querySelector(".fighter-b"), manualMatch, "b", bModel, bPreBattle);
  setText(node.querySelector(".actual-winner"), "未入力");
  const check = node.querySelector(".prediction-check");
  check.classList.add("prediction-hit");
  setText(check, `${predicted.toUpperCase()}側予想`);
  setText(node.querySelector(".reason"), predictionReason(aModel, bModel));
  resultEl.append(node);
}

function runManualPrediction() {
  try {
    setText("#manual-error", "");
    manualMatch = buildManualMatch();
    renderManualPrediction();
  } catch (error) {
    manualMatch = null;
    $("#manual-result").innerHTML = "";
    setText("#manual-error", error.message);
  }
}

function fillManualSample() {
  $("#manual-a-name").value = "Skip60";
  $("#manual-a-dinos").value = "怪力コング,65,5,5/5/5\n暗黒レックス,60,3,4/4/4\n暴王レックス,55,3,4/4/4";
  $("#manual-a-units").value = "T7,蛮兵,67837\nT8,蛮兵,36080\nT9,蛮兵,42000\nT8,巨獣,11875\nT4,射兵,900";
  $("#manual-b-name").value = "AssassinJohn";
  $("#manual-b-dinos").value = "鉱石レックス,54,3,6/2/2\n覇王タイガー,50,3,4/4/4\nヴェロキラプトル,30,3,2/2/4";
  $("#manual-b-units").value = "T9,騎兵,52000\nT8,騎兵,46000\nT8,射兵,34000\nT7,蛮兵,16000\nT5,騎兵,1200";
  runManualPrediction();
}

function clearManualInput() {
  ["a-name", "a-dinos", "a-units", "b-name", "b-dinos", "b-units"].forEach((id) => {
    $(`#manual-${id}`).value = "";
  });
  manualMatch = null;
  setText("#manual-error", "");
  $("#manual-result").innerHTML = "";
}

function setCaptureVisible(kind) {
  ["video", "image", "canvas"].forEach((name) => {
    $(`#capture-${name}`).classList.toggle("is-visible", name === kind);
  });
}

function setCaptureNote(message) {
  setText("#capture-note", message);
}

function loadCaptureFile(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const url = URL.createObjectURL(file);
  const video = $("#capture-video");
  const image = $("#capture-image");
  $("#capture-text").value = "";
  if (file.type.startsWith("video/")) {
    image.removeAttribute("src");
    video.src = url;
    setCaptureVisible("video");
    setCaptureNote("動画を読み込みました。予想段階の画面で一時停止して「現在フレーム」を押してください。");
    return;
  }
  if (file.type.startsWith("image/")) {
    video.removeAttribute("src");
    image.src = url;
    setCaptureVisible("image");
    setCaptureNote("スクショを読み込みました。OCR候補を押すか、見ながら候補欄を手直ししてください。");
  }
}

function captureCurrentFrame() {
  const video = $("#capture-video");
  const image = $("#capture-image");
  const canvas = $("#capture-canvas");
  const ctx = canvas.getContext("2d");
  if (video.classList.contains("is-visible") && video.videoWidth && video.videoHeight) {
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    setCaptureVisible("canvas");
    setCaptureNote("現在フレームを切り出しました。OCR候補を押すか、画像を見て候補欄を手直ししてください。");
    return;
  }
  if (image.classList.contains("is-visible") && image.naturalWidth && image.naturalHeight) {
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    setCaptureVisible("canvas");
    setCaptureNote("スクショをキャンバスへ取り込みました。OCR候補を押すか、候補欄を手直ししてください。");
    return;
  }
  setCaptureNote("先に動画/スクショを読み込んでください。");
}

function captureSourceElement() {
  const canvas = $("#capture-canvas");
  const image = $("#capture-image");
  if (canvas.classList.contains("is-visible") && canvas.width && canvas.height) return canvas;
  if (image.classList.contains("is-visible") && image.naturalWidth && image.naturalHeight) return image;
  return null;
}

function preprocessedOcrCanvas(source) {
  const scale = Number($("#capture-scale")?.value) || 3;
  const width = source.videoWidth || source.naturalWidth || source.width;
  const height = source.videoHeight || source.naturalHeight || source.height;
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);

  const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = image.data;
  for (let i = 0; i < data.length; i += 4) {
    const gray = data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114;
    const boosted = clamp((gray - 92) * 2.2 + 128, 0, 255);
    const bw = boosted > 142 ? 255 : 0;
    data[i] = bw;
    data[i + 1] = bw;
    data[i + 2] = bw;
  }
  ctx.putImageData(image, 0, 0);
  return canvas;
}

function normalizeOcrText(text) {
  return String(text || "")
    .replace(/[，]/g, ",")
    .replace(/[＊✩☆]/g, "★")
    .replace(/\u3000/g, " ")
    .trim();
}

function parseUnitCandidatesFromText(text) {
  const candidates = [];
  const lines = normalizeOcrText(text).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  for (const line of lines) {
    const compact = line
      .replace(/[|]/g, " ")
      .replace(/[，,、]/g, " ")
      .replace(/０/g, "0").replace(/１/g, "1").replace(/２/g, "2").replace(/３/g, "3").replace(/４/g, "4")
      .replace(/５/g, "5").replace(/６/g, "6").replace(/７/g, "7").replace(/８/g, "8").replace(/９/g, "9");
    const tier = compact.match(/T?\s*(10|[1-9])\b/i)?.[1];
    let type = ["蛮兵", "騎兵", "射兵", "巨獣", "infantry", "cavalry", "ranged", "beast"].find((token) => compact.includes(token));
    if (!type) {
      if (/騎|馬|cav/i.test(compact)) type = "騎兵";
      else if (/射|弓|range|arch/i.test(compact)) type = "射兵";
      else if (/巨|獣|獸|beast/i.test(compact)) type = "巨獣";
      else if (/蛮|蠻|歩|inf|brute/i.test(compact)) type = "蛮兵";
    }
    const numbers = compact.match(/\d[\d,]*/g) || [];
    const soldiers = numbers
      .map((n) => Number(n.replace(/,/g, "")))
      .filter((n) => n > 10 && n !== Number(tier))
      .sort((a, b) => b - a)[0];
    if (tier && type && soldiers) candidates.push(`T${tier},${type},${soldiers}`);
  }
  return candidates;
}

function parseDinoCandidatesFromText(text) {
  const candidates = [];
  const knownNames = (beastBuffRules?.rules || []).flatMap((rule) => rule.aliases || []);
  const lines = normalizeOcrText(text).split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  for (const line of lines) {
    const name = knownNames.find((alias) => line.includes(alias));
    const level = line.match(/(?:Lv|LV|レベル|猛獣Lv)[:\s・]*(\d+)/)?.[1] || line.match(/\b([1-9]\d?)\b/)?.[1];
    const stars = (line.match(/★/g) || []).length || line.match(/星[:\s・]*(\d)/)?.[1];
    if (name && level && stars) candidates.push(`${name},${level},${stars}`);
  }
  return candidates;
}

async function runCaptureOcr() {
  const source = captureSourceElement();
  if (!source) {
    setCaptureNote("OCRする前に動画フレームかスクショを表示してください。");
    return;
  }
  const ocrMode = $("#capture-ocr-mode").value;
  const ocrCanvas = ocrMode === "raw" ? source : preprocessedOcrCanvas(source);
  try {
    setCaptureNote("OCR中です。画像サイズによっては少し時間がかかります。");
    let rawText = "";
    if ("TextDetector" in window) {
      const detector = new window.TextDetector();
      const detections = await detector.detect(ocrCanvas);
      rawText = detections.map((item) => item.rawValue || "").filter(Boolean).join("\n");
    } else if (window.Tesseract) {
      const language = ocrMode === "number" ? "eng" : "jpn+eng";
      const params = {
        tessedit_pageseg_mode: ocrMode === "number" ? "6" : "11",
        preserve_interword_spaces: "1",
      };
      if (ocrMode === "number") {
        params.tessedit_char_whitelist = "0123456789,.Tt-+/% ";
      }
      const result = await window.Tesseract.recognize(ocrCanvas, language, {
        workerPath: "./node_modules/tesseract.js/dist/worker.min.js",
        corePath: "./node_modules/tesseract.js-core/tesseract-core-simd-lstm.wasm.js",
        langPath: "./ocr-data",
        tessedit_pageseg_mode: params.tessedit_pageseg_mode,
        preserve_interword_spaces: params.preserve_interword_spaces,
        tessedit_char_whitelist: params.tessedit_char_whitelist,
        logger: (message) => {
          if (message.status) {
            const progress = message.progress ? ` ${Math.round(message.progress * 100)}%` : "";
            setCaptureNote(`OCR中: ${message.status}${progress}`);
          }
        },
      });
      rawText = result?.data?.text || "";
    } else {
      setCaptureNote("OCRライブラリを読み込めませんでした。ページを再読み込みしてください。");
      return;
    }
    const normalized = normalizeOcrText(rawText);
    const unitCandidates = parseUnitCandidatesFromText(normalized);
    const dinoCandidates = parseDinoCandidatesFromText(normalized);
    const target = $("#capture-target").value;
    $("#capture-text").value = (target === "dinos" ? dinoCandidates : unitCandidates).join("\n") || normalized;
    setCaptureNote("OCR候補を取得しました。数字や兵種がずれていないか確認してからフォームへ追加してください。");
  } catch (error) {
    setCaptureNote(`OCRに失敗しました: ${error.message}`);
  }
}

function applyCaptureText() {
  const side = $("#capture-side").value;
  const target = $("#capture-target").value;
  const text = normalizeOcrText($("#capture-text").value);
  if (!text) {
    setCaptureNote("追加する候補がありません。");
    return;
  }
  const targetEl = $(`#manual-${side}-${target}`);
  const current = targetEl.value.trim();
  targetEl.value = current ? `${current}\n${text}` : text;
  setCaptureNote(`${side.toUpperCase()}側の${target === "units" ? "兵士内訳" : "猛獣"}へ追加しました。必要ならそのまま計算できます。`);
}

function appendManualLine(side, target, line) {
  const targetEl = $(`#manual-${side}-${target}`);
  const current = targetEl.value.trim();
  targetEl.value = current ? `${current}\n${line}` : line;
}

function addQuickUnit() {
  const side = $("#quick-side").value;
  const tier = $("#quick-tier").value;
  const type = $("#quick-type").value;
  const soldiers = Number($("#quick-soldiers").value);
  if (!Number.isFinite(soldiers) || soldiers <= 0) {
    setText("#quick-note", "兵士数を入力してください。");
    return;
  }
  appendManualLine(side, "units", `T${tier},${type},${Math.round(soldiers)}`);
  $("#quick-soldiers").value = "";
  $("#quick-soldiers").focus();
  setText("#quick-note", `${side.toUpperCase()}側へ T${tier},${type},${formatNumber(soldiers)} を追加しました。`);
}

function addQuickDino() {
  const side = $("#quick-side").value;
  const name = $("#quick-dino-name").value.trim();
  const level = Number($("#quick-dino-level").value);
  const stars = Number($("#quick-dino-stars").value);
  const skills = $("#quick-dino-skills").value.trim();
  if (!name || !Number.isFinite(level) || !Number.isFinite(stars)) {
    setText("#quick-note", "猛獣名、Lv、星を入力してください。");
    return;
  }
  appendManualLine(side, "dinos", `${name},${Math.round(level)},${Math.round(stars)}${skills ? `,${skills}` : ""}`);
  $("#quick-dino-name").value = "";
  $("#quick-dino-level").value = "";
  $("#quick-dino-skills").value = "";
  $("#quick-dino-name").focus();
  setText("#quick-note", `${side.toUpperCase()}側へ ${name} Lv${level} ★${stars} を追加しました。`);
}

function renderFighter(container, match, sideKey, model, preBattle = null) {
  const side = match[sideKey];
  const node = fighterTemplate.content.cloneNode(true);
  setText(node.querySelector(".side-label"), sideKey === "a" ? "A側" : "B側");
  setText(node.querySelector(".fighter-name"), displayName(match, sideKey));
  setText(node.querySelector(".score"), formatNumber(model.score));
  setText(node.querySelector(".soldiers"), formatNumber(side.soldiers));
  setText(node.querySelector(".kills"), formatNumber(side.kills));
  setText(node.querySelector(".deaths"), formatNumber(side.deaths));
  setText(node.querySelector(".survived"), formatNumber(side.survived));
  setText(node.querySelector(".attack-score"), formatNumber(model.attackBase / 1000));
  setText(node.querySelector(".defense-score"), formatNumber(model.defenseBase / 1000));
  setText(node.querySelector(".dino-score"), formatNumber(model.dino));
  setText(node.querySelector(".loss-rate"), formatPercent(model.lossRate));

  const bars = node.querySelector(".unit-bars");
  const maxSoldiers = Math.max(...Array.from(model.rowSummary.byType.values()).map((value) => value.soldiers), 1);
  for (const type of FAMILY_ORDER) {
    const data = model.rowSummary.byType.get(type);
    if (!data) continue;
    const item = document.createElement("div");
    item.className = "unit-bar";
    item.innerHTML = `
      <span>${FAMILY_LABELS[type]}</span>
      <div class="bar-track"><i class="bar-${type}" style="width:${Math.max(3, (data.soldiers / maxSoldiers) * 100)}%"></i></div>
      <strong>${formatNumber(data.soldiers)}</strong>
    `;
    bars.append(item);
  }

  const roleSummary = document.createElement("div");
  roleSummary.className = "role-summary";
  const deathOrderHtml = model.deathOrderRows.length
    ? model.deathOrderRows
        .filter((r) => r.predictedDeaths > 0)
        .sort((a, b) => b.powerLoss - a.powerLoss)
        .slice(0, 4)
        .map((r) => `<div class="death-order-row"><span>${deathPhaseLabel(r.deathOrderPhase)} ${FAMILY_LABELS[normalizeType(r.type)] || r.type} T${r.tier}</span><strong>-${formatNumber(r.predictedDeaths)}</strong></div>`)
        .join("")
    : "";
  roleSummary.innerHTML = `
    <div><span>shield</span><strong>${formatNumber(model.shieldSoldiers)}</strong></div>
    <div><span>firepower</span><strong>${formatNumber(model.firepowerSoldiers)}</strong></div>
    <div><span>kept fire</span><strong>${formatNumber(model.protectedFirepower / 1000)}</strong></div>
    <div><span>cover</span><strong>${model.shieldCoverage.toFixed(2)}</strong></div>
    <div><span>T9+ pressure</span><strong>${formatNumber(model.eliteTierPower)}</strong></div>
    <div><span>T10 brute shield</span><strong>${formatNumber(model.t10BruteShieldSoldiers)}</strong></div>
    <div><span>T9 brute fire</span><strong>${formatNumber(model.t9BruteFirepowerSoldiers)}</strong></div>
    <div><span>main spend</span><strong>${formatPercent(model.mainTierSpendRate)}</strong></div>
    <div><span>breakthrough</span><strong>${formatNumber(model.breakthroughPower)}</strong></div>
    <div><span>shield plan</span><strong>${formatNumber(model.shieldPlanPower)}</strong></div>
    <div><span>non-brute trg</span><strong>${formatNumber(model.nonBruteTriggerRows)}</strong></div>
    <div><span>cav mortal trg</span><strong>${formatNumber(model.cavalryMortalTriggerRows)}</strong></div>
    <div><span>brute trg</span><strong>${formatNumber(model.bruteTriggerRows)}</strong></div>
    <div><span>death power</span><strong>${formatNumber(model.deathPowerLoss)}</strong></div>
    <div><span>predicted</span><strong>${formatNumber(model.predictedDeathPowerLoss)}</strong></div>
    <div><span>power diff</span><strong>${formatNumber(model.deathPowerLossDiff)}</strong></div>
    ${deathOrderHtml}
  `;
  bars.after(roleSummary);

  if (preBattle) {
    const toMan = (n) => (n / 10000).toFixed(1);
    const preBattleOrderHtml = (preBattle.deathOrderRows || [])
      .filter((r) => r.predictedDeaths > 0)
      .sort((a, b) => b.powerLoss - a.powerLoss)
      .slice(0, 3)
      .map((r) => `<div><span>${deathPhaseLabel(r.deathOrderPhase)} ${FAMILY_LABELS[normalizeType(r.type)] || r.type} T${r.tier}</span><strong>-${formatNumber(r.predictedDeaths)}</strong></div>`)
      .join("");
    const estEl = document.createElement("div");
    estEl.className = "role-summary pre-battle-estimate";
    estEl.style.cssText = "border-top:2px solid #e67e22;margin-top:6px;padding-top:4px;";
    estEl.innerHTML = `
      <div><span>予測損害率</span><strong>${formatPercent(preBattle.deathRate)}</strong></div>
      <div><span>予測死亡数</span><strong>${formatNumber(preBattle.estimatedDeaths)}</strong></div>
      <div><span>予測Δ(低)</span><strong>-${toMan(preBattle.low)}万</strong></div>
      <div><span>予測Δ(高)</span><strong>-${toMan(preBattle.high)}万</strong></div>
      <div><span>最大Δ</span><strong>-${toMan(preBattle.maxPowerLoss)}万</strong></div>
      <div><span>Δ比率</span><strong>${preBattle.powerLossRatio ? `${preBattle.powerLossRatio.toFixed(2)}倍` : "-"}</strong></div>
      <div><span>損失幅</span><strong>${preBattle.rangeVolatility === "close-mirror" ? "近接ミラー" : "通常"}</strong></div>
      ${preBattleOrderHtml}
    `;
    roleSummary.after(estEl);
  }

  container.append(node);
}

function predictionReason(aModel, bModel) {
  const attackGap = aModel.attackBase / Math.max(1, bModel.attackBase);
  const defenseGap = aModel.defenseBase / Math.max(1, bModel.defenseBase);
  const shieldGap = aModel.roleShieldBase / Math.max(1, bModel.roleShieldBase);
  const fireGap = aModel.protectedFirepower / Math.max(1, bModel.protectedFirepower);
  const breakthroughGap = aModel.breakthroughPower / Math.max(1, bModel.breakthroughPower);
  const t10BruteShieldGap = (aModel.t10BruteShieldPower + 1) / Math.max(1, bModel.t10BruteShieldPower + 1);
  const t9BruteFireGap = (aModel.t9BruteFirepowerPower + 1) / Math.max(1, bModel.t9BruteFirepowerPower + 1);
  const dinoGap = aModel.dino - bModel.dino;
  const parts = [];
  parts.push(attackGap >= 1 ? `A攻撃 ${attackGap.toFixed(2)}倍` : `B攻撃 ${(1 / attackGap).toFixed(2)}倍`);
  parts.push(defenseGap >= 1 ? `A耐久 ${defenseGap.toFixed(2)}倍` : `B耐久 ${(1 / defenseGap).toFixed(2)}倍`);
  parts.push(shieldGap >= 1 ? `A盾 ${shieldGap.toFixed(2)}倍` : `B盾 ${(1 / shieldGap).toFixed(2)}倍`);
  parts.push(fireGap >= 1 ? `A残存火力 ${fireGap.toFixed(2)}倍` : `B残存火力 ${(1 / fireGap).toFixed(2)}倍`);
  parts.push(breakthroughGap >= 1 ? `A突破 ${breakthroughGap.toFixed(2)}倍` : `B突破 ${(1 / breakthroughGap).toFixed(2)}倍`);
  if (t10BruteShieldGap >= 1.18) parts.push(`A T10蛮兵盾 ${t10BruteShieldGap.toFixed(2)}倍`);
  if (t10BruteShieldGap <= 1 / 1.18) parts.push(`B T10蛮兵盾 ${(1 / t10BruteShieldGap).toFixed(2)}倍`);
  if (t9BruteFireGap >= 1.14) parts.push(`A T9蛮兵火力 ${t9BruteFireGap.toFixed(2)}倍`);
  if (t9BruteFireGap <= 1 / 1.14) parts.push(`B T9蛮兵火力 ${(1 / t9BruteFireGap).toFixed(2)}倍`);
  if (Math.abs(dinoGap) > 500) parts.push(dinoGap > 0 ? "A恐竜優勢" : "B恐竜優勢");
  const aMidfightRisk = midfightT8SlugfestProfile(aModel, bModel);
  const bMidfightRisk = midfightT8SlugfestProfile(bModel, aModel);
  if (aMidfightRisk.applies) parts.push("A蛮兵優位はT7薄/T8削り合いで抑制");
  if (bMidfightRisk.applies) parts.push("B蛮兵優位はT7薄/T8削り合いで抑制");
  if (aMidfightRisk.secondLineCarriesFront) parts.push("A主力蛮兵が第二受けで消耗しやすい");
  if (bMidfightRisk.secondLineCarriesFront) parts.push("B主力蛮兵が第二受けで消耗しやすい");
  if (aModel.mainTierSpendRate >= 0.22) parts.push("A継続戦闘リスク高");
  if (bModel.mainTierSpendRate >= 0.22) parts.push("B継続戦闘リスク高");
  return parts.join(" / ");
}

function predictionReasonForMatch(match, aModel, bModel) {
  const survival = survivalWinner(match);
  if (survival === "a") return "B側の生存が0のため、A側を優先判定";
  if (survival === "b") return "A側の生存が0のため、B側を優先判定";
  const calibration = repeatCalibration.bySlot.get(repeatSlotKey(match));
  const repeatNote = calibration ? ` / repeat noise ${formatPercent(calibration.probabilityNoise)}` : "";
  return `${predictionReason(aModel, bModel)}${repeatNote}`;
}

function confidenceLabel(edge) {
  if (edge >= 0.98) return "99%以上級";
  if (edge >= 0.9) return "かなり明確";
  if (edge >= 0.7) return "明確有利";
  if (edge >= 0.2) return "有利";
  return "接戦";
}

function render() {
  if (!battleData || !unitReference) return;
  matchesEl.innerHTML = "";
  const iterations = getControl("iterations");
  const probabilities = [];
  const perMatchModels = [];

  battleData.matches.forEach((match) => {
    const aModel = sideModel(match.a);
    const bModel = sideModel(match.b);
    const probability = adjustedProbability(match, aModel, bModel);
    probabilities.push(probability);
    perMatchModels.push({ aModel, bModel, probability });
  });

  const series = runSeries(probabilities, iterations, battleData.matches);
  const aSeries = series.aWins / iterations;
  const bSeries = 1 - aSeries;
  const patterns = Object.entries(series.patterns).sort((a, b) => b[1] - a[1]);
  const hits = battleData.matches.filter((match, index) => {
    const predicted = predictedWinner(match, probabilities[index]);
    return predicted === match.actualWinner;
  }).length;

  setText("#iterations-value", iterations.toLocaleString("ja-JP"));
  setText("#variance-value", getControl("variance").toString());
  setText("#casualty-value", `${getControl("casualty-weight")}%`);
  setText("#dino-value", `${getControl("dino-weight")}%`);
  setText("#team-a-series", formatPercent(aSeries));
  setText("#team-b-series", formatPercent(bSeries));
  setText("#team-a-pattern", `単戦平均: ${formatPercent(probabilities.reduce((a, b) => a + b, 0) / probabilities.length)}`);
  setText("#team-b-pattern", `単戦平均: ${formatPercent(1 - probabilities.reduce((a, b) => a + b, 0) / probabilities.length)}`);
  $("#team-a-meter").style.width = `${aSeries * 100}%`;
  $("#team-b-meter").style.width = `${bSeries * 100}%`;
  setText("#recommended-side", aSeries >= bSeries ? "A側" : "B側");
  setText("#edge-rate", formatPercent(Math.abs(aSeries - bSeries)));
  setText("#model-accuracy", `${hits}/${battleData.matches.length}`);
  setText("#series-pattern", `${patterns[0][0]} ${formatPercent(patterns[0][1] / iterations)}`);
  setText("#confidence", confidenceLabel(Math.abs(aSeries - bSeries)));
  setText("#data-status", `${battleData.matches.length}戦`);
  setText("#data-note", "battle-01.json と unit-reference.json");

  battleData.matches.forEach((match, index) => {
    const node = matchTemplate.content.cloneNode(true);
    const { aModel, bModel, probability } = perMatchModels[index];
    const predicted = predictedWinner(match, probability);
    setText(node.querySelector(".match-label"), `MATCH ${match.slot}`);
    setText(node.querySelector(".match-title"), `${displayName(match, "a")} vs ${displayName(match, "b")}`);
    setText(node.querySelector(".match-winrate"), `A ${formatPercent(probability)}`);
    const aPreBattle = preBattleEstimate(match.a, aModel, bModel, probability);
    const bPreBattle = preBattleEstimate(match.b, bModel, aModel, 1 - probability);
    attachPowerLossRatios(aPreBattle, bPreBattle);
    renderFighter(node.querySelector(".fighter-a"), match, "a", aModel, aPreBattle);
    renderFighter(node.querySelector(".fighter-b"), match, "b", bModel, bPreBattle);
    setText(node.querySelector(".actual-winner"), match.actualWinner === "a" ? "A側" : "B側");
    const check = node.querySelector(".prediction-check");
    const isHit = predicted === match.actualWinner;
    check.classList.add(isHit ? "prediction-hit" : "prediction-miss");
    setText(check, isHit ? `一致 (${predicted.toUpperCase()}側)` : `不一致: 予測は${predicted.toUpperCase()}側`);
    setText(node.querySelector(".reason"), predictionReasonForMatch(match, aModel, bModel));
    matchesEl.append(node);
  });
}

function renderResolved() {
  if (!battleData || !unitReference) return;
  matchesEl.innerHTML = "";
  const iterations = getControl("iterations");
  const matches = resolveMatches(battleData.matches);
  const primaryMatches = matches.filter((match) => !match.sameSetupAsSlot);
  const probabilities = [];
  const primaryProbabilities = [];
  const perMatchModels = [];

  matches.forEach((match) => {
    const aModel = sideModel(match.a);
    const bModel = sideModel(match.b);
    const probability = adjustedProbability(match, aModel, bModel);
    probabilities.push(probability);
    if (!match.sameSetupAsSlot) primaryProbabilities.push(probability);
    perMatchModels.push({ aModel, bModel, probability });
  });

  const seriesProbabilities = primaryProbabilities.length ? primaryProbabilities : probabilities;
  const primaryAverage = seriesProbabilities.reduce((a, b) => a + b, 0) / seriesProbabilities.length;
  const series = runSeries(seriesProbabilities, iterations, primaryMatches);
  const aSeries = series.aWins / iterations;
  const bSeries = 1 - aSeries;
  const patterns = Object.entries(series.patterns).sort((a, b) => b[1] - a[1]);
  const hits = matches.filter((match, index) => {
    const predicted = predictedWinner(match, probabilities[index]);
    return predicted === match.actualWinner;
  }).length;

  setText("#iterations-value", iterations.toLocaleString("ja-JP"));
  setText("#variance-value", getControl("variance").toString());
  setText("#casualty-value", `${getControl("casualty-weight")}%`);
  setText("#dino-value", `${getControl("dino-weight")}%`);
  setText("#team-a-series", formatPercent(aSeries));
  setText("#team-b-series", formatPercent(bSeries));
  setText("#team-a-pattern", `average ${formatPercent(primaryAverage)}`);
  setText("#team-b-pattern", `average ${formatPercent(1 - primaryAverage)}`);
  $("#team-a-meter").style.width = `${aSeries * 100}%`;
  $("#team-b-meter").style.width = `${bSeries * 100}%`;
  setText("#recommended-side", aSeries >= bSeries ? "A" : "B");
  setText("#edge-rate", formatPercent(Math.abs(aSeries - bSeries)));
  setText("#model-accuracy", `${hits}/${matches.length}`);
  setText("#series-pattern", `${patterns[0][0]} ${formatPercent(patterns[0][1] / iterations)}`);
  setText("#confidence", confidenceLabel(Math.abs(aSeries - bSeries)));
  setText("#data-status", `${matches.length} samples / ${primaryMatches.length} primary`);
  setText("#data-note", `battle-01.json + unit-reference.json + ${repeatCalibration.bySlot.size} repeat slots`);

  matches.forEach((match, index) => {
    const node = matchTemplate.content.cloneNode(true);
    const { aModel, bModel, probability } = perMatchModels[index];
    const predicted = predictedWinner(match, probability);
    const repeatLabel = match.sameSetupAsSlot ? ` / repeat of ${match.sameSetupAsSlot}` : "";
    setText(node.querySelector(".match-label"), `MATCH ${match.slot}${repeatLabel}`);
    setText(node.querySelector(".match-title"), `${displayName(match, "a")} vs ${displayName(match, "b")}`);
    setText(node.querySelector(".match-winrate"), `A ${formatPercent(probability)}`);
    const aPreBattle = preBattleEstimate(match.a, aModel, bModel, probability);
    const bPreBattle = preBattleEstimate(match.b, bModel, aModel, 1 - probability);
    attachPowerLossRatios(aPreBattle, bPreBattle);
    renderFighter(node.querySelector(".fighter-a"), match, "a", aModel, aPreBattle);
    renderFighter(node.querySelector(".fighter-b"), match, "b", bModel, bPreBattle);
    setText(node.querySelector(".actual-winner"), match.actualWinner === "a" ? "A" : "B");
    const check = node.querySelector(".prediction-check");
    const isHit = predicted === match.actualWinner;
    check.classList.add(isHit ? "prediction-hit" : "prediction-miss");
    setText(check, isHit ? `hit (${predicted.toUpperCase()})` : `miss: predicted ${predicted.toUpperCase()}`);
    setText(node.querySelector(".reason"), predictionReasonForMatch(match, aModel, bModel));
    matchesEl.append(node);
  });
  renderManualPrediction();
}

async function loadData() {
  try {
    const [battleResponse, unitResponse, repeatResponse, beastRulesResponse, lightweightRepeatResponse] = await Promise.all([
      fetch("./samples/battle-01.json"),
      fetch("./samples/unit-reference.json"),
      fetch("./samples/repeat-results-2026-04-30.json"),
      fetch("./samples/beast-buff-rules.json"),
      fetch("./samples/lightweight-repeats-2026-05-01.json"),
    ]);
    battleData = await battleResponse.json();
    unitReference = await unitResponse.json();
    repeatData = await repeatResponse.json();
    beastBuffRules = await beastRulesResponse.json();
    lightweightRepeatData = await lightweightRepeatResponse.json();
    repeatCalibration = buildRepeatCalibration(repeatData, lightweightRepeatData);
    buildUnitStats(unitReference);
    renderResolved();
  } catch (error) {
    setText("#data-status", "未読込");
    setText("#data-note", "ローカルサーバー経由で開いてください");
    matchesEl.innerHTML = `<article class="match-card"><h2>データを読み込めませんでした</h2><p class="lead">この画面は samples のJSONを読み込みます。フォルダでローカルサーバーを起動してから開くと動きます。</p></article>`;
  }
}

["iterations", "variance", "casualty-weight", "dino-weight", "trigger-skills"].forEach((id) => {
  $(`#${id}`).addEventListener("input", renderResolved);
  $(`#${id}`).addEventListener("change", renderResolved);
});

$("#manual-run").addEventListener("click", runManualPrediction);
$("#manual-sample").addEventListener("click", fillManualSample);
$("#manual-clear").addEventListener("click", clearManualInput);
$("#quick-add-unit").addEventListener("click", addQuickUnit);
$("#quick-add-dino").addEventListener("click", addQuickDino);
$("#quick-soldiers").addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    addQuickUnit();
  }
});
$("#quick-dino-skills").addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    addQuickDino();
  }
});

loadData();
