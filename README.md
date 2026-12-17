# Telltale

**Every scam has a tell.** Paste a suspicious text, chat message or email, or upload a screenshot, and Telltale highlights the exact words that give a scam away, explains each one and tells you what to do next.

Live site: https://telltale-zeta.vercel.app (deploys automatically from `main`)

## What it does

- **Marks the evidence.** Suspicious words are highlighted in the message and numbered, and each one links to a plain explanation and an "Instead:" tip.
- **Names who it claims to be.** A bank, a delivery company or a family member, marked "Not verified" with what doesn't add up.
- **Checks how new a website is.** Looks up when the website in a message was registered and flags ones that are only days or weeks old.
- **Matches known scam patterns.** A built-in library of ten common patterns, such as fake bank alerts, delivery fees, "Hi Mum" messages, investment and job scams.
- **Helps after the fact.** "Have you already responded?" gives recovery steps for clicking a link, paying, sharing a code or installing an app.
- **Quick check for calls and websites.** Three yes/no questions when there's no message to paste.
- **Local help after a scam**: official places to report and get help in 31 countries, shown in the result and matched to what happened (opened a link, paid, shared a code, installed an app), with tap-to-call numbers. The country is guessed from the device's time zone and can be changed.
- **A ready-made report** to copy for the bank or police, and a message to share with family.
- **Light and dark mode**, remembered between visits.

It never calls a message safe: "No red flags found" means only that no common warning signs were found.

## How it works

1. **Pattern check, in the browser.** Rules for urgency, threats, requests for codes or money, prizes, risky links and lookalike senders run on the device.
2. **Personal details hidden.** Before any AI reading, phone numbers, the name part of email addresses, one-time codes and long account numbers are replaced with placeholders. People can preview exactly what will be sent.
3. **AI reading (optional).** When an AI connection is available, the message is read in context and its findings are merged with the pattern check. Each finding is tagged *Pattern check*, *AI reading* or *Both checks*.

4. **Website lookup.** `api/sites.js` asks the official domain registries (RDAP, free, no key) when each website was registered. Only the website name is sent, and the website is never opened. Some endings, such as `.us` and `.de`, don't share the date this way, so the result says it isn't available. The result is also given to the AI reading, so a brand's genuine, long-registered website isn't mistaken for a warning sign. This step runs on the live site only.

Inside claude.ai the page uses Claude directly. On the live website it calls its own server function, `api/check.js`, which sends the (already redacted) message or screenshot to Groq's free tier first (fast), and to Google Gemini's free tier if Groq is busy. If no AI answers within about 20 seconds, the page shows the pattern check instead. The function only runs Telltale's two fixed jobs, accepts calls only from the page itself and limits how often one visitor can check. If no key is set, the site falls back to the pattern check and says so.

## Project

A single static page with no build step and no dependencies:

```
index.html     the whole app: markup, styles and script
api/check.js   server function for the AI reading on Vercel
api/sites.js   server function for the website age lookup
package.json   marks the functions as an ES module (no dependencies)
vercel.json    clean URLs, security headers and the function's time limit
```

Run it locally by opening `index.html` in a browser (pattern check only), or run `vercel dev` to include the AI function.

The AI reading needs an environment variable in the Vercel project: `GROQ_API_KEY`, a free key from https://console.groq.com/keys, and optionally `GEMINI_API_KEY` from https://aistudio.google.com/apikey as a backup. Both free tiers have limits; when they run out, checks fall back to the pattern check and say so. Models can be changed with `GROQ_MODELS`, `GROQ_VISION_MODELS` and `GEMINI_MODELS`.

Every push to `main` deploys to production automatically. To deploy by hand instead, use the Vercel CLI:

```
vercel deploy --prod
```

## Limits

Telltale gives an assessment of a message, not a guarantee that it's genuine, and isn't a substitute for your bank, the police or professional advice. It never opens links in a message. The examples on the page are made up.
