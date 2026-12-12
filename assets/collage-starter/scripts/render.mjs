import {readFileSync, existsSync} from "node:fs";
import {spawnSync} from "node:child_process";
import path from "node:path";
const data=JSON.parse(readFileSync("src/data.json", "utf8"));
const lang=process.argv[2];
if (!['ar','zh'].includes(lang)) throw new Error('Expected ar or zh');
if (data.status!=="ready") throw new Error('Draft: replace placeholders, validate the project and set status to ready before final render.');
const files=[data.presenter,...data.shots.flatMap(s=>[s.photo,...s.assets]),...data.footageWindows.map(w=>w.file),...data.emojiWindows.map(w=>w.file),data.music?.src,data.fonts?.ar,data.fonts?.zh].filter(Boolean);
if (!data.fonts?.[lang]) console.warn(`No bundled ${lang} font in data.fonts; falling back to system fonts is not portable.`);
for (const c of data.captions[lang] ?? []) for (const e of c.emphasis??[]) if (!c.text.includes(e)) throw new Error(`Caption emphasis "${e}" is not in: ${c.text}`);
if (!data.presenter || !data.shots.length || !data.captions[lang]?.length) throw new Error(`Presenter, shots and ${lang} captions are required.`);
for (const f of files) {
  const root=path.resolve('public');const resolved=path.resolve(root,f);
  if (!resolved.startsWith(root+path.sep) || !existsSync(resolved)) throw new Error('Missing or invalid asset: '+f);
}
const binary=path.resolve('node_modules/.bin', process.platform==='win32'?'remotion.cmd':'remotion');
const base=(data.outputName||'collage')+(lang==='zh'?'_中文':'');
if (/[<>:"/\\|?*\u0000-\u001f]/u.test(base)) throw new Error('Invalid outputName: '+base);
let output=`out/${base}.mp4`, n=2;
while (existsSync(output)) output=`out/${base}-v${n++}.mp4`;
const result=spawnSync(binary,['render',lang==='ar'?'CollageArabic':'CollageChinese',output,'--codec=h264','--crf=18'],{stdio:'inherit',shell:process.platform==='win32'});
if (result.error) throw result.error;
process.exit(result.status??1);
