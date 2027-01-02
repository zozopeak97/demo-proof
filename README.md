# Demo Proof · دليل المعاينة

Browser evidence for a page change: screenshots plus keyboard focus, reduced motion, sideways-scroll, text contrast and form label checks, in an English and Arabic report.

<p dir="rtl" lang="ar">دليل من المتصفح على تعديل صفحة: لقطات شاشة وفحوصات لتركيز الكيبورد وتقليل الحركة والتمرير الأفقي وتباين النص وعناوين حقول النموذج، في تقرير عربي وإنكليزي.</p>

![The sample report: before and after checks in English and Arabic](screenshot.png)

## Try it

You need Node.js 22 or newer. Nothing is uploaded anywhere.

```sh
npm ci
npx playwright install chromium
node proof.mjs demo.html
```

Open `demo.html`. A table at the top shows each check at desktop and phone width. A version with failed checks also has **Copy as bug report**: the screen width, what was expected and what happened, in English and Arabic. In the sample, "Before" fails two checks on purpose and "After" passes. Drag the slider, or use the arrow keys, to wipe between the two captures.

Check one page of your own:

```sh
node proof.mjs --after examples/page.html --focus "a" --motion ".hero" --out page-check.html
```

`--focus` is the element the first Tab should reach. `--motion` is an element that must stay still when reduced motion is on. If the page links its own stylesheet, name it with `--after-style page.css`. Add `--before old.html` to compare two versions.

Check several pages at once, then open `reports/index.html`:

```sh
node batch.mjs --settings examples/checks.json --out-dir reports examples/page.html examples/wide.html
```

The second example is too wide for a phone on purpose, so this run ends with exit code 1. Add `--attention-only` to list only the pages that failed or could not be checked. The totals still count every page.

## Details

Input files are local static HTML, 512 KB each. A report replaces an older Demo Proof report, but never one of your inputs or any other file. Scripts, downloads and network requests are blocked, so it cannot test JavaScript-driven interfaces. Text contrast follows WCAG AA (4.5:1, or 3:1 for large text), measured against solid background colours. Text over images, gradients or effects is counted as not measured, and if no text can be measured the check is left out with a warning. Text inside SVG and form fields is not measured. Form fields need words you can see, tied to them with a `<label>` or `aria-labelledby`. A placeholder, tooltip or hidden name does not count, which is stricter than screen readers require. A page with no fields gets no label result, and fields inside shadow DOM are not checked. Focus means the target receives the first Tab and has a visible outline at both widths. `--next-focus` also checks a second Tab and Shift+Tab back. Exit code 1 means a check failed, 3 means the input could not be used. These are targeted checks, not a full accessibility audit.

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

افتح `demo.html`. في المثال، نسخة "قبل" تفشل في فحصين عن قصد ونسخة "بعد" تنجح. اسحب المؤشر، أو استعمل الأسهم، لتقارن اللقطتين فوق بعض.

لفحص صفحة من عندك:

```sh
node proof.mjs --after examples/page.html --focus "a" --motion ".hero" --out page-check.html
```

لفحص عدة صفحات مرة واحدة، ثم افتح `reports/index.html`. الصفحة الثانية عريضة عن قصد، لذلك تنتهي التشغيلة برمز 1. أضف `--attention-only` لتظهر فقط الصفحات التي تحتاج انتباهًا:

```sh
node batch.mjs --settings examples/checks.json --out-dir reports examples/page.html examples/wide.html
```

</div>
