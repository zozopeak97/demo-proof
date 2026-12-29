# Demo Proof · دليل المعاينة

Browser evidence for a page change: screenshots plus keyboard focus, reduced motion and sideways-scroll checks, in an English and Arabic report.

<p dir="rtl" lang="ar">دليل من المتصفح على تعديل صفحة: لقطات شاشة وفحوصات لتركيز الكيبورد وتقليل الحركة والتمرير الأفقي، في تقرير عربي وإنكليزي.</p>

## Try it

You need Node.js 22 or newer. Nothing is uploaded anywhere.

```sh
npm ci
npx playwright install chromium
node proof.mjs demo.html
```

Open `demo.html`. In the sample, "Before" fails two checks on purpose and "After" passes.

Check one page of your own:

```sh
node proof.mjs --after page.html --focus "a" --motion ".hero" --out page-check.html
```

`--focus` is the element the first Tab should reach. `--motion` is an element that must stay still when reduced motion is on. If the page links its own stylesheet, name it with `--after-style page.css`. Add `--before old.html` to compare two versions.

Save `{"focus":"a","motion":".hero"}` as `checks.json` to check several pages at once, then open `reports/index.html`:

```sh
node batch.mjs --settings checks.json --out-dir reports a.html b.html
```

## Details

Input files are local static HTML, 512 KB each. Scripts, downloads and network requests are blocked, so it cannot test JavaScript-driven interfaces. Focus means the target receives the first Tab and has a visible outline at both widths. `--next-focus` also checks a second Tab and Shift+Tab back. Exit code 1 means a check failed, 3 means the input could not be used. These are targeted checks, not a full accessibility audit.

## Tests

```sh
npm ci
npx playwright install chromium
npm test
```

Tested on Linux. No license has been chosen yet.

<div dir="rtl" lang="ar">

## التجربة

تحتاج Node.js 22 أو أحدث. لا يُرفع أي شيء.

```sh
npm ci
npx playwright install chromium
node proof.mjs demo.html
```

افتح `demo.html`. في المثال، نسخة "قبل" تفشل في فحصين عن قصد ونسخة "بعد" تنجح.

لفحص صفحة من عندك:

```sh
node proof.mjs --after page.html --focus "a" --motion ".hero" --out page-check.html
```

</div>
