# TypingForge

Typing tests in English and Hindi, built from the India articles people read most on Wikipedia. React and Vite, no server, no account.

## Run it

```
npm install
npm run dev
npm test
npm run build
```

## Articles

`public/articles` holds 200 articles for each language, each with five passages: one per level, from 18 to 150 words. The files are committed, so neither the site nor the deployment contacts Wikipedia.

To rebuild them, run `npm run build:articles` (add `en` or `hi` for one language). It:

1. Starts from the India topics in `scripts/india-topics.mjs`.
2. Ranks them by views on that language's own Wikipedia over the last 60 days.
3. Keeps the top 200 that yield a clean passage at every level. Passages use only characters on a normal keyboard; Hindi passages must also be typeable in Kruti Dev 010.

Wikipedia limits how fast it can be read, so a full rebuild takes a while. Responses are cached in `.corpus-cache`. Sources and licence: [public/ATTRIBUTION.md](public/ATTRIBUTION.md).

## How tests work

- **Shuffle** (New article): timed; another article is added if you reach the end. All 200 appear before any repeats.
- **Chosen article, own text or challenge**: ends when the text is typed or time runs out.
- Speed is correct characters divided by five, per minute. Errors are counted word by word, so one missed letter does not affect later words.
- There is no typing box. The test starts on the first key press.
- Switching to Hindi asks how you type: Kruti Dev 10 (Remington keys), Hinglish (the sound of each word in English letters, many spellings accepted) or a Hindi keyboard.

## Games

Kite fight, Station express and Super over live in `src/games`. Each works in English and in all three Hindi inputs, and keeps a best score per language. `?g=kites`, `?g=express` and `?g=cricket` open one directly.

## Ads

`src/lib/ads.js` is ready for Google AdSense. Add the publisher ID and slot IDs to switch it on; while they are blank, nothing is loaded. Slots exist after a finished test and at the foot of Articles, Results and Analytics, never on the test itself. AdSense also needs a privacy policy page, a consent message in some countries and an `ads.txt` file, which are not included yet.

## Share pictures

`src/lib/scene.js` draws the platform scene used on the site, the PNG poster and the animated GIF. Both pictures are made in the visitor's browser. Phones that allow it share the GIF as an attachment with a challenge message and link; on a computer the GIF is downloaded so it can be attached by hand.

## Deployment

Pushing to `main` tests, builds and deploys to GitHub Pages at [typingforge.forgesoft.in](https://typingforge.forgesoft.in/).

Results and settings are kept in the visitor's browser only.
