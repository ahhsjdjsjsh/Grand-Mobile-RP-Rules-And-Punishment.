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


## Online AI assistant setup

The Android app includes an AI chat interface, but it needs a secure backend URL and an OpenAI API key before it can answer. Never put the OpenAI API key in the APK or in `app.js`.

1. Create a free Cloudflare account and create a **Worker**.
2. Copy `cloudflare-worker.js` from this repository into the Worker editor and deploy it.
3. In the Worker settings, add a secret named `OPENAI_API_KEY` containing your own OpenAI API key.
4. In the app, open **Connect AI server**, enter your Worker URL (for example `https://your-worker.your-subdomain.workers.dev`), and save it.
5. Ask a question in **AI Rulebook Assistant**. The app sends relevant excerpts from its own `rules.json` so answers stay grounded in the supplied rulebook.

The Worker uses OpenAI's Responses API and the `gpt-5.4-mini` model. API usage may incur charges on your OpenAI account. The app's original local search remains available offline.
