# AgentX website

Plain HTML, CSS and JavaScript. There is no build step.

| File | What it is |
|---|---|
| `index.html` | All the words on the page |
| `style.css` | The look |
| `js/main.js` | Scroll story, demos, film playback, form |
| `js/corridor.js` | The 3D walk through the six checks (Three.js, in `vendor/`) |
| `js/sound.js` | Music and effects, generated live in the browser. No audio files |
| `api/waitlist.js` | Emails pilot requests to you (Vercel only) |

Preview it: `python3 -m http.server 8080`, then open http://localhost:8080

## Deploy on Vercel (recommended, the form works)

1. Import this repository in Vercel. Framework preset: **Other**. No build command.
2. Add the environment variables `RESEND_API_KEY`, `TEAM_EMAIL`, and `FROM_EMAIL` (a sender verified in Resend).
3. Settings → Domains → add the subdomain, then create the DNS record Vercel shows you.

## Deploy on GitHub Pages

Works too, but Pages cannot run `api/waitlist.js`. The form then shows visitors your email address instead.
Set the domain in Settings → Pages.

## Changing the domain

It is written in `index.html`, `404.html`, `robots.txt` and `sitemap.xml`. Search for `agentx.fornextltd.com`.

## Keeping the claims true

Product claims follow `docs/ship-readiness.md` in the `agentx-sdk` repository. Update both together.
