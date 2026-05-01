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
