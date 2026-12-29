#!/usr/bin/env node
// legal-pages.mjs — write the legal and trust pages (privacy.html, terms.html, …).
//
//   node tools/legal-pages.mjs          writes the twelve pages at the repo's root
//   node tools/legal-pages.mjs --check  exits 1 if any page is not what its source makes
//
// Not a build step: the pages are committed, plain HTML, and served as they are.
// This only keeps their shared frame (the bar, the list of pages, the foot) the
// same on all twelve, in English and in Arabic. The words of each page are in
// design/legal/pages/en/<page>.html and design/legal/pages/ar/<page>.html: edit
// those, run this, commit both. design/legal/README.md says what the pages are,
// what is still a [PLACEHOLDER], and what the code must keep true.
//
// In the sources, [[COMPANY NAME]] becomes a marked placeholder on the page.
// Arabic mode (the app's own choice, localStorage 'suvat-lang' or ?lang=ar)
// shows the Arabic version of the page, right to left; the English text stays
// the one that applies (Terms, section 15). The pages' one script is js/legal.js,
// a file rather than inline, so the Content-Security-Policy allows it.

import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC = path.join(ROOT, 'design/legal/pages');

// slug, title, its name in the list, description — in English, then Arabic
export const PAGES = [
  ['legal', ['Legal and trust', 'Legal and trust', 'Every SUVAT policy in one place: privacy, terms, children, cookies, AI, accessibility, exam boards, security, schools and contact.'],
    ['الشؤون القانونية والثقة', 'الشؤون القانونية والثقة', 'كل سياسات سوفات في مكان واحد.']],
  ['terms', ['Terms of Service', 'Terms of Service', 'The agreement for using SUVAT: accounts, fair use, the AI and its limits, and your rights.'],
    ['شروط الخدمة', 'شروط الخدمة', 'الاتفاق على استخدام سوفات: الحسابات، والاستخدام العادل، والذكاء الاصطناعي وحدوده، وحقوقك.']],
  ['privacy', ['Privacy Policy', 'Privacy Policy', 'What SUVAT keeps, why, who handles it, for how long, and how to delete it.'],
    ['سياسة الخصوصية', 'سياسة الخصوصية', 'ما الذي تحفظه سوفات، ولماذا، ومن يتولاه، وإلى متى، وكيف تحذفه.']],
  ['children', ['Children and young people', 'Children', 'Your information on SUVAT, in plain words, for anyone under 18, with notes for parents.'],
    ['الأطفال واليافعون', 'الأطفال', 'معلوماتك على سوفات بكلمات بسيطة، لكل من هو دون الثامنة عشرة، مع ملاحظات للأهل.']],
  ['cookies', ['Cookies and storage', 'Cookies and storage', 'Every cookie and item of browser storage SUVAT uses, by name, with what it is for and how long it lasts.'],
    ['ملفات تعريف الارتباط والتخزين', 'ملفات الارتباط والتخزين', 'كل ملف تعريف ارتباط وكل عنصر تخزين في المتصفح تستخدمه سوفات، باسمه، والغرض منه، ومدة بقائه.']],
  ['acceptable-use', ['Acceptable Use Policy', 'Acceptable use', 'What is and is not allowed on SUVAT, and how to report a problem.'],
    ['سياسة الاستخدام المقبول', 'الاستخدام المقبول', 'ما المسموح وما غير المسموح على سوفات، وكيف تبلّغ عن مشكلة.']],
  ['ai', ['How the AI is used', 'How the AI is used', 'What the AI does and does not do, which companies run it, what is sent, and how to report a wrong answer.'],
    ['كيف نستخدم الذكاء الاصطناعي', 'كيف نستخدم الذكاء الاصطناعي', 'ما يفعله الذكاء الاصطناعي وما لا يفعله، والشركات التي تشغّله، وما يُرسل إليه، وكيف تبلّغ عن إجابة خاطئة.']],
  ['accessibility', ['Accessibility statement', 'Accessibility', 'How accessible SUVAT is, what does not work well yet, and how to tell us.'],
    ['بيان إمكانية الوصول', 'إمكانية الوصول', 'مدى سهولة استخدام سوفات للجميع، وما لا يعمل جيدًا بعد، وكيف تخبرنا.']],
  ['exam-boards', ['Exam boards and copyright', 'Exam boards and copyright', 'SUVAT is independent of the exam boards. How past-paper questions are used, and how to contact us about your material.'],
    ['مجالس الامتحانات وحقوق النشر', 'مجالس الامتحانات وحقوق النشر', 'سوفات مستقلة عن مجالس الامتحانات. كيف تُستخدم أسئلة الامتحانات السابقة، وكيف تراسلنا بشأن موادك.']],
  ['security', ['Security', 'Security', 'How to report a security weakness, our rules for good-faith testing, and how we protect SUVAT.'],
    ['الأمان', 'الأمان', 'كيف تبلّغ عن ثغرة أمنية، وقواعدنا للاختبار بحسن نية، وكيف نحمي سوفات.']],
  ['schools', ['For schools', 'For schools', 'A summary for teachers and data protection officers, and how to get a Data Processing Agreement.'],
    ['للمدارس', 'للمدارس', 'ملخص للمعلمين ولمسؤولي حماية البيانات، وكيف تحصل على اتفاقية معالجة البيانات.']],
  ['contact', ['Contact and company details', 'Contact', 'Who we are, and who to write to.'],
    ['التواصل وبيانات الشركة', 'تواصل معنا', 'من نحن، ولمن تكتب.']],
];

