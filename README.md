# AgentX website

A static site: plain HTML, CSS and JavaScript with no build step. The 3D scenes are built in code with Three.js (included in `vendor/`), and all sound is generated live in the browser.

| Path | What it is |
| --- | --- |
| `index.html`, `style.css`, `404.html` | The page |
| `js/main.js` | Scrolling, the working examples, the form |
| `js/world.js` | The security camera and the six workplaces |
| `js/sound.js` | Music and effects |
| `assets/logo/` | The logo as SVG: wordmark and X mark, in black and white |
| `api/waitlist.js` | Sends pilot requests by email (Vercel only) |

## Run it locally

```bash
python3 -m http.server 8000
```

Open http://localhost:8000. The form needs Vercel, so locally it shows the email address instead.

## Deploy on Vercel (recommended)

1. Import this repository in Vercel. Framework: Other. Leave the build command empty.
2. Add these environment variables:
   - `RESEND_API_KEY`: from resend.com
   - `TEAM_EMAIL`: where pilot requests should arrive
   - `FROM_EMAIL`: a sender on a domain you verified in Resend
3. Add your domain under Settings, Domains, then create the CNAME record Vercel shows you.
4. Send yourself a test request through the form.

GitHub Pages also works, but the form cannot send there, so visitors see the email address instead.

If the site will not live at `agentx.fornextltd.com`, replace that address in `index.html`, `404.html`, `robots.txt` and `sitemap.xml`.
