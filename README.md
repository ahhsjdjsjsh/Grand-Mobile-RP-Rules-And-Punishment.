# Grand Mobile RP Rules And Punishment

Mobile-first installable rulebook with one global search across every category.

## Publish
The GitHub Actions workflow deploys the site to GitHub Pages on every push to `main`. In repository Settings → Pages, select **GitHub Actions** as the build and deployment source if GitHub asks.

## Add the complete rules
Edit `rules.json`. Each rule is an object:
```json
{"category":"GR","id":"GR 1.1","title":"Rule title","text":"Full exact rule text","punishment":"Exact punishment"}
```
Supported categories: GR, SC, GZ, LR, SO, SW, FE, OCG, BW, VAN, RP.
The app searches rule IDs, titles, complete text, categories and punishments globally. Search is local and works offline after first load.

**Content status:** The app interface and global search are committed. The full original rule text has not yet been inserted; it must be added verbatim so no rules or punishments are invented or changed.
