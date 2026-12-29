# SUVAT's legal and trust pages

> **Every page here is a DRAFT, to be reviewed by a solicitor before publishing.
> None of it is legal advice.** The pages were written on 29 December 2026 from
> the code as it stood that day, and say only what the code does. Where the code
> and a sensible policy disagree, the gap is listed below rather than papered over.

## The pages

| Page | Source (English / Arabic) | Status |
|---|---|---|
| `legal.html`: Legal and trust, an index of the rest | `pages/{en,ar}/legal.html` | Draft, to be reviewed by a solicitor before publishing |
| `terms.html`: Terms of Service | `pages/{en,ar}/terms.html` | Draft, to be reviewed by a solicitor before publishing |
| `privacy.html`: Privacy Policy (UK GDPR, DPA 2018, PECR) | `pages/{en,ar}/privacy.html` | Draft, to be reviewed by a solicitor before publishing |
| `children.html`: Children and young people (ICO Children's Code), plain words | `pages/{en,ar}/children.html` | Draft, to be reviewed by a solicitor before publishing |
| `cookies.html`: Cookies and storage, every key by name | `pages/{en,ar}/cookies.html` | Draft, to be reviewed by a solicitor before publishing |
| `acceptable-use.html`: Acceptable Use Policy | `pages/{en,ar}/acceptable-use.html` | Draft, to be reviewed by a solicitor before publishing |
| `ai.html`: How the AI is used (AI transparency) | `pages/{en,ar}/ai.html` | Draft, to be reviewed by a solicitor before publishing |
| `accessibility.html`: Accessibility statement | `pages/{en,ar}/accessibility.html` | Draft, to be reviewed by a solicitor before publishing |
| `exam-boards.html`: Exam boards and copyright, non-affiliation, takedown | `pages/{en,ar}/exam-boards.html` | Draft, to be reviewed by a solicitor before publishing |
| `security.html`: Security and responsible disclosure (links `/.well-known/security.txt`) | `pages/{en,ar}/security.html` | Draft, to be reviewed by a solicitor before publishing |
| `schools.html`: For schools, a summary for teachers and DPOs | `pages/{en,ar}/schools.html` | Draft, to be reviewed by a solicitor before publishing |
| `contact.html`: Contact and company details | `pages/{en,ar}/contact.html` | Draft, to be reviewed by a solicitor before publishing |
| `dpa-template.md`: Data Processing Agreement template (UK GDPR Art. 28), not published | this folder | Draft, to be reviewed by a solicitor before use |

The pages are linked from the landing's foot (`index.html`, `.lp-foot`: an About
and a Legal column, and the exam boards' notice under them), from the app's
sidebar foot (`.side-legal`: Privacy, Terms, Legal) and from the sign-in dialog
(Privacy, Terms).

### How they are made

Plain HTML at the repo's root, served as they are: no build step. Their shared
frame (the bar, the list of pages, the foot, the language switch) is written by
`node tools/legal-pages.mjs` from the sources in `pages/en/` and `pages/ar/`.
**Edit the sources, run the tool, commit both.** `node tools/legal-pages.mjs
--check` says whether the pages are up to date. Styles: `css/legal.css`, on the
app's tokens. The one script, `js/legal.js`, reads the app's theme, look and
language (it is a file, not inline, so the Content-Security-Policy allows it).

In the sources, `[[NAME]]` becomes a highlighted `[NAME]` on the page.

**Arabic.** Each page holds a whole Arabic version, shown in Arabic mode (the
app's own switch, or `?lang=ar`), right to left. Legal prose translated
fragment by fragment through `js/i18n/ar.js` reads badly around links and bold
words, so these pages carry their own Arabic instead; the old privacy page's
fragments were removed from `ar.js`. The Arabic says it is a translation for
convenience and that the English applies. If the Arabic is to be relied on, it
needs reviewing too, by an Arabic-speaking lawyer.

## Placeholders: what the company must fill in

Each one appears on the pages as a highlighted `[NAME]`. Fill them in the sources
(both languages), run the tool, and check that `grep -rn '\[\[' design/legal/pages`
finds nothing.

| Placeholder | What to put | Where |
|---|---|---|
| `[COMPANY NAME]` | The registered legal name of the company that runs SUVAT (for example “SUVAT Ltd”). | every page's foot; privacy, terms, contact, schools |
| `[COMPANY NUMBER]` | Its Companies House number. | foot; privacy, terms, contact |
| `[REGISTERED OFFICE ADDRESS]` | Its registered office address. | foot; privacy, terms, contact |
| `[ICO REGISTRATION NUMBER]` | The number from paying the ICO data protection fee (ico.org.uk/fee). A company processing personal data almost certainly needs to pay it. | privacy, contact, schools |
| `[VAT NUMBER, if registered]` | The VAT number, or delete the row. | contact |
| `[DOMAIN]` | The site's own domain, once it has one. | terms |
| `[support@DOMAIN]` | Help, wrong answers, complaints. | terms, AI, AUP, children, contact |
| `[privacy@DOMAIN]` | Data protection requests. Must be monitored: rights requests have a one-month legal deadline. | privacy, children, cookies, contact |
| `[schools@DOMAIN]` | Schools and partners. | schools, contact |
| `[accessibility@DOMAIN]` | Accessibility reports. | accessibility, contact |
| `[legal@DOMAIN]` | Copyright and takedown notices. | exam boards, contact |
| `[security@DOMAIN]` | Security reports. **Use the same address as `/.well-known/security.txt`**, which the security review wrote with `security@<domain>`. | security, contact |
| `[MINIMUM AGE]` | The minimum age for an account. **13 is the usual UK choice** (the age of digital consent for these services, UK GDPR Art. 8 and DPA 2018 s.9), and the old privacy page said 13. But read gap 1 first. | privacy, terms, children, AUP, schools, DPA |
| `[EFFECTIVE DATE]` | The date the pages are published (and each later change). | every page |
| `[YEAR]` | The copyright year. | every page's foot |
| `[DATABASE REGION]` | Where the D1 database `suvat-accounts` actually is: Cloudflare dashboard → D1 → suvat-accounts. The old privacy page said “in Europe”; nothing in the code confirms it (gap 7). | privacy, DPA |
| `[TRANSFER SAFEGUARDS — confirm per provider]` | For Cloudflare, Google and GitHub: whether each is certified to the UK Extension to the EU–US Data Privacy Framework, or which IDTA / Addendum applies. Then replace the sentence with the confirmed list. | privacy, DPA Annex 3 |
| `[DATA PROTECTION LEAD — name, if any]` | Who handles data protection, or delete the sentence. A DPO is probably not legally required at this size. | privacy |
| `[EMAIL RETENTION PERIOD]` | How long support emails are kept (for example 24 months). | privacy |
| `[SUPPORT REPLY TIME]` | For example “5 working days”. | contact |
| `[ACCESSIBILITY REPLY TIME]` | For example “5 working days”. | accessibility |
| `[SECURITY ACKNOWLEDGEMENT TIME]` | The security review's own page promised a reply “within five working days”: confirm it. | security |
| `[TAKEDOWN ACKNOWLEDGEMENT TIME]` | For example “2 working days”. | exam boards |
| `[NOTICE PERIOD FOR CLOSURE]` | Notice before closing SUVAT or a feature that keeps data (for example 30 days). | terms |
| `[NOTICE PERIOD FOR CHANGES]` | Notice before significant changes to the terms (for example 30 days). | terms |
| `[BUSINESS LIABILITY CAP]` | The cap for organisations using SUVAT with no separate agreement (for example £100). A solicitor should set this. | terms |
| DPA only | `[CUSTOMER NAME]`, `[CUSTOMER ADDRESS]`, `[DATE]`, `[DATE OF MAIN AGREEMENT]`, `[SUB-PROCESSOR NOTICE PERIOD]`, `[X]` working days, `[BREACH NOTICE PERIOD]`, `[DELETION PERIOD]`, `[ACCESS POLICY]`, `[INCIDENT RESPONSE PROCEDURE]`. | `dpa-template.md` |

## Compliance gaps found

Listed most serious first. The pages describe the code **as it is**; these are
where what it is falls short. None of them was changed in the code, unless it
says so.

1. **Google's Gemini API terms do not allow SUVAT's use of it.** The Gemini API
   Additional Terms (effective 23 March 2026) say that users must be 18 or over,
   and that the API may not be used in a service “directed towards or likely to
   be accessed by individuals under the age of 18”. SUVAT's users are mostly
   16–18. The same terms allow **only Paid Services** when making the API
   available to users in the UK, EEA or Switzerland, and SUVAT uses the free tier
   (`worker/`, the 20-a-day limits). On the free tier Google may use what is sent
   to improve its products, and humans may read it; the pages say so, because it
   is true today. **Before publishing:** move every Gemini call (reading, Search,
   explanations, drawings) to a service whose terms allow under-18 users. That
   could be Gemini through Vertex AI on Google Cloud, or only Cloudflare's own
   models; check that service's terms on this point first. Then rewrite
   privacy §2.3, §4 and §6 and the AI page's “Which AI” section. This is a
   decision for the company, with its solicitor.
2. **No minimum-age check on sign-in.** Anyone with a Google account can make an
   SUVAT account, including under-13s with supervised (Family Link) or school
   (Workspace for Education) accounts. Once `[MINIMUM AGE]` is decided, add a line
   to the sign-in dialog (`index.html`, `#acct-out`), such as “Accounts are for
   people aged 13 and over”, or a tick-box confirming age. It is not built here
   because the age is the company's to decide.
3. **No Data Protection Impact Assessment.** The ICO's Children's Code (standard
   2) expects one for an online service likely to be accessed by children, and
   the processing of children's data by AI makes one advisable anyway. Write one
   before publishing. This README, the privacy page and the DPA's annexes are
   most of its raw material.
4. **The exam boards' logos.** The landing shows the AQA, Pearson Edexcel, OCR,
   Cambridge and WJEC logos, taken from Wikipedia (`assets/landing/boards/SOURCES.md`).
   They are registered trade marks, and a logo strip reads as endorsement far
   more than a plain name does. The notice now under the landing's foot reduces
   the risk but does not license the logos. Safer: show the boards' names in
   plain text, or ask the boards for permission. Ask the solicitor before showing
   SUVAT to a partner.
5. **Expired sessions and unused sign-in codes are never deleted** (`sessions`,
   `login_tokens` in `site/src/index.js`); and deleting an account leaves any
   sign-in code or link record naming its email. **The security review's branch
   (`claude/security-audit-58e842`) fixes both.** It was not yet on `redesign` when
   these pages were written. Until it lands, the privacy page's “deleted after
   they run out” is not yet true.
6. **The drawing limit's IP hash can be reversed.** `worker/src/draw.js` hashes
   `day:IP` with SHA-256 and no secret, so anyone holding the table could recover
   an address by trying every IPv4 address. The privacy page therefore calls it
   personal information in a protected form, not anonymous. Fix: add a secret (a
   Worker secret) to the hash.
7. **Where the database is.** D1 puts a database near whoever created it unless a
   jurisdiction was set at creation, and a jurisdiction cannot be added later. The
   old privacy page's “in Europe” is unconfirmed. See `[DATABASE REGION]`.
8. **The per-address limit on the reader may be off for the web.** `worker/wrangler.toml`
   binds `NATIVE_RATE_KV` but not `RATE_KV`, which `rateLimit()` needs for web
   requests (40 a day, 6 a minute, per address). Unless it is bound in the
   dashboard and kept on deploy, web requests have only the models' own daily
   limits. The pages say only that requests “may” be counted against an IP address.
9. **Fonts come from Google's servers** (`fonts.googleapis.com`, `fonts.gstatic.com`),
   which tells Google every visitor's IP address. This is disclosed. Self-hosting
   the fonts would remove a processor and simplify the CSP.
10. **No self-serve copy of account data** (the right to data portability). It
    works by email today. A “Download my data” button in the account panel
    would serve it directly.
11. **Accounts are kept until deleted, however long unused.** The pages say so.
    Consider deleting accounts after, say, two years without a sign-in, and say
    so in the privacy page.
12. **Wrong answers are reported by email only.** A report button beside an
    answer would make the AI page's “we read every report” easier to keep.
13. **Email sign-in (Resend)** is built but switched off. If it is switched on,
    the privacy page must describe `auth_sends` (email and IP kept for 24 hours),
    Resend must move from “not in use”, and a transfer safeguard must be confirmed.
14. **The live site.** `main` (suvatgraphingtool.github.io) still has the old
    privacy page and none of these pages, until `redesign` is merged into it.
15. A small one: the account dialog's delete warning says it deletes “every
    chat”, but it deletes the whiteboards too (`index.html`, `#acct-sure`).

Fixed in this change: the sign-in dialog's line about what is kept (it left out
the whiteboards), and it now links the Terms as well as Privacy.

## Keeping the pages true

The pages state these facts about the code. **Change one of them in the code,
and change the pages with it.**

| Fact | Where in the code | Pages |
|---|---|---|
| Sign-in through Google only; scopes `openid email profile` | `site/src/index.js` (`googleStart`), `site/wrangler.toml` (`MAIL_FROM` empty) | privacy, cookies, children, security |
| Account: id, email, name, Google `sub`, created | `site/schema.sql` (`users`) | privacy, children, schools, DPA |
| Sessions: 60 days, hashed, cookie `__Host-suvat_s`; OAuth cookie `__Host-suvat_o`, 10 minutes | `site/src/index.js` (`SESSION_DAYS`, `COOKIE`, `OAUTH`) | privacy, cookies, DPA |
| Chats: 300 an account on the server, 60 in a browser; photo previews 360 px | `site/src/index.js` (`CHATS_MAX`), `js/ai/chats.js` (`CHATS_MAX`, `thumbOf`) | privacy, cookies |
| Two whiteboards an account | `site/schema.sql` (`boards`), `js/board/boards.js` | privacy, children |
| Delete account: chats, boards, sessions, user, at once | `site/src/index.js` (`DELETE /api/account`) | privacy, children, terms |
| Reader: 2,000 characters, last 8 turns, one photo or PDF; no account sent | `worker/src/index.js` (`MAX_TEXT_CHARS`, `MAX_TURNS`) | privacy, AI |
| Model order: Cloudflare (Gemma) first, then Gemini; PDFs to Gemini; Search with Google Search | `worker/wrangler.toml` (`MODELS`), `worker/src/index.js` | privacy, AI, schools |
| Rate-limit counts by IP, 48 hours | `worker/src/index.js` (`rateLimit`, `expirationTtl: 172800`) | privacy |
| Drawings: name only to Gemini; IP hash, daily, kept 2 days | `worker/src/draw.js`, `site/schema.sql` (`draw_log`) | privacy |
| Typed questions remembered 14 days, 40 kept | `js/ai/memo.js` (`DAYS`, `KEEP`) | privacy, cookies |
| Every localStorage / sessionStorage key | `grep -rn "localStorage\|sessionStorage" js index.html` | cookies |
| Speech: the browser's own recognition | `js/ai/ask.js`, `js/board/voice.js` | privacy, accessibility |
| Third-party requests: Google Fonts only | `index.html`, `js/legal.js` | privacy, cookies |
| Hosts: Cloudflare (Workers, D1, KV, Workers AI), GitHub Pages | `site/wrangler.toml`, `worker/wrangler.toml`, `.github/workflows/pages.yml` | privacy, schools, DPA |

Facts from outside the code, checked on 29 December 2026: Gemini API Additional
Terms (effective 23 March 2026: unpaid-service data use and human review, 18+,
Paid Services only for UK/EEA/CH users, Search grounding kept 30 days);
Cloudflare Workers AI data usage (no training on customer content, not kept after
the request); Cloudflare D1 data location (near the creator unless a jurisdiction
is set at creation). Recheck them when the pages are reviewed.