// a placeholder: marked on the page, plain inside an attribute, and left alone by the Arabic sweep
const ph = (s) => s.replace(/\[\[([^\]]+)\]\]/g, (_, x) => `<span class="ph" data-sweep-skip>[${x}]</span>`)
  .replace(/(href="mailto:)<span class="ph" data-sweep-skip>\[([^\]]+)\]<\/span>/g, '$1[$2]');
// in the Arabic version, what is meant to stay in Latin letters (a cookie's name, an email) is marked for the sweep
// (and a name or acronym in Latin letters is written <bdi>…</bdi>, which also keeps it whole in a right-to-left line)
const arMarks = (s) => s.replace(/<(code|bdi)>/g, '<$1 data-sweep-skip>').replace(/<a href="mailto:/g, '<a data-sweep-skip href="mailto:');
const indent = (s, n) => s.trim().split('\n').map((x) => (x ? ' '.repeat(n) + x : x)).join('\n');
// the English twin is hidden in Arabic mode, and the Arabic sweep (tools/verify/arabic-sweep.cjs) passes over it
const both = (en, ar) => `<span class="en-only" data-sweep-skip>${en}</span><span class="ar-only">${ar}</span>`;

const LOGO = `<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="lg-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F9A86A"/><stop offset=".55" stop-color="#E8722C"/><stop offset="1" stop-color="#B8461A"/></linearGradient></defs><rect x="1" y="1" width="46" height="46" rx="12.5" fill="url(#lg-g)"/><path d="M14.5 37C17 26 22 17.5 33 14.5" fill="none" stroke="#fff" stroke-width="4.4" stroke-linecap="round"/><circle cx="33.5" cy="14.5" r="5.2" fill="#fff"/></svg>`;
const ICON = `data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48'><defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='%23F9A86A'/><stop offset='.55' stop-color='%23E8722C'/><stop offset='1' stop-color='%23B8461A'/></linearGradient></defs><rect x='2' y='2' width='44' height='44' rx='12' fill='url(%23g)'/><path d='M14.5 37C17 26 22 17.5 33 14.5' fill='none' stroke='white' stroke-width='4.6' stroke-linecap='round'/><circle cx='33.5' cy='14.5' r='5.4' fill='white'/></svg>`;

function cards(lang) {
  const i = lang === 'ar' ? 2 : 1;
  return `<ul class="lg-cards">\n${PAGES.filter(([s]) => s !== 'legal').map((p) => `  <li><a href="./${p[0]}"><b>${p[i][0]}</b><span>${p[i][2]}</span></a></li>`).join('\n')}\n</ul>`;
}

function source(lang, slug) {
  const f = path.join(SRC, lang, `${slug}.html`);
  if (!fs.existsSync(f)) throw new Error(`missing ${path.relative(ROOT, f)}`);
  return fs.readFileSync(f, 'utf8').replace('{{CARDS}}', cards(lang));
}

export function page([slug, en, ar]) {
  const side = PAGES.map(([s, e, a]) => `      <li><a href="./${s}"${s === slug ? ' aria-current="page"' : ''}>${both(e[1], a[1])}</a></li>`).join('\n');
  return ph(`<!doctype html>
<!-- ${en[0]}: one of SUVAT's legal and trust pages. Written by tools/legal-pages.mjs
     from design/legal/pages/{en,ar}/${slug}.html: edit those, not this. A draft, to
     be reviewed by a solicitor before publishing; every [PLACEHOLDER] is listed
     in design/legal/README.md, with what the code must keep true. -->
<html lang="en" data-theme="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${en[0]} | SUVAT</title>
<meta name="description" content="${en[2]}">
<link rel="icon" href="${ICON}">
<meta name="suvat-title-ar" content="${ar[0]} | سوفات">
<script src="./js/legal.js"></script>
<link rel="stylesheet" href="./css/tokens.css">
<link rel="stylesheet" href="./css/legal.css">
</head>
<body>
<a class="lg-skip" href="#main">${both('Skip to the text', 'انتقل إلى النص')}</a>
<header class="lg-bar">
  <a class="lg-brand" href="./">${LOGO}<b>${both('SUVAT', 'سوفات')}</b></a>
  <nav aria-label="Site" data-label-ar="الموقع"><a href="./">${both('Open SUVAT', 'افتح سوفات')}</a><a href="./legal">${both('Legal and trust', 'الشؤون القانونية')}</a><a href="./contact">${both('Contact', 'تواصل معنا')}</a><a class="lg-lang" href="?lang=ar" hreflang="ar" lang="ar" data-sweep-skip>${both('العربية', 'English')}</a></nav>
</header>
<div class="lg-page">
  <nav class="lg-side" aria-label="Legal and trust pages" data-label-ar="الصفحات القانونية وصفحات الثقة">
    <p>${both('Legal and trust', 'الشؤون القانونية والثقة')}</p>
    <ul>
${side}
    </ul>
  </nav>
  <main class="lg-main" id="main">
    <div class="en-only" lang="en" data-sweep-skip>
      <p class="lg-kicker">Legal and trust</p>
      <h1 class="lg-title">${en[0]}</h1>
      <p class="lg-date">Last updated [[EFFECTIVE DATE]]</p>
${indent(source('en', slug), 6)}
    </div>
    <div class="ar-only" lang="ar">
      <p class="lg-kicker">الشؤون القانونية والثقة</p>
      <h1 class="lg-title">${ar[0]}</h1>
      <p class="lg-date">آخر تحديث [[EFFECTIVE DATE]]</p>
      <p class="lg-note">هذه ترجمة للتيسير. إن اختلفت عن النص الإنجليزي، فالنص الإنجليزي هو المعتمد.</p>
${indent(arMarks(source('ar', slug)), 6)}
    </div>
  </main>
</div>
<footer class="lg-foot">
  <div class="en-only" lang="en" data-sweep-skip>
    <p>© [[YEAR]] [[COMPANY NAME]]. Registered in England and Wales, company number [[COMPANY NUMBER]]. Registered office: [[REGISTERED OFFICE ADDRESS]].</p>
    <p>SUVAT is not affiliated with, endorsed by or sponsored by AQA, Pearson Edexcel, OCR, Cambridge International or WJEC. Their names and logos are trade marks of their owners. <a href="./exam-boards">Exam boards and copyright</a></p>
  </div>
  <div class="ar-only" lang="ar">
    <p>© [[YEAR]] [[COMPANY NAME]]. شركة مسجّلة في إنجلترا وويلز، رقمها [[COMPANY NUMBER]]، ومكتبها المسجّل: [[REGISTERED OFFICE ADDRESS]].</p>
    <p>سوفات لا ترتبط بأيٍّ من إيه كيو إيه أو بيرسون إدكسل أو أو سي آر أو كامبريدج الدولية أو دبليو جيه إي سي، ولا تحظى بتأييدها أو رعايتها. أسماؤها وشعاراتها علامات تجارية لأصحابها. <a href="./exam-boards">مجالس الامتحانات وحقوق النشر</a></p>
  </div>
</footer>
</body>
</html>
`);
}

const check = process.argv.includes('--check');
let stale = 0;
for (const p of PAGES) {
  const file = path.join(ROOT, `${p[0]}.html`);
  const html = page(p);
  if (check) { if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== html) { stale++; console.error(`stale: ${p[0]}.html`); } }
  else fs.writeFileSync(file, html);
}
if (check) { if (stale) { console.error('run: node tools/legal-pages.mjs'); process.exit(1); } console.log(`the ${PAGES.length} legal pages are up to date`); }
else console.log(`wrote ${PAGES.length} legal pages`);
