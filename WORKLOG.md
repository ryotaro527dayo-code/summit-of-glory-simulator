# Worklog

## Goal

Build a local 3v3 Savage Survival simulator that helps judge each 1v1 result from party composition, buffs, dinosaur buffs, skill details, actual dead soldiers, and displayed power changes.

## Current State

- Static app: `index.html`, `styles.css`, `app.js`.
- Git repository initialized in this folder.
- Initial snapshot commit: `91cd585 Initial simulator snapshot`.
- Current WIP adds:
  - `deadSoldiers` / "実死亡兵士数" input for each fighter.
  - Power metrics per fighter: battle-before power, current power, and power drop rate.
  - 1v1 win probability that penalizes larger power drop rates via `loss-weight`.
  - Unused `fields` array removed.
- Recovery patch in `new-chat-6` adds:
  - `displayPowerBefore` / "表示パワー 戦闘前" input for each fighter.
  - `displayPowerAfter` / "表示パワー 戦闘後" input for each fighter.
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
  - A1 `Ratnik` lost to B1 `준준`.
  - A1 total soldiers 120,499; kills 25,459; deaths 120,499; wounded 0; survived 0; displayed power movement -569,555.
  - B1 total soldiers 175,700; kills 120,499; deaths 25,459; wounded 0; survived 150,241; displayed power movement -97,680.
  - Added `displayPowerDelta` / "表示パワー変動" so report screens with only power movement can be entered directly.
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
  - Added A1 dinosaurs from `ScreenRecording_04-28-2026 18-35-57_1.MP4`: ヤングレックス Lv56 4-star, 黄棘レックス Lv45 3-star, 暴王レックス Lv41 2-star.
  - Added B1 dinosaurs from the same video: 怪力コング Lv80 5-star, 暗黒レックス Lv60 3-star, 暴王レックス Lv55 2-star.
  - Dinosaur combat stat bonuses and visible skill names/levels/effects are stored in `samples/battle-01.json`.
  - Follow-up review checked scrolled video frames and completed the long `死騎の復讐` descriptions; its cooldown is 3 turns.
- Unit reference videos:
  - Received four videos for unit/Tier baseline stats and skills.
  - Created `samples/unit-reference.json` to store unit-family sources and extracted entries.
  - Source mapping inferred so far: `19-00-23` = 蛮兵, `19-01-49` = 騎兵, `19-02-54` = 弓兵/射兵, `19-03-53` = 巨獣.
  - Initial partial extraction added for 蛮兵 T1 and T2; continue frame-by-frame for the remaining tiers and families.
  - Added 巨獣 T1-T10 reference entries from `19-03-53`. T1-T6 were verified from detail panels; T7-T10 were read from the unit screen, with speed/load/range/foodCost filled from the visible tier pattern and marked partial.
  - Rebuilt `samples/unit-reference.json` as clean UTF-8 Japanese JSON with all 40 unit tiers across 蛮兵/騎兵/射兵/巨獣. Every unit now has power, attack, defense, HP, speed, load, range, and food cost; remaining `partial` marks mean skill effect text or lower stats were inferred rather than directly read.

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

- `node --check app.js` passes after the WIP changes and the recovery patch.
- `node --check app.js` passes after adding persistence, JSON import/export, and actual-result comparison.
- Selector consistency check found no missing required IDs/classes after the continuation patch.
- Playwright was not available in this environment.
- Chrome/Edge headless screenshot commands exited successfully but did not emit screenshot files, so visual verification still needs a normal browser check.
- Revisited the unit videos after the user confirmed the full skill effects were visible while scrolling. Filled the remaining skill-effect placeholders: 射兵の「貫通」は「一定の確率で複数列の目標を攻撃」、巨獣の「不屈」は「突撃巨獣の防御力UP」。
- Replaced the broad current-battle inactive-skill rule with side-specific trigger assumptions. A1 may not have triggered 身代わり, 熱狂, 貫通, and 隕石, while B1 may have triggered those effects; this is now stored in `samples/battle-01.json`.
- Added the visible A1/B1 battle-report warrior status buffs into `samples/battle-01.json` by troop family. Only the fully visible own-unit rows were structured; the enemy-warrior rows at the bottom of the screenshot remain incomplete.
- Added initial partial extractions for the two follow-up battle videos: slot 2 from `ScreenRecording_04-29-2026 10-18-34_1.MP4` and slot 3 from `ScreenRecording_04-29-2026 10-19-45_1.MP4`. Aggregate results, visible dinosaur summaries, and visible warrior-status buffs are stored; full scrolled unit rows still need cleanup.
- Continued follow-up extraction: filled full visible warrior-status buffs for slot 2, promoted visible slot 3 buffs from partial to structured, and added readable `unitBreakdownPartial` rows from the extracted detail frames. Slot 2 now has 17 readable rows for maldw and 2 for Altriga; slot 3 has 3 readable rows for 돌돌 and 9 for 킬방원.
- Completed the follow-up unit-row extraction from the two 2026-04-29 videos. Slot 2 now has complete unit rows for maldw and Altriga, and slot 3 has complete unit rows for 돌돌 and 킬방원; all row totals match each battle summary for soldiers, kills, deaths, wounded, and survived.
- Reworked the browser app into a first-pass calibrated battle simulator. It now loads `samples/battle-01.json` and `samples/unit-reference.json`, scores each side from unit rows, warrior buffs, dinosaur visible combat, and observed casualty weighting, then reports per-match and 3-match predicted outcomes. Verified the app via the local Node server at `http://127.0.0.1:8017/` and an Edge headless screenshot.
- Added three same-setup repeat result videos from 2026-04-29:
  - Slot 4 repeats slot 1: A1 Ratnik lost to B1, with B1 deaths increasing from 25,459 to 28,600 and survived soldiers dropping to 147,100.
  - Slot 5 repeats slot 2: A2 maldw lost to B2 Altriga, with B2 deaths 19,958 and survived soldiers 149,542.
  - Slot 6 repeats slot 3: A3 won again against B3, with A3 deaths 53,697 and survived soldiers 129,567.
  - The simulator now resolves `sameSetupAsSlot` entries by inheriting unit rows, warrior buffs, and dinosaur data from the original slot while using the repeat video's summary result values. The 3-match series calculation stays on the original slots, while model accuracy and match cards use all six samples.
- Added the survival-priority winner rule from the 2026-04-29 21:05 and 21:21 reports: if exactly one side has zero surviving warriors, that side is predicted to lose even when its displayed power drop is smaller. If both sides have survivors, or both sides reach zero survivors, the simulator falls back to the existing score/probability comparison.
- Received the first 2026-04-30 same-condition three-match videos and stored their aggregate results in `samples/repeat-results-2026-04-30.json`. The set includes A2B2 `maldw` vs `준준` with both sides surviving and the smaller power drop winning, A1B1 `Ratnik` vs `Altriga` with Ratnik at zero survivors, and A3B3 `돌돌` vs `킬방원` with B at zero survivors.
