# Recovery

This project is recoverable from Git commits in this folder.

## Current Reliable Point

- Latest saved snapshot before adding this recovery helper: `a09246b Recover simulator state`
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

Watch mode intentionally tracks only the project files used by this simulator:

- `app.js`
- `index.html`
- `styles.css`
- `WORKLOG.md`
- `RECOVERY.md`
- `scripts/checkpoint.ps1`

Stop watch mode with `Ctrl+C`.
