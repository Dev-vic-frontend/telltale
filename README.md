# Telltale

**Every scam has a tell.** Paste a suspicious text, chat message or email, or upload a screenshot, and Telltale highlights the exact words that give a scam away, explains each one and tells you what to do next.

Live site: https://telltale-zeta.vercel.app (deploys automatically from `main`)

## What it does

- **Marks the evidence.** Suspicious words are highlighted in the message and numbered, and each one links to a plain explanation and an "Instead:" tip.
- **Names who it claims to be.** A bank, a delivery company or a family member, marked "Not verified" with what doesn't add up.
- **Matches known scam patterns.** A built-in library of ten common patterns, such as fake bank alerts, delivery fees, "Hi Mum" messages, investment and job scams.
- **Helps after the fact.** "Have you already responded?" gives recovery steps for clicking a link, paying, sharing a code or installing an app.
- **Quick check for calls and websites.** Three yes/no questions when there's no message to paste.
- **Reporting by country** and a ready-made message to share with family.
- **Light and dark mode**, remembered between visits.

It never calls a message safe: "No red flags found" means only that no common warning signs were found.

## How it works

1. **Pattern check, in the browser.** Rules for urgency, threats, requests for codes or money, prizes, risky links and lookalike senders run on the device.
2. **Personal details hidden.** Before any AI reading, phone numbers, the name part of email addresses, one-time codes and long account numbers are replaced with placeholders. People can preview exactly what will be sent.
3. **AI reading (optional).** When an AI connection is available, the message is read in context and its findings are merged with the pattern check. Each finding is tagged *Pattern check*, *AI reading* or *Both checks*.

On the live Vercel site the AI reading isn't connected yet, so results come from the pattern check and say so.

## Project

A single static page with no build step and no dependencies:

```
index.html     the whole app: markup, styles and script
vercel.json    clean URLs and security headers
```

Run it locally by opening `index.html` in a browser, or serve the folder with any static server.

Every push to `main` deploys to production automatically. To deploy by hand instead, use the Vercel CLI:

```
vercel deploy --prod
```

## Limits

Telltale gives an assessment of a message, not a guarantee that it's genuine, and isn't a substitute for your bank, the police or professional advice. It never opens links in a message. The examples on the page are made up.
