#!/usr/bin/env node
// Usage: node tools/build-manifest.mjs <contentDir> [outFile]
import {readdirSync,statSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {join,extname,relative,sep} from 'node:path';
import {execSync} from 'node:child_process';
const dir=process.argv[2],out=process.argv[3]||join(dir,'manifest.json');
const WARN=25*2**20,FAIL=50*2**20,BAD=/[#?%\\:*"<>|]/;
if(!dir){console.error('Usage: build-manifest.mjs <contentDir> [outFile]');process.exit(2)}
const errors=[],warns=[],files=[],dirs=[],seen=new Set();
let dates=new Map();
try{
  const log=execSync('git -c core.quotepath=off log --diff-filter=A --name-only --format=@%as -- .',{cwd:dir,encoding:'utf8',maxBuffer:1<<28});
  const top=execSync('git rev-parse --show-prefix',{cwd:dir,encoding:'utf8'}).trim();
  let d='';for(const l of log.split('\n')){if(l.startsWith('@'))d=l.slice(1);else if(l)dates.set(l.slice(top.length),d)}
}catch{warns.push('No Git history found. Using file modified dates.')}
(function walk(d){
  for(const n of readdirSync(d)){
    if(n.startsWith('.')||n.startsWith('_')||n==='manifest.json')continue;
    const p=join(d,n),s=statSync(p),rel=relative(dir,p).split(sep).join('/');
    if(s.isDirectory()){if(BAD.test(rel))errors.push(`"${rel}" is a folder name with a character that isn't allowed (# ? % \\ : * " < > |). Rename it.`);else dirs.push(rel);walk(p);continue}
    if(BAD.test(rel)){errors.push(`"${rel}" contains a character that isn't allowed (# ? % \\ : * " < > |). Rename it.`);continue}
    const k=rel.toLowerCase();if(seen.has(k)){errors.push(`"${rel}" duplicates another file name (case ignored).`);continue}seen.add(k);
    if(rel.length>180)errors.push(`"${rel}" has a path longer than 180 characters. Shorten it.`);
    const added=dates.get(rel)||s.mtime.toISOString().slice(0,10);
    if(n.endsWith('.release.json')){
      const r=JSON.parse(readFileSync(p,'utf8'));
      files.push({path:rel.replace(/\.release\.json$/,''),name:r.name,size:r.size,type:extname(r.name||n.replace('.release.json','')).slice(1).toLowerCase()||'file',added,release:r.url});continue}
    if(s.size>FAIL)errors.push(`"${rel}" is ${(s.size/2**20).toFixed(0)} MB. Files over 50 MB must go in a GitHub Release. See docs/CONTRIBUTING.md.`);
    else if(s.size>WARN)warns.push(`"${rel}" is ${(s.size/2**20).toFixed(0)} MB. Consider a GitHub Release.`);
    const type0=extname(n).slice(1).toLowerCase(),stem=rel.replace(/\.[^./]+$/,'').toLowerCase();
    if(/^docx?$/.test(type0)){if(seen.has('doc:'+stem)){errors.push(`"${rel}" has the same name as another .doc/.docx in this folder. Keep only one (previews would clash).`);continue}seen.add('doc:'+stem)}
    const type=extname(n).slice(1).toLowerCase()||'file',e={path:rel,size:s.size,type,added},pv=join('_previews',rel.replace(/\.[^./]+$/,'')+'.pdf');
    if(/^docx?$/.test(type)&&existsSync(join(dir,pv)))e.preview=pv.split(sep).join('/');
    files.push(e);
  }
})(dir);
warns.forEach(w=>console.warn('WARN:',w));
if(errors.length){errors.forEach(e=>console.error('ERROR:',e));process.exit(1)}
files.sort((a,b)=>a.path.localeCompare(b.path));
dirs.sort((a,b)=>a.localeCompare(b));
writeFileSync(out,JSON.stringify({schema:1,generated:new Date().toISOString(),dirs,files}));
console.log(`Manifest written: ${files.length} files, ${dirs.length} folders -> ${out}`);
