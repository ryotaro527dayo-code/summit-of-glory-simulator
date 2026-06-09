# Worklog

## Goal

Build a local 3v3 Savage Survival simulator that helps judge each 1v1 result from party composition, buffs, dinosaur buffs, skill details, actual dead soldiers, and displayed power changes.

## Current State

- Static app: `index.html`, `styles.css`, `app.js`.
- Git repository initialized in this folder.
- Initial snapshot commit: `91cd585 Initial simulator snapshot`.
- Current WIP adds:
  - `deadSoldiers` / "螳滓ｭｻ莠｡蜈ｵ螢ｫ謨ｰ" input for each fighter.
  - Power metrics per fighter: battle-before power, current power, and power drop rate.
  - 1v1 win probability that penalizes larger power drop rates via `loss-weight`.
  - Unused `fields` array removed.
- Recovery patch in `new-chat-6` adds:
  - `displayPowerBefore` / "陦ｨ遉ｺ繝代Ρ繝ｼ 謌ｦ髣伜燕" input for each fighter.
  - `displayPowerAfter` / "陦ｨ遉ｺ繝代Ρ繝ｼ 謌ｦ髣伜ｾ・ input for each fighter.
  - If screenshot-read displayed power exists, measured battle-after movement is used before the estimated soldier-loss movement.
  - Metrics now show adopted before/after power, battle-after movement, and alive soldiers.
- Recovery hardening adds:
  - `RECOVERY.md` with restart instructions for future Codex threads.
  - `scripts/checkpoint.ps1` for manual or interval Git checkpoints.
- Simulation continuation adds:
  - Local browser persistence via `localStorage` under `savage-survival-simulator:v2`.
  - JSON export/import buttons for moving a filled sample between sessions.
  - Per-match "actual winner" selection so model predictions can be compared against real battle results.
  - Summary panel for actual score and prediction hit count.
- Battle sample 1 aggregate from screenshots:
  - A1 `Ratnik` lost to B1 `・・`.
  - A1 total soldiers 120,499; kills 25,459; deaths 120,499; wounded 0; survived 0; displayed power movement -569,555.
  - B1 total soldiers 175,700; kills 120,499; deaths 25,459; wounded 0; survived 150,241; displayed power movement -97,680.
  - Added `displayPowerDelta` / "陦ｨ遉ｺ繝代Ρ繝ｼ螟牙虚" so report screens with only power movement can be entered directly.
  - Current buff averages use the visible warrior status rows as a rough aggregate until per-soldier detail screenshots arrive.
- Battle sample 1 A1 detail from screenshots:
  - Saved structured data in `samples/battle-01.json`.
  - A1 detail rows total soldiers 120,499; kills 25,459; deaths 120,499, matching the aggregate report.
  - Inferred unit-type totals: infantry 26,112 soldiers / 537 kills; beast 47,042 / 14,881; ranged 31,051 / 4,917; cavalry 16,294 / 5,124.
  - Unit type labels are icon-based inferences and should be corrected if the game labels differ.
- Battle sample 1 B1 detail from screenshots:
  - Added B1 detail rows to `samples/battle-01.json`.
  - B1 detail rows total soldiers 175,700; kills 120,499; deaths 25,459; wounded 0; survived 150,241, matching the aggregate report.
  - Inferred unit-type totals: infantry 23,650 soldiers / 41,574 kills; cavalry 22,684 / 23,435; ranged 23,924 / 6,165; beast 105,442 / 49,325.
  - B1 unit type labels are icon-based inferences and should be corrected if the game labels differ.
- Battle sample 1 dinosaur data from video:
  - Added A1 dinosaurs from `ScreenRecording_04-28-2026 18-35-57_1.MP4`: 繝､繝ｳ繧ｰ繝ｬ繝・け繧ｹ Lv56 4-star, 鮟・｣倥Ξ繝・け繧ｹ Lv45 3-star, 證ｴ邇九Ξ繝・け繧ｹ Lv41 2-star.
  - Added B1 dinosaurs from the same video: 諤ｪ蜉帙さ繝ｳ繧ｰ Lv80 5-star, 證鈴ｻ偵Ξ繝・け繧ｹ Lv60 3-star, 證ｴ邇九Ξ繝・け繧ｹ Lv55 2-star.
  - Dinosaur combat stat bonuses and visible skill names/levels/effects are stored in `samples/battle-01.json`.
  - Follow-up review checked scrolled video frames and completed the long `豁ｻ鬨弱・蠕ｩ隶秦 descriptions; its cooldown is 3 turns.
- Unit reference videos:
  - Received four videos for unit/Tier baseline stats and skills.
  - Created `samples/unit-reference.json` to store unit-family sources and extracted entries.
  - Source mapping inferred so far: `19-00-23` = 陋ｮ蜈ｵ, `19-01-49` = 鬨主・, `19-02-54` = 蠑灘・/蟆・・, `19-03-53` = 蟾ｨ迯｣.
  - Initial partial extraction added for 陋ｮ蜈ｵ T1 and T2; continue frame-by-frame for the remaining tiers and families.
  - Added 蟾ｨ迯｣ T1-T10 reference entries from `19-03-53`. T1-T6 were verified from detail panels; T7-T10 were read from the unit screen, with speed/load/range/foodCost filled from the visible tier pattern and marked partial.
  - Rebuilt `samples/unit-reference.json` as clean UTF-8 Japanese JSON with all 40 unit tiers across 陋ｮ蜈ｵ/鬨主・/蟆・・/蟾ｨ迯｣. Every unit now has power, attack, defense, HP, speed, load, range, and food cost; remaining `partial` marks mean skill effect text or lower stats were inferred rather than directly read.

## Current Hypothesis

The user suspects that actual battle outcome is related to displayed power movement, and the side with the larger power drop tends to lose. The simulator should prioritize comparing each 1v1's actual deaths and power change, then calibrate against screenshots.

## Needed Screenshots

Use stable names if files are saved locally:

- `battle-01-before.png`: both teams' party composition and pre-battle stats.
- `battle-01-buffs.png`: buff status, dinosaur buff counts, and skill details if separate.
- `battle-01-after.png`: battle result screen with actual dead soldiers, killed soldiers, displayed power after battle, and winner.

One complete battle set is enough to start. More samples will improve model calibration.

## Next Steps

1. Receive and inspect screenshots.
2. Extract the fields visible in the screenshots.
3. Adjust app inputs if screenshots include missing stat types.
4. Calibrate the power drop and 1v1 probability model against the real battle result.
5. Add persistence or import/export once the stat shape stabilizes.
6. Use the actual-winner fields from multiple samples to tune `loss-weight` and the power formula.
7. Extract the next detail screenshots into per-soldier-type kill/death distribution.

## Recovery Workflow

- Manual checkpoint: `.\scripts\checkpoint.ps1 -Message "Manual checkpoint"`
- Interval checkpoint while working: `.\scripts\checkpoint.ps1 -Message "Autosave" -WatchSeconds 60`
- If another Codex thread stops responding, start a new one in this folder and read `RECOVERY.md`, this worklog, `git log --oneline --decorate -5`, and `git status --short`.

## Verification Notes

- 2026-04-30 continuation: corrected the user's intended "A譯・B譯・ reference to A1/B1. A1B1 aggregate repeats are included in `samples/repeat-results-2026-04-30.json` and therefore in the random-swing calibration; A1B1 repeat 1 also has complete soldier-tier rows for Ratnik and Altriga, with all row totals matching the battle summary. A1B1 repeat 2 soldier-tier extraction is still pending.
- 2026-04-30 continuation: integrated the repeat calibration into the simulator. `app.js` now loads `samples/repeat-results-2026-04-30.json`, builds per-slot repeat noise for A1B1/A2B2/A3B3, and uses that calibrated noise inside the Monte Carlo series instead of a single fixed randomness value. Verified with `node scripts\analyze-repeat-variance.js`, `node --check app.js`, and the local static server at `http://127.0.0.1:8017/`.
- 2026-04-30 continuation: completed the remaining soldier-tier extraction from the already-sent videos. A1B1 repeat 2 and A2B2 repeat 2 now both have full A/B `unitBreakdown` rows in `samples/repeat-results-2026-04-30.json`; all six 2026-04-30 repeat samples now pass row-total checks with zero diff for soldiers, kills, deaths, wounded, and survived. `scripts/analyze-repeat-variance.js` now reports tier swings for A1B1, A2B2, and A3B3.
- 2026-04-30 continuation: added three afternoon repeat videos from 14:57/14:58/14:59 as repeat 3 for A2B2/A1B1/A3B3. The simulator now calibrates random swing from three samples per slot. A2B2 repeat 3 also has full A/B soldier-tier rows with zero row-total diff; A1B1 and A3B3 repeat 3 aggregate results are integrated, with soldier-tier transcription still to be completed if tier-swing history needs all three repeats.
- `node --check app.js` passes after the WIP changes and the recovery patch.
- `node --check app.js` passes after adding persistence, JSON import/export, and actual-result comparison.
- Selector consistency check found no missing required IDs/classes after the continuation patch.
- Playwright was not available in this environment.
- Chrome/Edge headless screenshot commands exited successfully but did not emit screenshot files, so visual verification still needs a normal browser check.
- Revisited the unit videos after the user confirmed the full skill effects were visible while scrolling. Filled the remaining skill-effect placeholders: 蟆・・縺ｮ縲瑚ｲｫ騾壹阪・縲御ｸ螳壹・遒ｺ邇・〒隍・焚蛻励・逶ｮ讓吶ｒ謾ｻ謦・阪∝ｷｨ迯｣縺ｮ縲御ｸ榊ｱ医阪・縲檎ｪ∵茶蟾ｨ迯｣縺ｮ髦ｲ蠕｡蜉婉P縲阪・- Replaced the broad current-battle inactive-skill rule with side-specific trigger assumptions. A1 may not have triggered 霄ｫ莉｣繧上ｊ, 辭ｱ迢・ 雋ｫ騾・ and 髫慕浹, while B1 may have triggered those effects; this is now stored in `samples/battle-01.json`.
- Added the visible A1/B1 battle-report warrior status buffs into `samples/battle-01.json` by troop family. Only the fully visible own-unit rows were structured; the enemy-warrior rows at the bottom of the screenshot remain incomplete.
- Added initial partial extractions for the two follow-up battle videos: slot 2 from `ScreenRecording_04-29-2026 10-18-34_1.MP4` and slot 3 from `ScreenRecording_04-29-2026 10-19-45_1.MP4`. Aggregate results, visible dinosaur summaries, and visible warrior-status buffs are stored; full scrolled unit rows still need cleanup.
- Continued follow-up extraction: filled full visible warrior-status buffs for slot 2, promoted visible slot 3 buffs from partial to structured, and added readable `unitBreakdownPartial` rows from the extracted detail frames. Slot 2 now has 17 readable rows for maldw and 2 for Altriga; slot 3 has 3 readable rows for ・誤曙 and 9 for 墲ｬ・ｩ・・
- Completed the follow-up unit-row extraction from the two 2026-04-29 videos. Slot 2 now has complete unit rows for maldw and Altriga, and slot 3 has complete unit rows for ・誤曙 and 墲ｬ・ｩ・・ all row totals match each battle summary for soldiers, kills, deaths, wounded, and survived.
- Reworked the browser app into a first-pass calibrated battle simulator. It now loads `samples/battle-01.json` and `samples/unit-reference.json`, scores each side from unit rows, warrior buffs, dinosaur visible combat, and observed casualty weighting, then reports per-match and 3-match predicted outcomes. Verified the app via the local Node server at `http://127.0.0.1:8017/` and an Edge headless screenshot.
- Added three same-setup repeat result videos from 2026-04-29:
  - Slot 4 repeats slot 1: A1 Ratnik lost to B1, with B1 deaths increasing from 25,459 to 28,600 and survived soldiers dropping to 147,100.
  - Slot 5 repeats slot 2: A2 maldw lost to B2 Altriga, with B2 deaths 19,958 and survived soldiers 149,542.
  - Slot 6 repeats slot 3: A3 won again against B3, with A3 deaths 53,697 and survived soldiers 129,567.
  - The simulator now resolves `sameSetupAsSlot` entries by inheriting unit rows, warrior buffs, and dinosaur data from the original slot while using the repeat video's summary result values. The 3-match series calculation stays on the original slots, while model accuracy and match cards use all six samples.
