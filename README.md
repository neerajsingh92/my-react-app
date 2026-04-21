# my-react-app — CI/CD Demo

A React app wired to a full AWS CI/CD pipeline:

**GitHub → CodeCommit → CodePipeline → CodeBuild → S3 → CloudFront**

## Quick Start

### 1. Provision AWS resources (run once)
```bash
aws configure   # set your region to ap-south-1
bash aws-setup.sh
```

### 2. Add GitHub Secrets
Go to your repo → **Settings → Secrets → Actions** and add:
- `AWS_ACCESS_KEY_ID`
- `AWS_SECRET_ACCESS_KEY`

### 3. Push to trigger the pipeline
```bash
git add .
git commit -m "feat: initial deploy"
git push origin main
```

The GitHub Action syncs to CodeCommit → CodePipeline auto-triggers → CodeBuild runs `npm run build` → deploys to S3 → invalidates CloudFront.

## Changing colors to test the pipeline

Edit `src/App.jsx` and change these constants:
```js
const HERO_BG_COLOR   = "#E6F1FB";   // ← change me
const HERO_TEXT_COLOR = "#042C53";   // ← change me
const ACCENT_COLOR    = "#185FA5";   // ← change me
```

Then:
```bash
git add src/App.jsx
git commit -m "chore: update brand colors"
git push
```

Watch the pipeline run in **AWS Console → CodePipeline → my-react-app-pipeline**.

## Project structure
```
my-react-app/
├── .github/workflows/sync-to-codecommit.yml  # GitHub Action: mirror to CodeCommit
├── buildspec.yml                               # CodeBuild: npm ci → build → S3 sync
├── aws-setup.sh                                # One-time AWS provisioning script
├── src/
│   ├── App.jsx      ← edit colors here
│   ├── App.css
│   └── index.js
└── public/
    └── index.html
```

## Pipeline stages
| Stage | Service | What happens |
|-------|---------|-------------|
| Push  | GitHub  | `git push` triggers GitHub Action |
| Sync  | GitHub Actions | Mirrors repo to CodeCommit |
| Source | CodeCommit | Pipeline detects new commit |
| Build | CodeBuild | `npm ci` → `npm run build` |
| Deploy | S3 | Uploads `build/` folder |
| CDN | CloudFront | Invalidates cache (`/*`) |
