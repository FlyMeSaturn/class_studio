import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { root, base, loadCatalog, visibleLessons } from './catalog.mjs';
import { createDownloadManifest, siteResourcePaths } from './downloads.mjs';
import { loadAnalytics } from './analytics.mjs';
const data=await loadCatalog();
const analytics=await loadAnalytics();
const downloads=await createDownloadManifest(data);
const downloadUrls=new Set(downloads.files.map(file=>file.url));
const dist=path.join(root,'dist');
const failures=[];
const publishedLessons=visibleLessons(data).filter(lesson=>lesson.status==='published');
const embeddedApps=new Set(publishedLessons.flatMap(lesson=> (lesson.webApps || []).filter(app=>app.id).map(app=>app.path)));
async function walk(dir){let result=[];for(const entry of await readdir(dir,{withFileTypes:true})){const p=path.join(dir,entry.name);result.push(...entry.isDirectory()?await walk(p):[p]);}return result;}
const all=await walk(dist);let bytes=0;
for(const file of all){bytes+=(await stat(file)).size;if(!file.endsWith('.html'))continue;
  const app=embeddedApps.has(path.relative(dist,file).replaceAll('\\','/'));
  const source=await readFile(file,'utf8');
  const html=app ? source.replace(/(<script\b[^>]*>)[\s\S]*?(<\/script\s*>)/gi,'$1$2') : source;
  if(app){
    if(!html.includes('lang="ko"')||!/<title>[^<]+<\/title>/i.test(html))failures.push(`${file}: 웹앱 언어 또는 제목 누락`);
  }else{
    const home=file===path.join(dist,'index.html');
    if((html.match(/class="floating-back"/g)||[]).length!==(home?0:1))failures.push(`${file}: 메인 외 페이지에는 고정 뒤로 가기가 하나 필요합니다.`);
    if(/class="back-link"|일부 수업과 전체 자료집은 자료를 준비하고 있습니다/.test(html))failures.push(`${file}: 제거한 목록 복귀 또는 준비 안내 문구가 남아 있습니다.`);
    if(!html.includes('lang="ko"')||!html.includes('<h1')||!html.includes('name="description"'))failures.push(`${file}: 언어·제목·설명 누락`);
    if(/data-share|class="hero-browse"/.test(html))failures.push(`${file}: 삭제한 주소 복사 또는 메인 바로가기 버튼이 남아 있습니다.`);
  }
  if(/notion\.com|OneDrive|C:\\Users|010-\d/.test(html))failures.push(`${file}: 비공개 출처 또는 로컬 정보 노출`);
  if(!path.relative(dist,file).replaceAll('\\','/').startsWith('files/')){
    const tags=(html.match(/data-analytics="ga4"/g)||[]).length;
    if(tags!==(analytics.measurementId?1:0))failures.push(`${file}: 방문 통계 태그는 설정에 맞게 한 번만 포함해야 합니다.`);
    if(analytics.measurementId&&!html.includes(`data-measurement-id="${analytics.measurementId}"`))failures.push(`${file}: 방문 통계 측정 ID가 다릅니다.`);
    if(analytics.measurementId&&file!==path.join(dist,'index.html')&&!html.includes(`${base}privacy/`))failures.push(`${file}: 방문 통계 및 개인정보 안내 링크가 필요합니다.`);
  }
  if(!app)for(const [anchor] of html.matchAll(/<a\b[^>]*\sdownload(?:[\s=>])[^>]*>/g)){
    const url=anchor.match(/\bhref="([^"]+)"/)?.[1];
    if(!downloadUrls.has(url))failures.push(`${file}: 릴리즈에 연결되지 않은 다운로드 ${url}`);
  }
  for(const [,value] of html.matchAll(/(?:href|src)="([^"]+)"/g)){
    if(value.startsWith('#')||/^(https:|mailto:)/.test(value)||(app&&value.startsWith('data:')))continue;
    if(!value.startsWith(base)){failures.push(`${file}: 하위 경로 오류 ${value}`);continue;}
    const target=path.join(dist,decodeURIComponent(value.slice(base.length).split(/[?#]/)[0]));
    try{const s=await stat(target);if(s.isDirectory())await stat(path.join(target,'index.html'));}catch{failures.push(`${file}: 없는 내부 링크 ${value}`);}
  }
}
const allowed=new Set([...visibleLessons(data),...data.collections].filter(x=>x.status==='published').flatMap(item=>siteResourcePaths(item,downloads)));
for(const file of all){const rel=path.relative(dist,file).replaceAll('\\','/');if(rel.startsWith('files/')&&!allowed.has(rel))failures.push(`등록되지 않은 공개 파일: ${rel}`);}
if(bytes>950*1024*1024)failures.push('게시 사이트가 950 MB를 초과합니다.');
if(failures.length){console.error(failures.join('\n'));process.exit(1);}
console.log(`PASS: catalog, ${all.filter(f=>f.endsWith('.html')).length} HTML pages, internal asset/link paths, file allowlist; ${(bytes/1024/1024).toFixed(2)} MB.`);
