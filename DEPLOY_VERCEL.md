# Vercel deploy

This simulator is a static site. It can be deployed on Vercel's Hobby plan for personal/non-commercial use.

## Deploy from GitHub

1. Push this project to a GitHub repository.
2. Open Vercel and choose `Add New...` -> `Project`.
3. Import the GitHub repository.
4. Use these settings:
   - Framework Preset: `Other`
   - Build Command: leave empty
   - Output Directory: `.`
   - Install Command: leave default or empty
5. Deploy.

## Deploy from the Vercel CLI

```powershell
npm i -g vercel
vercel login
vercel --prod
```

When prompted:

- Set up and deploy: `Y`
- Framework: `Other`
- Build Command: leave empty
- Output Directory: `.`

## Notes

- The page uses `index.html`, `app.js`, `styles.css`, `i18n.js`, and JSON files in `samples/`.
- The simulator does not need a backend server on Vercel.
- OCR remains a helper feature. The main prediction form and sample-data simulator work as static files.