- Added the survival-priority winner rule from the 2026-04-29 21:05 and 21:21 reports: if exactly one side has zero surviving warriors, that side is predicted to lose even when its displayed power drop is smaller. If both sides have survivors, or both sides reach zero survivors, the simulator falls back to the existing score/probability comparison.
- Recovery continuation in the new thread added `scripts/analyze-repeat-variance.js`. The script now reads only `samples/repeat-results-2026-04-30.json`, excluding every 2026-04-29 battle because those matchups/conditions differ from the six videos sent on 2026-04-30. It groups the two 2026-04-30 repeats for A1B1/A2B2/A3B3 and prints A-B differences for death rate, survival rate, kill rate, displayed power loss, displayed power loss per soldier, plus per-sample z-scores as a first estimate of random swing.
- Verification after adding the variance script: `node scripts\analyze-repeat-variance.js`, `node --check scripts\analyze-repeat-variance.js`, and `node --check app.js` pass.
- Continued 2026-04-30 soldier-tier extraction. A3B3 has complete unit rows for both repeats, and A2B2 repeat 1 now has complete A/B unit rows from `ScreenRecording_04-30-2026 11-04-47_1.MP4`; all row totals match soldiers, kills, deaths, wounded, and survived in the aggregate result. A2B2 repeat 2 frame extraction is in progress.
- Received the six 2026-04-30 same-condition videos and stored their aggregate results in `samples/repeat-results-2026-04-30.json`. The set has two repeats each for A2B2 `maldw` vs `・・`, A1B1 `Ratnik` vs `Altriga`, and A3B3 `・誤曙` vs `墲ｬ・ｩ・秦.
- 2026-04-30 continuation: completed all three afternoon repeat videos through soldier-tier extraction. A1B1 repeat 3 and A3B3 repeat 3 now have full A/B `unitBreakdown` rows in `samples/repeat-results-2026-04-30.json`, and A3B3 repeat 3 was corrected to the video-read aggregate (A-side soldiers 193,300; deaths 43,131; survived 150,169; power -269,248). `node scripts\analyze-repeat-variance.js`, `node --check app.js`, and `node --check scripts\analyze-repeat-variance.js` all pass with zero row-total diffs for repeat 3.
- 2026-04-30 continuation: added the three follow-up repeat videos from 16:28/16:30 as repeat 4 for A2B2, A1B1, and A3B3 in `samples/repeat-results-2026-04-30.json`. Aggregate results are integrated and verified by `node scripts\analyze-repeat-variance.js`; detailed source frames are recorded for later row-level transcription. A3B3 repeat 4 returns to the full A-side 193,900 setup, so pure same-composition A3B3 randomness should use repeats 1, 2, and 4 while treating repeat 3 as a composition-change sample.
- 2026-04-30 continuation: completed repeat 4 row-level transcription for all three 16:28/16:30 videos. A2B2 repeat 4 has 31 A rows and 22 B rows, A1B1 repeat 4 has 32 A rows and 6 B rows, and A3B3 repeat 4 has 14 A rows and 21 B rows. `node scripts\analyze-repeat-variance.js` confirms zero diff for soldiers, kills, deaths, wounded, and survived on every repeat 4 side.
- 2026-05-01 beast-buff calibration: added `samples/beast-buff-rules.json` as the starting rule table for vote-mode hidden buff inference. User-provided per-star attack/defense growth is recorded for 怪力コング (+37% brute atk/def per star), ボウオウ/覇王レックス (+20% cavalry atk/def per star), 暗黒レックス (+23% ranged atk/def per star), ヤングレックス (+15% beast atk/def per star), ハオウ/覇王タイガー (+20% brute atk/def per star), and 鉱石/狂石レックス (+20% ranged atk/def per star). Per-level growth remains beast-specific and should be computed from same-star, different-level samples.
- 2026-05-01 beast-buff calibration: connected `samples/beast-buff-rules.json` to `app.js`. When `warriorStatusBuffs` are absent, the simulator now falls back to `estimatedWarriorStatusBuffs` or inferred buffs from visible beast name/level/stars. Direct `combatStats` values are preferred; otherwise the estimator uses the rule table's anchor, per-level growth, and per-star growth.
- 2026-05-01 beast-skill sample: reviewed `ScreenRecording_05-01-2026 12-21-01_1.MP4` and added representative observations to `samples/beast-skill-observations-2026-05-01.json`. The video is readable for result screens, beast Lv/star/skill levels, skill trigger counts, skill kill counts, tooltip skill values, visible warrior buffs, and detail rows. Captured examples include 死騎の復讐 35%/CD3/60% cavalry condition, バトルフィーバー 12%/CD2/60% brute condition, and visible trigger/kill counts for 怪力コング, ヤングレックス, 狂石レックス, 覇王タイガー, and related beasts.

 - 2026-05-01 lightweight repeats: added `samples/lightweight-repeats-2026-05-01.json` and `scripts/analyze-lightweight-repeats.js` for the two same-composition videos `13-05-39` and `13-11-56`. All three slots have aggregate results, visible top beast triggers/kills, and repeat swings for random calibration without full unit-row transcription.
- 2026-05-01 current-bet context: added `samples/betting-context-2026-05-01.json`. For the current betting decision only, previously sent opponents/formations should be treated as plausible opponent candidates and weighted more strongly, with opponent buff values allowed to vary. This context must not be carried into a future separate betting decision unless the user explicitly asks.
- 2026-05-01 role-model integration: added the current troop-family/tier role hypotheses into `app.js`. The simulator now scores shield thickness, firepower mass, exposed front firepower, protected/remaining firepower, and role coverage alongside the existing attack/defense/buff/beast model. Clear role + power-loss gaps can now clamp single-match probability to 99%+ class instead of forcing every strong edge into the old 90-98% band. Added aggregate-only fallback scoring so lightweight samples without unit rows do not collapse to zero-score comparisons. Added `scripts/validate-role-model.js`; it checks battle-01, 2026-04-30 repeats, and 2026-05-01 lightweight repeats for finite role scores/probabilities. `node --check app.js`, `node scripts\validate-role-model.js`, `node scripts\analyze-repeat-variance.js`, and `node scripts\analyze-lightweight-repeats.js` pass. A persistent local server could not be kept alive from this shell, so open with `node scripts\local-server.js` if the existing `http://127.0.0.1:8017/` entry is not active.
- 2026-05-01 maldw-vs-junjun correction: user clarified that displayed power should be ignored except for extreme gaps such as roughly 40M vs 10M, and that maldw won because it concentrated on brute/infantry, used brute-buff beasts, kept a thick T7 brute shield alive, and protected T8 brute firepower. Added high-tier role multipliers in `app.js` so T8/T9/T10 role attack, survived firepower, and shield value are weighted above lower tiers. Future prediction should treat T8+ effective troops as substantially stronger, but still check whether opposing T7/T8+ ranged/cavalry/beast can reach or break the shield line.
- 2026-05-02 probability calibration note: the user accepts manually lowering reversal probability when same-condition random swing is clearly too small to overturn the result, e.g. a 1-3% upset band for the maldw vs Mehmet result. Do not hard-code this rule into the simulator yet; the user asked to wait until the sample base is stronger and the precision is more trustworthy.
- 2026-05-02 power-loss model: confirmed with the Tammy full-wipe result that displayed power delta is effectively the sum of dead soldiers by tier power (`dead count * unitReference.stats.power`). The simulator now calculates `deathPowerLoss` and `deathPowerLossDiff` in `sideModel` from unit rows and shows them in the role summary. Lightweight aggregate samples fall back to the observed display power delta. `scripts/validate-role-model.js` now checks these fields.
- 2026-05-02 death-order model: updated pre-battle power-loss prediction so estimated deaths are no longer spread by one flat exposure share. Deaths now flow by line phase: front shield/bruiser/exposed rows first, then mid rows, then protected brute firepower, then rear rows. Within a phase, exposure and high-tier durability decide the share. The UI now shows the top predicted death rows with their phase labels, and pre-battle estimates include the likely first-loss rows.
- 2026-05-02 high-tier breakthrough lesson: reviewed `ScreenRecording_05-02-2026 10-37-56_1 (1).MP4`, where the result was visible. Stored the calibration note in `samples/lesson-high-tier-breakthrough-2026-05-02.json`. Key lesson: T7 shield + T8 firepower remains valuable, but it should be discounted when the opponent has thick T9/T8 layers plus a large main-beast level/skill edge. `app.js` now tracks `eliteTierPower`, `highTierFirepowerPower`, `legacyShieldPower`, `beastPressure`, and `breakthroughPower`; decisive probability can now clamp toward 99%+ when high-tier breakthrough pressure clearly overwhelms a T7-reliant shield line.
- 2026-05-02 Skip60 shield/trigger lesson: prediction for `Todesfalke vs Skip60` was corrected from high-Tier-only thinking to Skip60-favored after the user pointed out buff-aligned T7 brute shield, sufficient T9, and small low-Tier trigger rows. Result confirmed Skip60 won clearly (Todesfalke survived 0; Skip60 survived 83,550; beast kills heavily favored Skip60's first two beasts). Stored in `samples/lesson-skip60-shield-trigger-2026-05-02.json`. `app.js` now tracks `buffedBruteShieldPower`, `triggerBaitRows`, `triggerSetupScore`, `skillPressure`, and `shieldPlanPower`; decisive probability can favor a well-planned shield/trigger setup even when the opponent has somewhat more T9.
- 2026-05-02 trigger-condition split: user clarified that small low-Tier mixing is not universally valuable for every beast skill. The simulator now separates trigger setup by condition: `non-brute-ally-row` gets the strongest benefit from small low-Tier non-brute rows, `dead-cavalry-row` only gets a small benefit from cavalry rows that can actually become mortal-trigger targets, and `brute-attacks` / `brute-receives-damage` are evaluated from brute row thickness/activity rather than generic low-Tier mixing. UI role summaries now show non-brute, cavalry-mortal, and brute trigger row counts separately.
# 2026-05-02 AssassinJohn vs Skip60 calibration

- Added `samples/lesson-assassinjohn-skip60-2026-05-02.json`.
- Result used for calibration:
  - AssassinJohn: `-1,668,299`, soldiers `216,522`, kills `108,589`, deaths `216,522`, survived `0`.
  - Skip60: `-700,004`, soldiers `253,700`, kills `216,522`, deaths `108,589`, survived `145,111`.
- The previous prediction direction was right, but the confidence and Skip60 loss estimate were too conservative.
- Model lesson:
  - Skip60-like buffed brute core plus T9/T8 depth can stop cavalry-heavy pressure much more cleanly than the prior model expected.
  - When this pattern is visible, winner casualty/power-loss estimates should drop sharply.
  - Similar AssassinJohn vs Skip60 profiles should move from roughly 70% Skip60 to 90%+ Skip60 unless visible buff/skill data says otherwise.
- Code reflection in `app.js`:
  - Added `buffedBruteCorePower` and `cavalryFirepowerPower`.
  - Added decisive-probability support for buffed brute core stopping cavalry-reliant pressure.
  - Added casualty-rate adjustment that lowers winner deaths when this pattern is detected.
# 2026-05-03 Power-loss maximum cap

- Corrected pre-battle power-loss range calculation in `app.js`.
- Problem found from wow우우 vs 길방원 result:
  - Prior manual estimate for wow우우 was `-1.10M` to `-1.40M`.
  - Actual full-wipe display loss was `-842,085`.
  - Since power loss equals the sum of dead soldiers' tier power, any prediction above the all-soldier power sum is impossible.
- Code change:
  - `preBattleEstimate` now caps `estimatedPowerLoss`, `low`, and `high` by `thisSideModel.rawPower`.
  - `maxPowerLoss` is exposed in the pre-battle estimate object.
  - Capped pre-battle estimates now receive `powerLossRatio` against the opponent estimate and the UI shows `最大Δ` and `Δ比率`.
  - The ratio is calculated after capping, so impossible losses no longer distort relative power-delta comparison.
- Validation:
  - `node --check app.js`
  - `node scripts\validate-role-model.js`
- Manual prediction rule:
  - Before giving a power-loss range, estimate/check the side's maximum possible death power from visible troop rows.
  - Never let the upper bound exceed full-wipe power.

# 2026-05-02 Add ヴェロキラプトル beast rule

- Added ヴェロキラプトル (`velociraptor`) to `samples/beast-buff-rules.json`.
- Source: `C:\Users\ryota\Downloads\IMG_0845.PNG`.
- Confirmed visible stats:
  - Lv30 / ★3.
  - 騎兵の攻撃力 `+81.75%`.
  - 射兵の攻撃力 `+81.75%`.
  - 戦闘スキル `懲戒の弓矢` skill level 4 gives 全射兵の与ダメージ `+10%`.
- Model rule:
  - Base combat stats target cavalry attack + ranged attack.
  - Star/level growth are provisional until another sample confirms exact growth:
    - Star growth: `+15%` per star.
    - Level growth: `+0.75%` per level.
    - Anchor: Lv30★3 = 81.75%.
  - Skill index 2: `懲戒の弓矢`, ranged damage `+2.5%` per skill level.
- `app.js` now has a split-stat branch for `velociraptor` so the second value is treated as ranged attack, not defense.

# 2026-05-02 Correct 黄棘レックス growth

- Corrected 黄棘レックス (`kibara-rex`) level growth to the same purple pattern as ヴェロキラプトル:
  - Star growth: `+15%` per star.
  - Level growth: `+0.75%` per level.
- Kept the visible anchor from `IMG_0844.PNG`: Lv41★3 = `+90%` ranged attack/defense.
- JSON parse and role-model validation passed.

# 2026-05-02 Add 黄棘レックス beast rule

- Added 黄棘レックス (`kibara-rex`) to `samples/beast-buff-rules.json`.
- Source: `C:\Users\ryota\Downloads\IMG_0844.PNG`.
- Confirmed visible stats:
  - Lv41 / ★3.
  - 射兵の攻撃力 `+90.00%`.
  - 射兵の防御力 `+90.00%`.
  - 戦闘スキル `巨獣の震怒` skill level 5 gives 全巨獣の攻撃力 `+50%`.
- Model rule:
  - Base combat stats target ranged attack/defense.
  - Star growth: `+15%` per star.
  - Level growth: `+1%` per level.
  - Anchor: Lv41★3 = 90%.
  - Skill index 1: `巨獣の震怒`, beast attack `+10%` per skill level.
- Exact prediction input should include visible skill levels, e.g. `skillLevels: [2, 5, 2]`, to apply the +50% beast attack precisely.

# 2026-05-03 Pre-battle manual input form

- Added a browser-side pre-battle input panel to `index.html`.
- The panel accepts A/B names, visible beast rows (`name,Lv,stars,skillLevels`) and troop rows (`Tier,type,soldiers`) without editing JSON.
- `app.js` parses Japanese or internal troop family names, builds a temporary match, and runs the same role/death-order/power-loss-cap model used by stored samples.
- The result card shows win estimate, predicted deaths, low/high power loss, maximum possible power loss, capped delta ratio, and likely first-loss rows.
- Added a semi-automatic capture helper: local video/screenshot upload, current-frame capture to canvas, optional browser `TextDetector` OCR, and a candidate textarea that can append rows into the A/B beast or troop fields.
- OCR is intentionally confirm-before-use: browser support and game-screen readability vary, so the user should check and edit candidates before running the prediction.
- Browser `TextDetector` was not available in the user's browser, so added local Tesseract.js fallback:
  - Added npm dependencies `tesseract.js`, `@tesseract.js-data/eng`, and `@tesseract.js-data/jpn`.
  - Copied `eng.traineddata.gz` and `jpn.traineddata.gz` into `ocr-data/` for local serving.
  - `runCaptureOcr` now uses native `TextDetector` first, then falls back to local Tesseract `jpn+eng`.
  - `scripts/local-server.js` now serves `.wasm` and `.gz` with appropriate content types.
- First user trial showed raw OCR was still too weak for game frames. Added OCR controls for mode (`兵士行`, `数字重視`, `猛獣名/Lv`, `そのまま`) and scale (`2x`/`3x`/`4x`), plus canvas preprocessing that enlarges, boosts contrast, and binarizes the image before OCR. Candidate extraction now tolerates more OCR variants for Japanese troop-family labels.
- User confirmed the OCR result is not usable enough. The UI now de-emphasizes OCR: the OCR button was removed from the main capture controls, the capture area is treated as a video/screenshot reference viewer, and a quick-entry panel was added for fast manual row entry. Quick entry supports side selection, tier/type/soldiers with Enter-to-add, plus beast name/Lv/stars/skill rows.

# 2026-05-03 POMAK vs フィリック calibration

- Reviewed result video `ScreenRecording_05-03-2026 12-24-15_1.MP4`.
- Result:
  - POMAK lost: `-752,772`, soldiers `161,500`, kills `136,711`, deaths `156,175`, survived `5,325`.
  - フィリック won: `-716,658`, soldiers `145,700`, kills `156,175`, deaths `136,711`, survived `8,989`.
- Stored lesson in `samples/lesson-pomak-firikk-2026-05-03.json`.
- Model adjustment:
  - Added `totalSoldiers` to `sideModel`.
  - Added `closeHighTierVarianceAdjustment` after non-decisive duel probability.
  - Initial implementation nudged toward retained high-tier firepower, but user correctly pointed out that both sides had four T8 rows and three were effectively wiped on each side. The key difference was the last T8 row survival (`~4,021` vs `~8,939`), which can plausibly be random targeting/skill-hit variance.
  - Revised behavior: in close probability bands only, if soldier count, T8+ density, protected firepower efficiency, and buff/beast pressure are all similar, pull probability toward 50% rather than toward either side.
  - User clarified that this should be treated as random-sensitive mainly because this specific match did not show a large buff-value gap. If buff or beast pressure is clearly different, the model should not collapse the prediction toward 50%.
  - User also clarified that Tier7-and-below composition was similar. Updated the model so similar lower-tier structure is checked explicitly: when lower layers and buff pressure are similar, they are treated as mostly canceling out.
  - If the lower layers cancel and T8/protected-firepower indicators are nearly identical, the model only pulls modestly toward 50%. If there is a modest but real T8/protected-firepower edge, the model preserves a small win-probability nudge for that side instead of treating the result as pure randomness.
  - Refined the buff reading: フィリック had the brute-buff edge, while POMAK had cavalry/ranged/beast advantages. Because both sides were four-family balanced, this should be treated as split buff advantages that largely offset each other, not as "no buff difference."
  - Added weighted family-buff pressure and active-family count to `sideModel`. The close-mirror correction now requires similar weighted family-buff pressure and at least three active troop families on both sides, so one-family buff gaps do not get collapsed into random-sensitive treatment.
  - Extended the same close-mirror profile to pre-battle power-loss ranges:
    - Normal range remains `80%` to `120%` of estimated death power.
    - Close mirror with similar lower tiers / split buff pressure widens to `72%` to `130%`.
    - Nearly identical high-tier/protected-firepower mirrors widen further to `68%` to `132%`.
    - The upper bound is still capped by full-wipe maximum power, so impossible losses are never shown.
  - UI now labels the pre-battle damage range as `通常` or `近接ミラー`.
  - This should not affect 99% decisive cases such as strong shield/core plans, high-tier breakthrough, or large power-loss gaps.

# 2026-05-03 Pre-battle beast target checklist

- Added `samples/lesson-prebattle-beast-target-check-2026-05-03.json`.
- Triggering issue:
  - During `ScreenRecording_05-03-2026 13-09-08_1.MP4`, a Lv80 beast was noticed on jun-jun's side, but the final prediction was given before confirming the beast name and target family.
  - The Lv80 beast appears to be 怪力コング. That directly supports brute/infantry, not beast-family troops.
  - Therefore jun-jun's large T6 beast row should be evaluated as thickness and possible non-brute trigger support, not as directly boosted beast firepower.
- Prediction rule now fixed:
  - Before final prediction, identify visible beast name, Lv/stars, direct buff target, combat skill target, trigger condition, and whether the target family is actually thick in the troop breakdown.
  - High beast Lv alone must not be used as a generic strength bonus.
  - If beast-skill synergy is not confirmed, keep it out of the main win probability and label it as unconfirmed.
# 2026-05-03 Beast icon reference calibration

- User provided seven May 1 videos for matching beast icons to visible names, with the important caveat that icons differ between stars `<= 2` and stars `>= 3`.
- Extracted/inspected representative frames from the provided videos and created `samples/beast-icon-references.json` plus cropped reference icons under `samples/beast-icons/`.
- Initial name-visible references added:
  - `怪力コング` Lv65 ★5, high-star icon.
  - `ヤングレックス` Lv47 ★4, high-star icon.
  - `暗黒レックス` Lv34 ★2, low-star icon.
  - `暴王レックス` Lv39 ★2, low-star icon.
  - `鉱石レックス` Lv70 ★3, high-star icon.
  - `氷翼プテラ` Lv80 ★1, low-star icon.
  - `黄棘レックス` Lv41 ★3, high-star icon from `IMG_0844.PNG`.
  - `ヴェロキラプトル` Lv30 ★3, high-star icon from `IMG_0845.PNG`.
- Matching policy recorded in the JSON:
  - Treat `stars <= 2` and `stars >= 3` as separate icon bands even for the same beast.
  - Only name-visible detail screens are ground-truth labels.
  - Icon-only inference should return candidate/confidence and should not strongly influence win probability when confidence is low.
  - Beast Lv/stars are not generic strength; target family and skill trigger must still be checked before final prediction.
- Validation: `node -e "JSON.parse(require('fs').readFileSync('samples/beast-icon-references.json','utf8')); console.log('ok')"` passed.

# 2026-05-03 Beast icon reference correction

- User pointed out some icon crops were visibly shifted. Rebuilt the icon references with explicit `cropRect` metadata and changed `samples/beast-icon-references.json` to version `2`.
- Added `ScreenRecording_05-01-2026 11-33-46_1 2.MP4` as an additional source.
- New references from that video:
  - `覇王タイガー` Lv64 ★5, high-star icon.
  - `覇王タイガー` Lv51 ★2, low-star icon.
- Created `samples/beast-icons/reference-sheet.png` to visually inspect all registered icons together.
- Validation: JSON parse passed and current references count is `10`.

# 2026-05-03 Ankoku Rex high-star correction

- User pointed out that the same video containing `暗黒レックス` also had high-star versions.
- Rechecked `iconref-v112902` and found name-visible high-star frames:
  - `暗黒レックス` Lv70 ★4 at `wpf-frame-015.png`.
  - `暗黒レックス` Lv60 ★3 at `wpf-frame-028.png`.
- Added both as `starBand: high` entries and bumped `samples/beast-icon-references.json` to version `3`.
- Current `暗黒レックス` references now cover both bands:
  - low: Lv34 ★2.
  - high: Lv70 ★4 and Lv60 ★3.

# 2026-05-03 T8 slugfest after T7 collapse

- Reflected the F4lk0n/LUPINIII lesson in the simulator.
- Existing metrics already covered T7 shield, T8 firepower, shield coverage, and protected firepower, but the model did not explicitly evaluate the second phase after a thin T7 brute shield collapses.
- Added side-model metrics for:
  - T8+ total power.
  - T7 brute shield power/soldiers.
  - T8 brute firepower.
  - Non-brute high-tier firepower and non-brute fire-buff pressure.
- Added `midfightT8SlugfestProfile` and capped brute-plan decisive probability when:
  - the brute-plan side has a brute/core or shield-plan edge,
  - its T7 brute shield is thin,
  - the opponent has near-parity T8+ power,
  - and the opponent has a non-brute fire edge from ranged/cavalry/beast-family rows.
- This preserves true decisive cases from overwhelming T9/T10, breakthrough, protected firepower, or large score gaps, but stops thin-T7 brute plans from being overcalled as certain wins.

# 2026-05-05 Beast buff calculator hardening

- User emphasized that the current simulator must be accurate because a future simulator will be based on it.
- Added `scripts/estimate-beast-buffs.js` so visible beast name/Lv/stars can be converted into concrete family buff tables before making a prediction.
- The calculator prints both:
  - Beast-derived buffs only.
  - Prediction total with the agreed minimum player base buff: attack/defense `+80%`, HP/damage `+10%` for all families.
- This prevents prediction explanations from relying on memory or vague statements like "Lv is high". Future prediction responses should include the icon-inferred beast name, Lv/stars, confidence if icon-only, and the calculated buff table or at least the decisive family buff values.
- Corrected beast icon reference note for `鉱石レックス`: it is `騎兵攻撃 + 蛮兵防御`, not cavalry attack/defense.
- Example check from `ScreenRecording_05-05-2026 17-25-54_1.MP4`:
  - dona inferred: `怪力コング,77,5` + `鉱石レックス,60,3` + `覇王タイガー,53,5`.
  - Beast-only table: brute attack `614.60%`, brute defense `501.60%`, cavalry attack `311.00%`, cavalry damage `27.50%`.
  - With base: brute attack `694.60%`, brute defense `581.60%`, cavalry attack `391.00%`, cavalry damage `37.50%`.
  - maldw inferred: `暴王レックス,51,2` + `暗黒レックス,31,2` + `ヤングレックス,46,4`.
  - Beast-only table: brute attack/defense `103.50%`, cavalry attack `190.00%`, cavalry defense `110.00%`, beast attack `158.75%`.

# 2026-05-05 Prediction output contract

- User made power-delta prediction mandatory for every future prediction, not just a conversation preference.
- Added `samples/prediction-output-contract-2026-05-05.json`.
- Required prediction output now includes both sides' power-delta prediction range and center value every time.
- This applies to normal pre-battle predictions and to result videos analyzed with the instruction: `予想情報だけで。結果情報と総合バフは除外。`
- Power-delta prediction must be based on predicted deaths by visible initial tier/family rows and must be capped by full-wipe power.
- Result-screen power deltas, kills, deaths, survivors, post-battle remaining rows, aggregate buff screens, and warrior comparison screens remain excluded from prediction. They are calibration-only after the prediction.

# 2026-05-07 Simulator language switcher

- Added a language selector to the simulator header.
- Added `i18n.js` for display-language switching between Japanese, English, Russian, and Chinese.
- The implementation translates UI labels, buttons, notes, placeholders, and generated result-card labels without changing the calculation inputs or battle data.
- The simulator remains available through the local server at `http://127.0.0.1:8017/`.

# 2026-05-11 Sokan-ryu icon reference

- Added `双冠竜` to icon-based beast inference in `samples/beast-icon-references.json`.
- Source: `ScreenRecording_05-11-2026 19-23-01_1.MP4`, Ching Ong first beast, Lv54 ★3.
- Added crop: `samples/beast-icons/sokan-ryu/high/ching-ong-20260511.png`.
- Prediction handling: if this high-star red/purple icon appears and the name is not visible, treat it as candidate `双冠竜` with user-corrected confidence, then calculate 蛮兵攻撃 + 射兵攻撃 from Lv/stars. Growth remains provisional until a direct status screen is provided.

# 2026-05-11 White Saber low-star icon references

- Added `ホワイトサーベル` star<=2 icon references to `samples/beast-icon-references.json`.
- Sources:
  - `ScreenRecording_05-11-2026 19-38-21_1.MP4`, UGUR44CAN first beast, Lv42 ★2.
  - `ScreenRecording_05-11-2026 19-38-57_1.MP4`, DAI DAI first beast, Lv60 ★2.
- Added crops:
  - `samples/beast-icons/white-saber/low/ugur44can-20260511.png`.
  - `samples/beast-icons/white-saber/low/dai-dai-20260511.png`.
- Prediction handling: if this yellow white-saber icon appears with stars<=2, infer candidate `ホワイトサーベル` and calculate 騎兵攻撃 + 騎兵防御 from visible Lv/stars.

# 2026-05-11 Giganto King Dragon icon references

- Added `ギガント王竜` to icon-based beast inference in `samples/beast-icon-references.json`.
- Sources:
  - `ScreenRecording_05-11-2026 20-34-08_1.MP4`, XpdcJDT first beast, Lv65 ★2.
  - `ScreenRecording_05-11-2026 20-35-50_1.MP4`, ogeday first beast, Lv61 ★1.
- Added crops:
  - `samples/beast-icons/giganto-king-dragon/low/xpdcjdt-20260511.png`.
  - `samples/beast-icons/giganto-king-dragon/low/ogeday-20260511.png`.
- Prediction handling: if this blue low-star icon appears and the name is not visible, infer candidate `ギガント王竜` and calculate it as `射兵攻撃 + 射兵防御`, using the provisional `暴王レックス` ranged-version rule until a direct status screen is provided.
- This improves the corrected cases for `XpdcJDT` and `ogeday`, where previous icon-only reading could blur the beast as generic purple/blue instead of the ranged-focused beast.

# 2026-05-11 Sokan-ryu Boom4ik confirmation

- User confirmed Boom4ik's second beast icon from `ScreenRecording_05-11-2026 21-48-32_1.MP4` is `双冠竜`.
- Added crop: `samples/beast-icons/sokan-ryu/high/boom4ik-20260511.png`.
- Added icon reference `sokan-ryu-high-boom4ik-20260511` with Lv48 ★4 and `user-confirmed-from-visible-slot` confidence.
- This strengthens icon inference for `双冠竜`, especially high-star variants that looked different from the earlier Ching Ong sample.

# 2026-05-11 Golden Rex confirmation

- User confirmed 神女's second beast icon from `ScreenRecording_05-11-2026 21-48-48_1.MP4` is `黄金レックス`.
- Added `golden-rex` to `samples/beast-buff-rules.json` as the `巨獣` version of `暴王レックス`.
- Provisional handling until direct status screen: `巨獣攻撃 + 巨獣防御`, same growth pattern as `暴王レックス`.
- Added crop: `samples/beast-icons/golden-rex/high/kamisama-20260511.png`.
- Added icon reference `golden-rex-high-kamisama-20260511` with Lv58 ★4 and `user-confirmed-from-visible-slot` confidence.

# 2026-05-11 Mini Rex king tom confirmation

- User confirmed king tom's third beast icon from `ScreenRecording_05-11-2026 21-49-20_1.MP4` is `ミニレックス`.
- Added crop: `samples/beast-icons/mini-rex/low/king-tom-20260511.png`.
- Added icon reference `mini-rex-low-king-tom-20260511` with Lv40 ★2 and `user-confirmed-from-visible-slot` confidence.
- This strengthens low-star mini rex icon inference.

# 2026-05-11 Kouseki Rex DJEK43 confirmation

- User confirmed DJEK43's second beast icon from `ScreenRecording_05-11-2026 21-49-06_1.MP4` is `鉱石レックス`.
- Added crop: `samples/beast-icons/kouseki-rex/high/djek43-20260511.png`.
- Added icon reference `kouseki-rex-high-djek43-20260511` with Lv56 ★4 and `user-confirmed-from-visible-slot` confidence.
- Reminder: `鉱石レックス` base stats are `騎兵攻撃 + 蛮兵防御`, not cavalry attack/defense.

# 2026-05-11 HaMburger Kouseki Rex correction

- User corrected HaMburger's third beast from `暴王レックス` to `鉱石レックス`.
- Source: `ScreenRecording_05-11-2026 21-50-10_1.MP4`, HaMburger third beast, Lv55 ★4.
- Added crop: `samples/beast-icons/kouseki-rex/high/hamburger-20260511.png`.
- Added icon reference `kouseki-rex-high-hamburger-20260511` with `user-corrected-from-visible-slot` confidence.
- Prediction implication: HaMburger gains `騎兵攻撃 + 蛮兵防御`, not pure cavalry attack/defense from `暴王レックス`.

# 2026-05-11 Hanehebi-ryu DJEK43 correction

- User corrected DJEK43's third beast from `氷翼プテラ` to `羽蛇竜`.
- Source: `ScreenRecording_05-11-2026 21-49-06_1.MP4`, DJEK43 third beast, Lv45 ★2.
- User confirmed `羽蛇竜` has exactly the same buffs and skills as `ギガント王竜`.
- Added `hanehebi-ryu` to `samples/beast-buff-rules.json`: `射兵攻撃 + 射兵防御`, same growth/skills as `ギガント王竜`.
- Added crop: `samples/beast-icons/hanehebi-ryu/low/djek43-20260511.png`.
- Added icon reference `hanehebi-ryu-low-djek43-20260511` with `user-corrected-from-visible-slot` confidence.

# 2026-05-11 Jacknot first beast correction

- User corrected Jacknot's first beast from `ヴェロキラプトル候補` to a new beast.
- Source: `ScreenRecording_05-11-2026 22-52-24_1.MP4`, Jacknot first beast, Lv44 ★4.
- Added crop: `samples/beast-icons/unknown-new-beast/high/jacknot-20260511.png`.
- Added icon reference `unknown-new-beast-high-jacknot-20260511` with `user-corrected-not-velociraptor-name-pending` confidence.
- Important: do not apply `ヴェロキラプトル` buffs to this icon until the user provides the beast name/effects.

# 2026-05-11 Baby Rex Jacknot correction

- User corrected Jacknot's first beast to `ベビーレックス`.
- Source: `ScreenRecording_05-11-2026 22-52-24_1.MP4`, Jacknot first beast, Lv44 ★4.
- User confirmed `ベビーレックス` is the cavalry version of `ミニレックス`.
- Added `baby-rex` to `samples/beast-buff-rules.json`: `騎兵攻撃 + 騎兵防御`, same growth as `ミニレックス`.
- Added crop: `samples/beast-icons/baby-rex/high/jacknot-20260511.png`.
- Updated/added icon reference for Jacknot's first beast with `user-corrected-from-visible-slot` confidence.

## 2026-05-21 - Brute fire-layer congestion hypothesis

- Analyzed jeli vs Trigga result from `ScreenRecording_05-21-2026 12-53-59_1.MP4`.
- Trigga had more T7 brute shield and very large T9 brute mass, but still lost; both T7 shield layers were wiped.
- Removed the weak explanation that jeli T8 brute was mainly farming soft targets; Trigga's meaningful body was T7 brute shield followed by T9 brute.
- Promoted the user's hypothesis: oversized T9/T8 brute fire layers may suffer back-row congestion, while modest T8 brute protected by T7/T9 layers can keep attacking longer.
- Added conservative simulator fields for T9/T8 brute congestion and protected T8 brute fire time. Existing role-model validation still passes.

## 2026-05-21 - T10 cover protects T9 efficiency

- Analyzed top-server sample `ScreenRecording_05-21-2026 16-51-56_1.MP4` (`faruk28` vs `Northtown`).
- Result: faruk28 won with `-1,778,896`; Northtown lost with `-2,437,055`.
- Key row comparison:
  - faruk28 T10 brute `229,098`, deaths `118,837`, survived `110,261`.
  - faruk28 T9 brute `160,227`, kills `158,786`, survived `108,393`.
  - Northtown T10 brute `120,000`, deaths `120,000`, survived `0`.
  - Northtown T9 brute `239,342`, kills `147,491`, survived `116,597`.
- Lesson: more T9 brute did not produce better T9 fire efficiency. The stronger side had much thicker T10 brute cover and a healthier T9/T10 ratio.
- Simulator update: T9 brute congestion now accounts for T9/T10 brute ratio. Thick T10 cover reduces T9 congestion; T9 greatly exceeding T10 increases receiver/congestion pressure modestly.

## 2026-05-23 - Top-tier T10 brute threshold correction

- Reviewed tournament candidate results from `ScreenRecording_05-23-2026 12-17-33_1.MP4` and `ScreenRecording_05-23-2026 10-29-19_1.MP4`.
- User emphasized that the pre-update simulator result is important: at this level, a difference of only several tens of thousands of T10 brute can flip a result.
- Kept the `faruk28` interpretation as a separate tier: `229,098` T10 brute is not just a small edge over `120k`-class T10 brute anchors.
- Simulator update:
  - Adds a top-tier T10 brute threshold condition when one side has at least `145k` T10 brute and a `1.55x+` T10 brute count edge, as long as T9 firepower is not absent.
  - Adds modest T10-anchor relief to T9 brute congestion so `120k`+ T10 brute anchors do not over-penalize large T9 brute groups purely for crowding.
  - Adds high-tier giant/beast anti-T10-brute breakthrough power because T10 brute can block cavalry/ranged attacks but not giant attacks.
  - Separates T10 giant as rear-row, high-survival firepower from T9 giant, which the user clarified is mainly a shield/receiver row rather than a meaningful firepower row.
- Added lesson file: `samples/lesson-top-tier-t10-brute-threshold-2026-05-23.json`.

## 2026-05-23 - Icewing Ptera all-warrior buff

- Added `氷翼プテラ` to `samples/beast-buff-rules.json`.
- Confirmed from `ScreenRecording_05-23-2026 21-46-48_1.MP4`: Lv75 ★0 shows all-warrior attack/defense `+216.20%`.
- Formula: Lv1 ★0 = `46%`, level growth `+2.3%`, star growth `+46%`.
- Added first skill `勇士の怒り`: all-warrior attack `+10%` per skill level; video shows Lv2 = `+20%`.
- Added all-family beast stat/skill handling in `app.js` and allowed star `0` in skill estimation and quick input.
- Validation: `node --check app.js`, JSON parse, and `node scripts\validate-role-model.js` passed.

## 2026-05-24 - Winner high-trade power-loss floor

- Reviewed the tournament result pattern where the predicted winner was correct but winner-side power loss was far too low.
- Key example: `Triggà` beat `Mehmet Taha Can`; loser max loss was predicted almost exactly, but the winning side still lost most of its T7 brute shield while T9 brute survived and dealt the main damage.
- Key example: `スター錦野` beat `Nightfáll`; loser max loss was correct, but the winner suffered a high-trade victory rather than a clean low-loss win.
- Simulator update:
  - Keeps the T7 shield + protected T9 brute pattern as a valid win condition.
  - Adds a high-trade winner casualty floor only when the winner is likely spending a T7-heavy/low-T10 shield plan and the opponent still has enough T8/T9+ multi-family firepower to consume the shield.
  - This is intentionally a power-loss correction, not a broad win-probability nerf.
- Validation: `node --check app.js`, JSON parse, and `node scripts\validate-role-model.js` passed.

## 2026-05-24 - T7 brute shield vs thick T9 firepower

- Reviewed the `LUPIN III` vs `NUSRET` result.
- NUSRET had `181,758` T9 troops:
  - T9 brute `69,043`
  - T9 cavalry `46,937`
  - T9 ranged `45,977`
  - T9 beast `19,801`
- Lesson: a few tens of thousands of T7 brute shields can still matter against T8-heavy or low-T9 opponents, but should not be treated as enough to hold against thick T9 direct firepower.
- Simulator update:
  - Tracks T9 direct firepower soldiers/power separately from generic T8+ power.
  - Adds a T7-shield-vs-T9-pressure profile when T7 brute shield is small, T10 anchoring is low, and the opponent has thick T9 direct firepower.
  - Uses this profile to raise winner-side high-trade casualties and to prevent thin T7 shield plans from being over-favored in close predictions.
- Validation: `node --check app.js` and `node scripts\validate-role-model.js` passed.

## 2026-05-24 - Brute-heavy large-battle T10 frontline finish

- Reviewed the `dona` vs `Northtown` result pattern.
- User clarified:
  - T9 brute has range 1 and mostly attacks the front row.
  - In brute-heavy large troop battles, both sides can keep many soldiers alive even when both T10 brute front rows are fully spent.
  - When non-brute troop families are numerous, longer reach makes full-wipe or near-full-wipe endings much more likely.
- Simulator update:
  - Adds a `T10 brute frontline decision` profile for large, brute-heavy mirrors.
  - Conditions are intentionally narrow: both sides around 280k+ soldiers, both have 90k+ T10 brute, both have 90k+ T9 brute, both are brute-mass-heavy, and both have low non-brute high-tier reach.
  - When active, pre-battle power-loss prediction is based on T10 brute full spend plus small T9 spillover instead of pushing toward full wipe.
  - Prediction reasons now label this as `両軍蛮兵偏重大兵数のT10前列決着型`.
- Validation: `node --check app.js` and `node scripts\validate-role-model.js` passed.

## 2026-05-24 - T10 depletion race before T9 collapse

- Reviewed the follow-up hypothesis for brute-heavy large battles:
  - When both sides have enough T9 brute/direct firepower, the battle often turns on which side loses its T10 brute front first.
  - Once T10 brute disappears, T9 brute becomes the front row and can collapse quickly, because T9 brute range is short and it is no longer protected by the T10 layer.
  - If there were no time limit, the side whose T10 runs out first would usually lose in this pattern.
- Simulator update:
  - Adds a T10 depletion-race profile for matches where both sides have meaningful T10 brute shields and 90k+ T9 direct firepower.
  - Compares each side's T10 endurance against the opponent's T9/direct/T10-breaking pressure.
  - Adds a post-T10-collapse T9 risk check so the side that loses T10 first is not overvalued just because it still has many T9 brute soldiers on paper.
  - Prediction reasons now show `T10持続力` and `T10消滅後のT9崩壊リスク` when this pattern is active.

## 2026-05-24 - Time-limit cap for large T10 mirrors

- Refined the T10 depletion-race rule:
  - In matches where both sides have large T10 brute shields and large T9 brute/direct firepower, the fight is very likely to end by time limit before a full post-T10 collapse plays out.
  - The simulator now treats this as `T10多量で時間切れ寄り`.
  - In this pattern, a small T10 endurance edge no longer pushes the winner too hard; the edge must be larger before the T10 depletion race affects win probability strongly.
  - Power-loss prediction still uses the T10-front spend model, because both sides can keep many non-front soldiers alive when brute range is short.

## 2026-05-24 - Time-limit winner uses predicted power loss

- Refined large T10 mirror prediction after user clarified the actual win condition:
  - If both sides still have survivors when time expires, the side with the larger displayed power loss loses.
  - Therefore T10 endurance alone should not decide the winner when both armies are likely to survive.
- Simulator update:
  - In `T10多量で時間切れ寄り` matches, the simulator now calculates pre-battle power-loss estimates before finalizing probability.
  - If both sides are likely to survive, the lower predicted power-loss side is favored.
  - A large power-loss gap can flip the prediction even if the other side has the larger T10 brute shield.
  - Prediction reasons now state that time-limit mirrors use predicted power loss when both sides survive.

## 2026-05-24 - Strong T10 endurance can preserve winner T10

- Reviewed the `faruk28` vs `Northtown` result:
  - `faruk28` won with power loss `-1,778,896`.
  - `Northtown` lost with power loss `-2,437,055`.
  - Both sides survived, so the lower power-loss side won.
  - `faruk28` T10 row: `229,098` initial, `118,837` dead, `110,261` survived.
  - `Northtown` T10 brute row: `120,000` initial, `120,000` dead, `0` survived.
  - `Northtown` T9 brute row also took heavy spillover: `239,342` initial, `122,745` dead, `116,597` survived.
- Simulator update:
  - In large T10 mirror/time-limit patterns, a large T10 endurance edge now preserves part of the stronger side's T10 front instead of forcing near-full T10 spend.
  - The weaker side now loses all/most T10 and can spill roughly half of its T9 brute into deaths when its T10 layer collapses first.
  - This directly corrects the previous inversion where `faruk28` was predicted to have much higher power loss than `Northtown`.

## 2026-05-24 - T10 collapse is gradual, not fixed

- Refined the large T10 mirror casualty rule:
  - The weaker side no longer automatically treats T10 as fully spent as soon as the T10 endurance threshold is crossed.
  - T10 death rate and T9 spillover now scale gradually with the endurance disadvantage.
  - A moderate disadvantage can still leave some T10 alive at time limit.
  - A large disadvantage approaches the observed `Northtown` pattern: T10 nearly/all spent and heavy T9 brute spillover.
  - The stronger side also scales gradually: a larger endurance edge preserves more T10, while a smaller edge still spends more of the T10 front.

## 2026-06-07 - T9 beast stays covered while T10 brute remains

- Reviewed `MeTeHaNS8` vs `어미범` result from `ScreenRecording_06-07-2026 09-59-12_1.MP4`.
- Prediction direction was correct: `MeTeHaNS8` won and the opponent wiped.
- Actual power deltas:
  - `MeTeHaNS8`: `-731,408`, deaths `69,104`, survived `147,796`
  - `어미범`: `-1,925,014`, deaths `225,100`, survived `0`
- The opponent max-loss prediction matched, but the winner-side loss was under-predicted (`-401k..-602k` predicted vs `-731k` actual).
- Important death-order lesson from user review:
  - T9 beast stayed almost intact because T10 brute was still alive.
  - In this formation, T10 brute is the foremost line. T9 beast should not be treated as sharing the first casualty layer while T10 brute remains.
  - If both a brute line and beast line exist, the brute line appears to be consumed first; T9 beast should become exposed only after the T10 brute layer is mostly gone.
  - Winner-side T10 ranged, T9 cavalry, and T9 ranged still took losses, likely from opponent T9 cavalry/ranged attacks reaching past the front.
- Simulator update:
  - `deathOrderPrediction` now delays T9 beast exposure when the same side has a T10 brute front.
  - The change is intentionally narrow: T9 beast keeps its front/bruiser role when there is no T10 brute front, but is treated as a covered follow-up line when T10 brute is present.
  - Backline splash from enemy T9 cavalry/ranged is noted but not broadly modeled yet; needs more result samples before changing winner-side death-rate distribution.

## 2026-06-07 - Low-boost small T10 beast can fail into strong brute fronts

- User reported repeated results where adding only about `10k..20k` T10 beast did not behave like reliable rear firepower against high-boost T10/T9 brute fronts:
  - T10 beast often wiped.
  - Kill contribution was near zero, sometimes only around ten kills from a `10k` T10 beast row.
  - This happened even though the row should theoretically sit behind a large T10/T9 brute mass.
- User clarified this should not mean small T10 beast is always ineffective:
  - Low-boost T10 beast is especially poor against high-boost brute-heavy fronts.
  - Against mixed cavalry/ranged/brute/beast compositions, even lower-boost T10 beast may still find useful targets and contribute.
- Current interpretation:
  - Small, low-boost T10 beast rows should not be treated as stable anti-T10-brute firepower into thick, high-buff brute fronts.
  - Possible causes include low beast buffs vs high brute buffs, brute counter/retaliation skills, targeting rules for beast vertical rows, or the row being removed before it gets enough attack cycles.
  - The important prediction rule is practical: `10k..20k` low-boost T10 beast can be "all loss, almost no work" when the opponent's main mass is high-boost brute.
- Simulator update:
  - Adds a narrow reliability penalty for small, low-boost T10 beast rows.
  - Applies only when T10 beast soldiers are `<=20,000`, `<=8%` of total soldiers, and estimated beast attack/damage is low.
  - Reduces that row's effective attack, anti-T10-brute firepower, non-brute high-tier firepower, and fire-buff contribution.
  - Does not penalize larger T10 beast investment, so a true beast-heavy plan can still be evaluated as strong.

## 2026-06-07 - Non-brute T10/T9 fire must pass a buff matchup check

- User clarified an important general rule:
  - Do not treat T10/T9 ranged, cavalry, or beast firepower as automatically effective just because the tier is high or the attack can reach.
  - Whether cavalry/ranged/beast fire is an effective hit must always consider the boost matchup.
  - Compare the attacking family's attack/damage buffs against the target family's defense/HP/damage-reduction side.
- Prediction rule:
  - High-tier cavalry/ranged/beast can be valuable against mixed formations or lower-boost targets.
  - The same rows can be much less effective against high-boost T10/T9 brute fronts.
  - For predictions, describe these as conditional firepower rather than guaranteed breakthrough.
- Future simulator direction:
  - Add pairwise effective-hit ratios such as `attacker family attack/damage` divided by `target brute defense/HP`.
  - Use those ratios to scale T10-brute-front damage and backline splash.
  - Keep current troop-count and reach logic, but gate it by buff matchup instead of assuming reach equals impact.

## 2026-06-07 - Backline splash from reach fire

- Follow-up from `MeTeHaNS8` vs `어미범`:
  - `MeTeHaNS8` T10 brute survived (`20,061` left), so T9 beast remained almost untouched.
  - Even with T10 brute still alive, T10 ranged, T9 cavalry, and T9 ranged took meaningful deaths.
  - This indicates some opponent ranged/cavalry/reach fire lands behind the front while the front is still being spent.
- Simulator update:
  - `preBattleEstimate` now calculates a small `backlineSplashDeaths` pool from opponent non-brute high-tier reach share and this side's estimated T10 brute front spend.
  - `deathOrderPrediction` can distribute that splash separately after normal front-line deaths.
  - Splash targets T10/T9 ranged, T10/T9 cavalry, and T10 beast.
  - T9 beast is excluded from splash while T10 brute exists, preserving the observed protection of the T9 beast vertical row.
  - The model is intentionally gated by T10 front exposure so backline deaths stay small when the front is barely touched.

## 2026-06-07 - T10 brute shield is not brute firepower

- Reviewed the oral-result calibration for `ココ` vs `サブ34`.
- Prediction miss:
  - Pre-result estimate favored `ココ` because it over-valued `122k` T10 brute as a decisive shield advantage.
  - Actual result: `ココ` wiped, while `サブ34` had about `73k` survivors.
- User interpretation:
  - `ココ` had strong brute boosts, but almost all brute investment was T10 brute.
  - T10 brute is primarily a defensive/vertical shield, not the main damage layer.
  - Without T9/T8 brute firepower behind that boost, the high brute boost did not convert into enough kills.
  - `サブ34` won through high-boost cavalry fire: T10 cavalry and T9 cavalry were major kill contributors, with T10 beast also contributing.
- Simulator update:
  - Adds a narrow `cavalryBreakthroughProfile`.
  - It applies when the defender leans heavily on T10 brute shield, has little T9/T8 brute fire support, and the attacker has high cavalry fire reliance/pressure.
  - When active, the model can favor the cavalry-heavy attacker before generic shield-plan rules over-credit the T10 brute wall.
  - Casualty rates also increase loser wipe risk when the winner has this cavalry breakthrough, and increase winner trade damage if the loser has it.
  - Adds a narrow `t10MixedTradeProfile` for large four-family T10 armies.
  - This captures the opposite side of the same sample: `ココ` lost, but its T10 cavalry/ranged/beast mix still dealt heavy distributed damage before wiping.
  - When active, winner casualty caps/floors are raised so a cavalry-breakthrough winner can still lose a large part of its army.
- Prediction rule:
  - Do not equate "thick T10 brute" with "brute-side damage output."
  - Check whether the brute boost has actual T9/T8 brute fire rows to use it.
  - Against a T10-only brute shield, very high cavalry attack/damage with large T10/T9 cavalry counts can be the main battle-winning firepower.
  - If the losing side is a large T10 four-family mixed army, still expect heavy trade damage even when it is ultimately wiped.

## 2026-06-07 - Non-mirror fights can run to wipeout

- Follow-up on `Delitto` vs `Wanggg`:
  - The longer-fight loss distribution matched the actual result closely.
  - User clarified the reason was not simply "long battle time."
  - The battle had a meaningful damage/loss gap and was not a mass T10 brute mirror.
  - Because `Wanggg` did not have a large T10 brute front, the fight could proceed all the way to wipeout instead of timing out with both sides alive.
- Prediction rule:
  - Keep the time-limit caution for true T10/T9 brute mass mirrors.
  - In non-mirror cases where one side has only a very thin T10 brute layer and the opponent has T10 brute plus large T9 brute fire, a sufficient advantage can push the thin-T10 side to full wipeout.
  - Do not treat T7/T8/T9 brute plus T9 beast/ranged/cavalry layers as guaranteed time-limit survivors when the power-loss gap is large.
- Simulator update:
  - Adds a narrow `nonMirrorWipeoutProfile`.
  - It is disabled when the large T10 mirror time-limit profile is active.
  - It applies when the winner has at least moderate T10 brute, large T9 brute fire, a large T10 gap, and the loser has only a very small T10 brute share.
  - When active, loser death rate is pushed toward wipeout and the reason text reports a non-mirror wipeout pressure.
