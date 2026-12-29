// One plain line for the failures a first-time user is likely to hit.
export function explain(e){
 const text=String(e?.message??e);
 if(/Executable doesn't exist/.test(text))return 'Chromium is not installed. Run: npx playwright install chromium';
 if(/Host system is missing dependencies/.test(text))return 'Chromium is missing system libraries. On Linux run: npx playwright install-deps chromium';
 if(e?.name==='TimeoutError')return 'A page took too long to load or capture. Simplify the input file and try again.';
 if(['ENOENT','EACCES','EPERM','EISDIR','ENOTDIR','EROFS','ENOSPC'].includes(e?.code))return `The report could not be written (${e.code}): ${e.path}`;
 return text.split('\n')[0];
}
