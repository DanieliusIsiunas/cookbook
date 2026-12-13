# Chef OS web

This Astro site renders the canonical recipe files from `../recipes`. It never stores a second copy of recipe data.

## Local development

```bash
cd web
npm install
npm run dev
```

The production build is published to GitHub Pages by `.github/workflows/deploy-pages.yml` whenever recipe or web files change.

Ingredient scaling is enabled only after a recipe records a numeric `servings` value. Draft recipes remain visible but carry an explicit warning.

The production build includes an offline snapshot. Network responses take precedence when available. Favourites, preparation checks, recent cooks, serving selection, progress and optional notes live in this browser only. Timers are visual and do not send background notifications.

Guided cooking uses ordered methods for trusted and testing recipes. Step labels and cue references in src/lib/cook.ts should be reviewed when changing method order. Scaling requires a reviewed conversion, currently 1 to 6 portions of tagliatelle. The quantity guard disables it if the source amounts change.
