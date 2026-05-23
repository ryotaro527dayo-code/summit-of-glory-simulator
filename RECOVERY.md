# Recovery

This project is recoverable from Git commits in this folder.

## Current Reliable Point

- Latest saved snapshot before adding this recovery helper: `a09246b Recover simulator state`
- Current uncommitted continuation: role-model integration in `app.js`, aggregate-only fallback scoring, role summary styles in `styles.css`, `scripts/validate-role-model.js`, and this note/worklog update.
- Main folder: `C:\Users\ryota\Documents\Codex\2026-04-28\bu-ki-i-i-te`
- Work log: `WORKLOG.md`

## If Codex Stops Responding Again

1. Open a new Codex chat.
2. Ask it to continue from:
   `C:\Users\ryota\Documents\Codex\2026-04-28\bu-ki-i-i-te`
3. Tell it to read:
   - `RECOVERY.md`
   - `WORKLOG.md`
   - `git log --oneline --decorate -5`
   - `git status --short`

## Manual Checkpoint

Run this from the project folder whenever you want a recovery point:

```powershell
.\scripts\checkpoint.ps1 -Message "Manual checkpoint"
```

## Watch Mode

For stronger protection during long sessions, this can auto-commit changed project files every 60 seconds:

```powershell
.\scripts\checkpoint.ps1 -Message "Autosave" -WatchSeconds 60
```

Watch mode intentionally tracks the project files used by this simulator:

- `app.js`
- `index.html`
- `styles.css`
- `WORKLOG.md`
- `RECOVERY.md`
- `samples`
- `scripts`

Stop watch mode with `Ctrl+C`.

## Required Prediction Output Contract

Read `samples/prediction-output-contract-2026-05-05.json` before giving future predictions.

When the user asks for prediction, especially with `予想情報だけで。結果情報と総合バフは除外。`, the response must always include both sides' power-delta prediction range and center value. This is mandatory, not optional.

Prediction must not use result-screen power deltas, kills, deaths, survivors, post-battle remaining rows, aggregate buff screens, or warrior comparison screens. Beast icon/name/Lv/stars and known beast rules may be used to estimate buffs.

## Beast Icon Inference Notes

- `samples/beast-icon-references.json` is intentionally ignored by git, but is used locally as the Codex-side icon reference list.
- 2026-05-11: Added `双冠竜` / `sokan-ryu` high-star icon from Ching Ong's first beast in `ScreenRecording_05-11-2026 19-23-01_1.MP4`.
- The saved crop is `samples/beast-icons/sokan-ryu/high/ching-ong-20260511.png`.
- If this icon appears and the name is not visible, use candidate `双冠竜`, then calculate it as 蛮兵攻撃 + 射兵攻撃 from visible Lv/stars. Growth is still provisional until a direct status screen is provided.

## 2026-05-11 Giganto King Dragon Icon Inference

- `samples/beast-icon-references.json` now includes `ギガント王竜` low-star references from XpdcJDT and ogeday videos.
- Use it as candidate `ギガント王竜` when the same blue low-star icon appears, then calculate buffs as `射兵攻撃 + 射兵防御` from visible Lv/stars.
- Rule is provisional but user-corrected: `ギガント王竜` is treated as the ranged version of `暴王レックス` until a direct status/skill screen is provided.
