# Kim Woojeong (repo: studiowoojeong): 김우정 개인 사이트 (Archive / About / Contact)

Static site, no build: `index.html` (About/Contact copy lives here), `style.css`, `app.js`, `data.js`, `media/`.
Layout reference given by the user: studioloum.com (infinite draggable canvas, bottom dock that expands). Keep our own type, colour and copy; don't clone theirs.

- About is personal, not work: no Project section, career or job metrics here (user's request). 
- `data.js` (`window.WORKS`) and `media/` were generated from `../woojeongkim-archive` (folder arrays in its index.html): `-s.webp` 520px tiles, `-l.webp` 1500px detail, `.mp4` originals, `[name, w, h, isVideo]` per item. New archive content must be regenerated here; it does not sync by itself.
- Repo `woojeongkim-eng/studiowoojeong` (public), address https://kimwoojeong.vercel.app; site name is "Kim Woojeong", renamed 2026-12-28 from Studio Woojeong; the old studiowoojeong.vercel.app redirects (Vercel deploys on push to `main`).
- About copy is English, minimal and first person, reading as an introduction: 'What I do' (Plan content / Edit video / Create with AI), Based in Korea. The user dropped the 'Services' framing; don't bring it back. No contact in About (it has its own tab).
- Look chosen by the user: DM Mono everywhere, white background, long card-pile loading intro (30 cards, accelerating).
