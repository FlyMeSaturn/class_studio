import { mkdir, writeFile, copyFile, rm, readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { root, publicRoot, base, origin, esc, href, sizeLabel, loadCatalog, visibleLessons } from './catalog.mjs';
import { createDownloadManifest, siteResourcePaths } from './downloads.mjs';
import { loadAnalytics, analyticsTag } from './analytics.mjs';

const data = await loadCatalog();
const analytics = await loadAnalytics();
const analyticsMarkup = analyticsTag(analytics);
const downloads = await createDownloadManifest(data);
const downloadUrls = new Map(downloads.files.map(file => [file.path, file.url]));
const downloadHref = file => {
  const url = downloadUrls.get(file);
  if (!url) throw new Error(`릴리즈에 없는 다운로드 파일: ${file}`);
  return url;
};
const lessons = visibleLessons(data);
const assetVersions = Object.fromEntries(await Promise.all(['style.css', 'common.js', 'favicon.svg'].map(async name => [name, createHash('sha256').update(await readFile(path.join(publicRoot, 'assets', name))).digest('hex').slice(0, 10)])));
const versionedAsset = name => `${href(`assets/${name}`)}?v=${assetVersions[name]}`;
const navigationVersion = createHash('sha256').update(await readFile(new URL(import.meta.url))).update(JSON.stringify(data)).update(downloads.tag).update(JSON.stringify(analytics)).update(JSON.stringify(assetVersions)).digest('hex').slice(0, 12);
const dist = path.join(root, 'dist');
// Replace generated output only. The local source-material folder is never copied.
if (dist !== path.join(root, 'dist')) throw new Error('Invalid output directory');
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

const arrow = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>';
const backArrow = '<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M20 12H5m6-6-6 6 6 6"/></svg>';
const download = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/></svg>';
const linkIcon = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.1 0l3-3a5 5 0 0 0-7.1-7.1l-1.7 1.7M14 11a5 5 0 0 0-7.1 0l-3 3a5 5 0 0 0 7.1 7.1l1.7-1.7"/></svg>';
const playIcon = '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M8 4.8v14.4L20 12z"/></svg>';
const documentIcon = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h8l4 4v13H6zM13 3v5h5M9 12h6m-6 4h6"/></svg>';
const presentationIcon = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="13" rx="1.5"/><path d="M8 21h8m-4-4v4M7 13V9m5 4V7m5 6v-3"/></svg>';
const albumIcon = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4h13a1 1 0 0 1 1 1v12"/><rect x="3" y="8" width="14" height="12" rx="1.5"/><path d="m3 17 4-4 3 3 2-2 5 5"/><circle cx="13" cy="11" r="1"/></svg>';
const chainIcon = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m10 13 4-4m-6 6-1 1a3 3 0 0 0 4 4l4-4a3 3 0 0 0 0-4m-2-3 1-1a3 3 0 1 0-4-4L6 8a3 3 0 0 0 0 4" transform="translate(1 0)"/></svg>';
const htmlIcon = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 8h18m-12 3-2.5 2.5L9 16m6-5 2.5 2.5L15 16m-2-5-2 5"/></svg>';
const resourceIcons = { PPTX: presentationIcon, HTML: htmlIcon, photo: albumIcon, link: chainIcon, video: playIcon };
const workshopSlogan = [
  '장인이 정성껏 물건을 만들 듯,',
  '선생님들이 모여 정성스럽게',
  '수업 자료를 빚어내는 공간',
];
const songGalleryTitle = '학생 개사곡 듣기';
const webAppsTitle = '음량조절웹앱 예시';
const nav = (key, url, label, current) => `<a data-nav="${key}" href="${url}"${key === current ? ' aria-current="page"' : ''}>${label}</a>`;

function page({ title, description, route = '', current = '', body, home = false, backHref = '' }) {
  const libraryUrl = href('library/');
  const aboutUrl = href('about/');
  const pageClass = { 'library/': 'library-page', 'about/': 'about-page' }[route];
  const html = `<!doctype html>
<html lang="ko"${pageClass ? ` class="${pageClass}"` : ''}><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
${analyticsMarkup}
<title>${esc(title)} · 수업공방</title><meta name="description" content="${esc(description)}">
<meta name="theme-color" content="#6b4b36"><link rel="canonical" href="${origin}${href(route)}">
<meta property="og:type" content="website"><meta property="og:locale" content="ko_KR">
<meta property="og:title" content="${esc(title)} · 수업공방"><meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${origin}${href(route)}">
<link rel="icon" href="${versionedAsset('favicon.svg')}" type="image/svg+xml">
${home ? `<link rel="preload" as="image" href="${href('assets/workshop-hero.webp')}">` : ''}
${home ? `<link rel="preload" as="font" href="${href('assets/fonts/NotoSerifKR-Slogan600.woff2')}" type="font/woff2" crossorigin>` : ''}
<link rel="stylesheet" href="${versionedAsset('style.css')}">
<script src="${versionedAsset('common.js')}" defer></script>
</head><body${home ? ' class="home"' : ''}>
<a class="skip-link" href="#main">본문으로 바로가기</a>
<header class="site-header${home ? ' home-header' : ''}"><div class="shell header-inner">
<a class="wordmark" href="${base}" aria-label="교단지원 자료개발 교육연구회 수업공방 홈"><span class="brand-caption" aria-hidden="true"><svg viewBox="0 0 949 102" width="949" height="102" focusable="false"><text x="0" y="82" font-size="82" font-weight="500" textLength="949" lengthAdjust="spacing">교단지원 자료개발 교육연구회</text></svg></span><span class="brand-logo"><img src="${href('assets/class-studio-logo.png')}" width="1983" height="793" alt="수업공방" fetchpriority="high"></span></a>
<nav aria-label="주 메뉴">${nav('about', aboutUrl, '소개', current)}${nav('library', libraryUrl, '수업자료', current)}${nav('collection', href('collection/'), '자료집', current)}</nav>
</div></header>
<main id="main" tabindex="-1">${body}</main>
${home ? '' : `<footer class="site-footer"><div class="shell footer-inner"><div><a class="footer-name" href="${base}">수업공방</a><p>2026 교단지원 자료개발 교육연구회</p>${analytics.measurementId ? `<p><a href="${href('privacy/')}">방문 통계 및 개인정보 안내</a></p>` : ''}</div><address class="footer-contact"><strong>Contact</strong><span>JBE 메신저 전주양현중 박유진</span></address></div></footer>
<a class="floating-back" href="${href(backHref)}" aria-label="뒤로 가기: ${backHref.startsWith('lessons/') ? '수업 페이지로 이동' : backHref.startsWith('library/') ? '수업 목록으로 이동' : '메인 페이지로 이동'}">${backArrow}<span>뒤로 가기</span></a>
<a class="floating-home" href="${base}" aria-label="HOME: 메인 페이지로 이동" data-home><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m3 11 9-8 9 8M5 9v12h5v-7h4v7h5V9"/></svg><span>HOME</span></a>`}
</body></html>`;
  // Version document links as well as assets to avoid mixing cached HTML with a new release.
  // Canonical URLs and downloadable files retain their stable paths.
  return html.replace(/href="([^"]+)"/g, (attribute, url) => {
    const [route, fragment] = url.split('#');
    if (!route.startsWith(base) || !route.endsWith('/')) return attribute;
    return `href="${route}?v=${navigationVersion}${fragment ? `#${fragment}` : ''}"`;
  });
}

function subjectTag(subject, inPhotoCaption = false) {
  const name = esc(subject);
  const photoInfo = inPhotoCaption ? ` data-photo-subject="${name}"` : '';
  return `<span class="subject-tag${inPhotoCaption ? ' photo-subject' : ''}" data-subject="${name}"${photoInfo}>${name}</span>`;
}

const subjectTags = subjects => `<span class="subject-tags">${subjects.map(subject => subjectTag(subject)).join(' ')}</span>`;

function card(l) {
  return `<li class="lesson-item"><a class="lesson-card" href="${href(`lessons/${l.id}/`)}">
<div class="card-meta lesson-meta"><span class="card-labels">${subjectTags(l.subjects)}<span class="card-grade">${esc(l.grades.join(' · '))}</span></span><span class="card-open">${arrow}</span></div>
<h3>${esc(l.title)}</h3><p>${esc(l.summary)}</p>
</a></li>`;
}

function section(p) {
  const items = lessons.filter(l => l.part === p.id);
  return `<section class="part-section" id="${p.id}" aria-labelledby="title-${p.id}">
<h2 id="title-${p.id}"><span class="part-label">${esc(p.number)}</span>${esc(p.title)}</h2>
${items.length ? `<ul class="lesson-grid">${items.map(card).join('')}</ul>` : '<p class="part-empty">등록된 수업이 없습니다.</p>'}
</section>`;
}

const home = page({
  title: '홈',
  description: '수업공방 일반화자료실. 1부 개념 기반 탐구학습, 2부 교과융합 수업 자료.',
  current: '', home: true,
  body: `<section class="hero" aria-label="수업공방">
<h1 class="sr-only">수업공방</h1>
<img class="hero-image" src="${href('assets/workshop-hero.webp')}" width="1672" height="941" alt="수업공방을 표현한 이미지. 햇빛이 드는 나무 작업대에 종이와 수업 카드, 필기도구가 놓여 있습니다." fetchpriority="high" decoding="async">
<p class="hero-slogan">${workshopSlogan.map(line => `<span>${esc(line)}</span>`).join(' ')}</p>
</section>`
});

const library = page({
  title: '수업 자료', description: '수업공방의 개념 기반 탐구학습과 교과융합 수업 자료.', route: 'library/', current: 'library',
  body: `<div class="shell library">
<div class="library-heading" id="lessons" tabindex="-1"><h1 class="sr-only">수업 자료</h1><nav class="part-index" aria-label="수업 분류">${data.parts.map(p => `<a href="#${p.id}"><span>${p.number}</span>${esc(p.title)}</a>`).join('')}</nav></div>
${data.parts.map(section).join('')}
</div>`
});

async function write(route, html) {
  const target = path.join(dist, route);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, html);
}
await write('index.html', home);
await write('library/index.html', library);

function resources(item) {
  if (item.status !== 'published') return '<p class="resource-pending">자료 준비 중입니다.</p>';
  return `<ul class="file-list">${item.files.map(f => `<li>
<div><strong>${esc(f.label)}</strong><span>${esc(f.format)} · ${sizeLabel(f.bytes)}</span></div>
<div class="file-actions">${f.format === 'PDF' ? `<a class="text-link" href="${href(f.path)}" target="_blank" rel="noopener">PDF 열기<span class="sr-only"> (새 탭)</span></a>` : ''}<a class="button" href="${downloadHref(f.path)}" download${f.downloadName ? `="${esc(f.downloadName)}"` : ''}>${download} 다운로드<span class="sr-only">: ${esc(f.label)}</span></a></div>
</li>`).join('')}</ul>`;
}

const materialRoute = (lesson, material) => `lessons/${lesson.id}/materials/${material.id}/`;
const linkGroupRoute = (lesson, group) => `lessons/${lesson.id}/activities/${group.id}/`;
const appRoute = (lesson, app) => `lessons/${lesson.id}/apps/${app.id}/`;
const embeddedApps = lesson => (lesson.webApps || []).filter(app => app.id);
const linkedApps = lesson => (lesson.webApps || []).filter(app => !app.id);

function resourceBadge(kind) {
  const icon = resourceIcons[kind] ?? documentIcon;
  const fileFormat = /^[A-Z0-9]+$/.test(kind) ? kind : '';
  return `<span class="resource-icon"${fileFormat ? ` data-format="${fileFormat}"` : ''}>${icon}${fileFormat ? `<span class="resource-format">${fileFormat}</span>` : ''}</span>`;
}

function resourceAction(title, url, { kind = 'link', fileFormats = [], subject, external, downloadName } = {}) {
  const badge = resourceBadge(kind);
  const badges = fileFormats.length
    ? `<span class="resource-badges">${badge}${kind === 'link' ? '<span class="sr-only">외부 링크 및 </span>' : ''}${fileFormats.map(resourceBadge).join('')}</span>`
    : badge;
  const downloadAttr = downloadName === true ? ' download' : downloadName ? ` download="${esc(downloadName)}"` : '';
  const externalAttr = external ? ' target="_blank" rel="noopener noreferrer"' : '';
  return `<li><a class="resource-action" href="${url}"${downloadAttr}${externalAttr}>
<span class="resource-title">${subject ? subjectTag(subject) : ''}<strong>${esc(title)}</strong></span>
${badges}
${downloadName ? '<span class="sr-only"> 다운로드</span>' : ''}${external ? '<span class="sr-only"> (새 탭)</span>' : ''}</a></li>`;
}

const externalAction = link => resourceAction(link.label, esc(link.url), { external: true });

function lessonResources(l) {
  if (l.status !== 'published') return resources(l);
  const plan = l.files.find(f => f.format === 'HWPX');
  const pdf = l.planPages?.length ? l.files.find(f => f.format === 'PDF') : null;
  const additionalFiles = l.files.filter(f => f !== plan && f !== pdf);
  const materials = l.materials || [];
  const groups = l.linkGroups || [];
  const materialAction = material => resourceAction(material.label, href(materialRoute(l, material)), {
    kind: material.format, subject: material.subject,
  }) + (material.downloadLabel ? resourceAction(material.downloadLabel, downloadHref(material.path), {
    kind: material.format, downloadName: material.downloadName,
  }) : '');
  const groupAction = group => {
    const kinds = new Set((group.files || []).map(file => file.format));
    const [kind, ...fileFormats] = [...(group.links?.length ? ['link'] : []), ...kinds];
    return resourceAction(group.title, href(linkGroupRoute(l, group)), { subject: group.subject, kind, fileFormats });
  };
  const planAction = pdf
    ? resourceAction('지도안', href(`lessons/${l.id}/plan/`), { kind: (plan ?? pdf).format })
    : plan ? resourceAction('지도안', downloadHref(plan.path), { kind: plan.format, downloadName: `수업공방_${l.title}.hwpx` }) : '';
  return `<ul class="resource-actions">
${materials.filter(material => material.position === 'first').map(materialAction).join('')}
${planAction}
${groups.filter(group => group.position !== 'last').map(groupAction).join('')}
${materials.filter(material => material.position !== 'first').map(materialAction).join('')}
${embeddedApps(l).map(app => resourceAction(app.title, href(appRoute(l, app)), {
    kind: 'HTML', subject: app.subject,
  })).join('')}
${l.photos?.length ? resourceAction(l.photoSubject ? '활동 사진 보기' : '수업 사진 보기', href(`lessons/${l.id}/photos/`), { kind: 'photo' }) : ''}
${(l.links || []).filter(link => link.position === 'before-artifacts').map(externalAction).join('')}
${l.artifacts?.length && l.showArtifactGalleryLink !== false ? resourceAction(l.artifactGalleryTitle ?? '학생 산출물 보기', href(`lessons/${l.id}/artifacts/`), { kind: 'photo' }) : ''}
${l.videos?.length ? resourceAction(songGalleryTitle, href(`lessons/${l.id}/songs/`), { kind: 'video' }) : ''}
${additionalFiles.map(f => {
    const url = href(f.path);
    const opensPdf = f.format === 'PDF' ? resourceAction(f.label, url, { kind: f.format, external: true }) : '';
    const downloadFile = f.download !== false ? resourceAction(f.label, downloadHref(f.path), { kind: f.format, downloadName: true }) : '';
    return opensPdf + downloadFile;
  }).join('')}
${(l.links || []).filter(link => link.position !== 'before-artifacts').map(externalAction).join('')}
${linkedApps(l).length ? resourceAction(webAppsTitle, href(`lessons/${l.id}/apps/`)) : ''}
${groups.filter(group => group.position === 'last').map(groupAction).join('')}
</ul>`;
}

function pageSelector(pages, label) {
  const options = pages.map((_, index) => `<option value="plan-page-${index + 1}">${index + 1}쪽</option>`).join('');
  return `<label>쪽 이동 <select data-page-select aria-label="${esc(label)} 쪽 이동">${options}</select></label>`;
}

function documentToolbar({ pages, title, path, pdf = path, format, downloadName, downloadLabel = format === 'PDF' ? 'PDF 다운받기' : `${format} 원본 다운받기` }, zoom = false) {
  return `<div class="viewer-tools material-toolbar">
${format === 'PPTX'
  ? `<span data-ppt-count aria-live="polite" aria-atomic="true">슬라이드 1 / ${pages.length}</span>`
  : `<span>PDF 미리보기 · ${pages.length}쪽</span>${pages.length > 1 ? pageSelector(pages, title) : ''}`}
${zoom ? '<button type="button" class="text-link" data-plan-zoom aria-pressed="false">크게 보기</button>' : ''}
<a class="text-link" href="${href(pdf)}" target="_blank" rel="noopener">PDF 열기<span class="sr-only"> (새 탭)</span></a>
<a class="button material-download" href="${downloadHref(path)}" download="${esc(downloadName)}">${download}<span>${esc(downloadLabel)}</span></a>
</div>`;
}

function previewPages(pages, title) {
  return `<div class="plan-document">${pages.map((page, index) => `<figure id="plan-page-${index + 1}" class="plan-page"><figcaption>${index + 1} / ${pages.length}쪽</figcaption><img src="${href(page.path)}" width="${page.width}" height="${page.height}" alt="${esc(title)} ${index + 1}쪽" ${index ? 'loading="lazy"' : 'fetchpriority="high"'} decoding="async"></figure>`).join('')}</div>`;
}

function previewSlides(pages, title) {
  const slides = pages.map((page, index) => `<figure id="plan-page-${index + 1}" class="ppt-slide">
<img src="${href(page.path)}" width="${page.width}" height="${page.height}" alt="${esc(title)} 슬라이드 ${index + 1}" ${index ? 'loading="lazy"' : 'fetchpriority="high"'} decoding="async" draggable="false">
</figure>`).join('');
  const thumbnails = pages.map((page, index) => `<a class="ppt-thumbnail" href="#plan-page-${index + 1}" aria-label="슬라이드 ${index + 1}"${index === 0 ? ' aria-current="true"' : ''}>
<img src="${href(page.path)}" width="${page.width}" height="${page.height}" alt="" loading="lazy" decoding="async" draggable="false"><span aria-hidden="true">${index + 1}</span>
</a>`).join('');
  return `<div class="ppt-content">
<div class="ppt-stage" tabindex="0" role="region" aria-label="슬라이드 미리보기" style="--ppt-ratio:${pages[0].width} / ${pages[0].height}">${slides}</div>
<div class="ppt-navigation">
<button type="button" class="ppt-step" data-ppt-prev aria-label="이전 슬라이드" disabled>${backArrow}</button>
<nav class="ppt-thumbnails" aria-label="슬라이드 썸네일">${thumbnails}</nav>
<button type="button" class="ppt-step" data-ppt-next aria-label="다음 슬라이드"${pages.length === 1 ? ' disabled' : ''}>${arrow}</button>
</div>
</div>`;
}

function activityFiles(group) {
  const actions = (group.links || []).map(externalAction);
  const previews = [];
  for (const file of group.files || []) {
    const downloadTitle = group.links?.length ? `${group.title} - ${file.label}` : file.label;
    const downloadName = `${downloadTitle}.${file.format.toLowerCase()}`;
    if (!file.previewPages?.length) {
      actions.push(resourceAction(file.label, downloadHref(file.path), { kind: file.format, downloadName }));
      continue;
    }
    const label = esc(file.label);
    const pages = file.previewPages.map((page, index) => {
      const caption = `${index + 1}쪽 크게 보기`;
      const url = href(page.path);
      return `<a href="${url}" target="_blank" rel="noopener" aria-label="${label} ${caption} (새 탭)">
<img src="${url}" width="${page.width}" height="${page.height}" alt="${label} ${index + 1}쪽" decoding="async">
<span>${caption}</span></a>`;
    }).join('');
    previews.push(`<section class="worksheet-preview"><header class="worksheet-heading"><h2>${label}</h2>
<a class="button" href="${downloadHref(file.path)}" download="${esc(downloadName)}" aria-label="${label} ${esc(file.format)} 다운로드">${download} ${esc(file.format)} 다운로드</a></header>
<div class="worksheet-pages">${pages}</div></section>`);
  }
  const layouts = { 'class-grid': 'class-board-grid', 'link-pair': 'resource-link-pair' };
  const listClass = ['resource-actions', layouts[group.layout]].filter(Boolean).join(' ');
  const actionList = actions.length ? `<ul class="${listClass}">${actions.join('')}</ul>` : '';
  return actionList + (previews.length ? `<div class="worksheet-previews">${previews.join('')}</div>` : '');
}

for (const l of lessons) {
  const p = data.parts.find(p => p.id === l.part);
  for (const group of l.status === 'published' ? (l.linkGroups || []) : []) {
    const route = linkGroupRoute(l, group);
    const files = group.files || [];
    await write(`${route}index.html`, page({
      title: group.title, description: [...(group.links || []), ...files].map(item => item.label).join(' · '),
      route, current: 'library', backHref: `lessons/${l.id}/`,
      body: `<div class="shell viewer-shell">
<div class="viewer-heading"><p>${esc(l.title)}</p><h1>${esc(group.title)}</h1></div>
${activityFiles(group)}</div>`
    }));
  }
  const externalApps = linkedApps(l);
  if (l.status === 'published' && externalApps.length) {
    const route = `lessons/${l.id}/apps/`;
    await write(`${route}index.html`, page({
      title: webAppsTitle, description: `${l.title} 수업에서 활용하는 소리 조절 웹앱 두 가지`, route, current: 'library', backHref: `lessons/${l.id}/`,
      body: `<div class="shell reading-page"><p>${esc(l.subjects.join(' · '))} · ${esc(l.grades.join(' · '))}</p><h1>${webAppsTitle}</h1><p>사용할 웹앱을 선택해 열어 보세요.</p><ul class="lesson-grid app-grid">${externalApps.map(app => `<li class="lesson-item"><a class="lesson-card" href="${href(app.path)}" target="_blank" rel="noopener" aria-label="${esc(app.title)} (새 탭)"><div class="card-meta">웹앱 열기<span class="card-open">${linkIcon}</span></div><h2>${esc(app.title)}</h2><p>${esc(app.description)}</p></a></li>`).join('')}</ul></div>`
    }));
  }
  for (const app of l.status === 'published' ? embeddedApps(l) : []) {
    const route = appRoute(l, app);
    const appUrl = href(app.path);
    await write(`${route}index.html`, page({
      title: app.title, description: app.description, route, current: 'library', backHref: `lessons/${l.id}/`,
      body: `<div class="shell viewer-shell">
<div class="viewer-heading"><p>${app.subject ? `${subjectTag(app.subject)} ` : ''}${esc(l.title)}</p><h1>${esc(app.title)}</h1>
<div class="viewer-tools lesson-app-downloads">
<a class="button material-download" href="${downloadHref(app.path)}" download="${esc(app.downloadName ?? `${app.title}.html`)}">${download}<span>앱 파일(.html) 다운받기</span></a>
${app.manual ? `<a class="button material-download" href="${href(`${route}manual/`)}" aria-label="사용 설명서 다운받기 (PDF 미리보기)">${download}<span>사용 설명서 다운받기</span></a>` : ''}
</div></div>
<iframe class="lesson-app-frame" src="${appUrl}" title="${esc(app.title)}" sandbox="allow-scripts allow-downloads"></iframe>
</div>`
    }));
    if (app.manual) {
      const manualRoute = `${route}manual/`;
      const toolbar = documentToolbar({pages: app.manualPages, title: '사용 설명서', path: app.manual, format: 'PDF', downloadName: '사용 설명서.pdf'});
      await write(`${manualRoute}index.html`, page({
        title: '사용 설명서', description: `${app.title}의 PDF 사용 설명서`, route: manualRoute, current: 'library', backHref: route,
        body: `<div class="shell viewer-shell">
<div class="viewer-heading"><p>${esc(app.title)}</p><h1>사용 설명서</h1>${toolbar}</div>
${previewPages(app.manualPages, '사용 설명서')}
</div>`
      }));
    }
  }
  const overview = l.overview.split(/\r?\n\s*\r?\n/).map(paragraph => `<p>${esc(paragraph)}</p>`).join('');
  const activities = l.activities.map(activity => typeof activity === 'string'
    ? `<li>${esc(activity)}</li>`
    : `<li><span class="tagged-activity">${subjectTag(activity.subject)}<span>${esc(activity.label)}</span></span></li>`).join('');
  await write(`lessons/${l.id}/index.html`, page({
    title: l.title, description: l.summary, route: `lessons/${l.id}/`, current: 'library', backHref: `library/#${p.id}`,
    body: `<div class="shell detail-shell">
<nav class="breadcrumb" aria-label="현재 위치"><a href="${href('library/')}">수업 자료</a><span aria-hidden="true">/</span><a href="${href('library/')}#${p.id}">${p.number} ${esc(p.title)}</a></nav>
<header class="lesson-heading"><p class="detail-meta">${subjectTags(l.subjects)}<span>${esc(l.grades.join(' · '))}</span></p><h1>${esc(l.title)}</h1></header>
<div class="lesson-layout"><article class="lesson-overview"><h2>수업 개요</h2>${overview}<h2>수업 활동</h2><ol class="activity-list">${activities}</ol><p class="lesson-author"><span>작성자</span> ${esc(l.author)}</p></article>
<aside class="lesson-resources" aria-label="수업 자료 바로가기">${lessonResources(l)}</aside></div>
</div>`
  }));
  if (l.status === 'published' && l.planPages?.length) {
    const pdf = l.files.find(f => f.format === 'PDF');
    const source = l.files.find(f => f.format === 'HWPX') ?? pdf;
    const toolbar = documentToolbar({
      pages: l.planPages, title: '지도안', pdf: pdf.path, path: source.path, format: source.format,
      downloadName: `수업공방_${l.title}.${source.format.toLowerCase()}`
    }, true);
    await write(`lessons/${l.id}/plan/index.html`, page({
      title: `${l.title} · 지도안`, description: `${l.title} 수업 지도안 바로 보기`, route: `lessons/${l.id}/plan/`, current: 'library', backHref: `lessons/${l.id}/`,
      body: `<div class="shell viewer-shell"><div class="viewer-heading"><p>${esc(l.subjects.join(' · '))} · ${esc(l.grades.join(' · '))}</p><h1>${esc(l.title)}</h1>${toolbar}</div>
${previewPages(l.planPages, `${l.title} 지도안`)}</div>`
    }));
  }
  for (const material of l.status === 'published' ? (l.materials || []) : []) {
    const route = materialRoute(l, material);
    const isPresentation = material.format === 'PPTX';
    await write(`${route}index.html`, page({
      title: `${material.title} · 미리보기`, description: `${l.title} 수업 자료 미리보기 및 원본 다운로드`, route, current: 'library', backHref: `lessons/${l.id}/`,
      body: `<div class="shell viewer-shell${isPresentation ? ' ppt-shell' : ''}"${isPresentation ? ' data-ppt-viewer' : ''}>
<div class="viewer-heading"><p>${esc(l.title)}</p><h1>${material.subject ? subjectTag(material.subject) + ' ' : ''}${esc(material.title)}</h1>${documentToolbar(material)}</div>
${(isPresentation ? previewSlides : previewPages)(material.pages, material.title)}
</div>`
    }));
  }
  if (l.status === 'published' && l.videos?.length) {
    const route = `lessons/${l.id}/songs/`;
    await write(`${route}index.html`, page({
      title: songGalleryTitle, description: `${l.title} 학생 개사곡 영상`, route, current: 'library', backHref: `lessons/${l.id}/`,
      body: `<div class="shell viewer-shell">
<div class="viewer-heading"><p>${esc(l.title)}</p><h1>${songGalleryTitle}</h1></div>
<ul class="song-gallery">${l.videos.map(video => `<li>
<a class="song-card" href="${href(video.path)}" data-video-title="${esc(video.title)}" aria-label="${esc(video.title)} 재생">
<span class="song-thumbnail"><img src="${href(video.poster)}" alt="" decoding="async"><span class="song-play">${playIcon}</span></span>
<span class="song-title">${esc(video.title)}</span>
</a></li>`).join('')}</ul>
<dialog class="song-dialog" aria-labelledby="song-dialog-title">
<div class="song-toolbar"><h2 id="song-dialog-title"></h2><button type="button" data-video-close autofocus>닫기 ×</button></div>
<video controls playsinline preload="none"></video>
</dialog>
</div>`
    }));
  }
  for (const a of l.status === 'published' ? (l.artifacts || []) : []) {
    const route = `lessons/${l.id}/artifacts/${a.id}/`;
    await write(`${route}index.html`, page({
      title: `${l.title} · ${a.label}`, description: a.alt, route, current: 'library', backHref: `lessons/${l.id}/`,
      body: `<div class="shell viewer-shell"><div class="viewer-heading"><p>${esc(l.title)}</p><h1>${esc(a.label)}</h1><div class="viewer-tools"><button type="button" class="text-link" data-plan-zoom aria-pressed="false">크게 보기</button></div></div>
<div class="plan-document"><figure class="plan-page"><img src="${href(a.path)}" width="${a.width}" height="${a.height}" alt="${esc(a.alt)}" fetchpriority="high" decoding="async"></figure></div></div>`
    }));
  }
  for (const gallery of [{key:'photos', label:'수업 사진', noun:'사진'}, {key:'artifacts', label:'학생 산출물', noun:'산출물'}]) {
    const pictures = l[gallery.key];
    if (l.status !== 'published' || !pictures?.length) continue;
    const defaultSubject = gallery.key === 'photos' ? l.photoSubject : undefined;
    const artifactTitle = gallery.key === 'artifacts' ? l.artifactGalleryTitle : undefined;
    const galleryTitle = artifactTitle ?? (defaultSubject ? '활동 사진 보기' : gallery.label);
    const cards = pictures.map((photo, index) => {
      const subject = gallery.key === 'photos' ? (photo.subject ?? defaultSubject) : undefined;
      const tag = subject ? `${esc(subject)} ` : '';
      const prefix = subject ? `${subjectTag(subject, true)} ` : '';
      const label = photo.label || photo.alt;
      const caption = artifactTitle
        ? `<figcaption class="artifact-caption"><strong>${esc(label)}</strong> ${esc(photo.alt)}</figcaption>`
        : `<figcaption>${prefix}${esc(label)}</figcaption>`;
      const img = `<img src="${href(photo.path)}" width="${photo.width}" height="${photo.height}" alt="${esc(photo.alt)}" ${index > 2 ? 'loading="lazy"' : ''} decoding="async">`;
      return `<li><a class="photo-link" href="${href(photo.path)}" data-photo-index="${index}" aria-label="${tag}${esc(label)} 크게 보기"><figure>${img}${caption}</figure></a></li>`;
    }).join('');
    const route = `lessons/${l.id}/${gallery.key}/`;
    await write(`${route}index.html`, page({
      title: `${l.title} · ${galleryTitle}`, description: `${l.title} ${defaultSubject ? '활동 사진' : gallery.label} 갤러리`, route, current: 'library', backHref: `lessons/${l.id}/`,
      body: `<div class="shell viewer-shell"><div class="viewer-heading"><p>${esc(defaultSubject || artifactTitle ? l.title : `${l.subjects.join(' · ')} · ${l.grades.join(' · ')}`)}</p><h1>${esc(defaultSubject || artifactTitle ? galleryTitle : l.title)}</h1><p class="gallery-intro">${defaultSubject || artifactTitle ? '' : `${gallery.label} · `}${pictures.length}장<span>${gallery.noun}을 누르면 크게 볼 수 있습니다.</span></p></div>
<ul class="photo-gallery">${cards}</ul>
<dialog class="photo-dialog" aria-label="${defaultSubject ? '활동 사진' : gallery.label} 확대 보기"><div class="photo-toolbar"><span data-photo-counter aria-live="polite"></span>${artifactTitle ? '<a class="text-link" data-photo-open target="_blank" rel="noopener">큰 사진 열기<span class="sr-only"> (새 탭)</span></a>' : ''}<button type="button" data-photo-close>닫기 ×</button></div><div class="photo-stage"><button type="button" data-photo-prev aria-label="이전 ${gallery.noun}">←</button><figure><img data-photo-full alt=""><figcaption data-photo-caption></figcaption></figure><button type="button" data-photo-next aria-label="다음 ${gallery.noun}">→</button></div></dialog>
</div>`
    }));
  }
}

async function editionCard(book) {
  const heading = `<h2 class="edition-year"><time datetime="${book.year}">${book.year}</time></h2>`;
  if (book.status === 'preparing') {
    return `<li class="edition-card edition-card--pending">${heading}
<div class="edition-panel"><p class="edition-placeholder" lang="en">Coming Soon</p></div></li>`;
  }
  const pdf = book.files.find(file => file.format === 'PDF');
  const pdfBytes = await readFile(path.join(publicRoot, pdf.path));
  const revision = createHash('sha256').update(pdfBytes).digest('hex').slice(0, 12);
  const url = `${href(pdf.path)}?v=${revision}`;
  return `<li class="edition-card">${heading}<div class="edition-panel">
<img class="edition-cover" src="${href(book.cover)}" width="900" height="1273" alt="${esc(book.title)} 표지">
<ul class="edition-themes">${book.themes.map(theme => `<li>${esc(theme)}</li>`).join('')}</ul>
<div class="edition-actions"><a class="button" href="${url}" target="_blank" rel="noopener">${documentIcon} 바로 보기<span class="sr-only"> · ${book.year}년 자료집 PDF (새 탭)</span></a>
<a class="button" href="${downloadHref(pdf.path)}" download${pdf.downloadName ? `="${esc(pdf.downloadName)}"` : ''}>${download} 다운로드<span class="sr-only"> · ${book.year}년 자료집</span></a></div></div></li>`;
}

const editionCards = await Promise.all(data.collections.map(editionCard));
await write('collection/index.html', page({
  title: '자료집', description: '수업공방의 연도별 일반화자료집을 PDF로 열거나 내려받을 수 있습니다.', route: 'collection/', current: 'collection',
  body: `<div class="shell edition-library"><h1 class="sr-only">연도별 수업공방 자료집</h1>
<ul class="edition-grid">${editionCards.join('\n')}</ul></div>`
}));

await write('about/index.html', page({
  title: '수업공방 소개', description: '서로 다른 교과의 선생님들이 수업을 연구하고 자료를 함께 만드는 수업공방입니다.', route: 'about/', current: 'about',
  body: `<div class="shell about-content">
<header class="about-intro">
<picture class="about-hero">
<source media="(max-width: 640px)" srcset="${href('assets/about-worktable-mobile.webp')}" width="768" height="480">
<img src="${href('assets/about-worktable.webp')}" width="1920" height="640" alt="" fetchpriority="high" decoding="async">
</picture>
<div class="about-intro-copy">
<h1 class="sr-only">수업공방 소개</h1>
<p class="about-slogan">${esc(workshopSlogan.join(' '))}</p>
<p>서로 다른 교과를 가르치는 선생님들이 모여 수업을 연구합니다. 각자의 교실에서 얻은 경험과 아이디어를 나누며, 동료 교사들이 수업에 활용할 수 있는 자료를 함께 만듭니다.</p>
</div>
</header>
<section class="about-history" aria-labelledby="history-heading">
<h2 id="history-heading">연혁</h2>
<ol class="history-list">
<li><time datetime="2026">2026</time><div><h3>수업공방 시작</h3><p><strong>전주양현중</strong> 김연성, 박유진, 심재희, 왕가람, 이솔, 임하림, 홍유빈</p></div></li>
</ol>
</section>
</div>`
}));

if (analytics.measurementId) await write('privacy/index.html', page({
  title: '방문 통계 및 개인정보 안내', description: '수업공방의 Google Analytics 방문 통계와 브라우저별 수집 설정 안내.', route: 'privacy/', backHref: 'about/',
  body: `<article class="shell reading-page privacy-notice"><h1>방문 통계 및 개인정보 안내</h1>
<p>수업공방은 자료실의 이용 현황을 살펴보고 수업 자료를 개선하기 위해 Google Analytics 4를 사용합니다. 방문 페이지, 방문 시간, 유입 경로, 접속 기기·브라우저 등의 이용 정보를 통계로 확인하며, 방문을 구분하는 데 쿠키를 사용합니다. 통계 처리는 Google이 제공합니다.</p>
<h2>수집 범위</h2>
<p>방문 통계에 이름이나 연락처를 추가해 보내지 않습니다. 페이지 주소의 쿼리와 해시는 제외하고, 외부 유입 주소는 도메인만 보냅니다. 광고 개인화와 Google Signals 기능은 끄고 사용합니다. 내려받는 수업 자료와 독립 웹앱 파일에는 통계 코드를 넣지 않습니다.</p>
<p>Google은 이 서비스를 제공하는 과정에서 접속 정보를 처리합니다. 자세한 내용은 <a href="https://policies.google.com/technologies/partner-sites?hl=ko" target="_blank" rel="noopener noreferrer">Google의 웹사이트·앱 정보 사용 안내</a>와 <a href="https://policies.google.com/privacy?hl=ko" target="_blank" rel="noopener noreferrer">Google 개인정보처리방침</a>에서 확인할 수 있습니다.</p>
<h2>이 브라우저의 수집 설정</h2>
<p>아래 선택은 현재 브라우저에 저장되며, 다른 기기나 브라우저에는 적용되지 않습니다. 브라우저의 사이트 저장 데이터를 지우면 선택도 초기화됩니다. 수집을 꺼도 수업 자료를 열람하고 내려받을 수 있습니다.</p>
<p data-analytics-status role="status" aria-live="polite"></p><button class="button" type="button" data-analytics-toggle>방문 통계 수집 끄기</button>
<noscript><p>JavaScript가 꺼져 있어 방문 통계를 수집하지 않습니다.</p></noscript>
<p>통계 이용 문의: JBE 메신저 전주양현중 박유진</p><p>시행일: 2026년 12월 9일</p></article>`
}));

await write('404.html', page({
  title: '페이지를 찾을 수 없습니다', description: '주소를 확인하거나 수업 목록으로 이동해 주세요.', route: '404.html', backHref: 'library/',
  body: `<div class="shell error-page"><p class="error-code">404</p><h1>페이지를 찾을 수 없습니다.</h1><p>주소를 확인하거나 수업 목록으로 이동해 주세요.</p></div>`
}));

// Copy selected public assets and published teaching files only.
const selected = new Set([
  'assets/style.css', 'assets/common.js', 'assets/favicon.svg',
  'assets/class-studio-logo.png', 'assets/workshop-hero.webp',
  'assets/about-worktable.webp', 'assets/about-worktable-mobile.webp',
  'assets/fonts/PretendardVariable.woff2', 'assets/fonts/OFL.txt',
  'assets/fonts/NotoSerifKR-Slogan600.woff2', 'assets/fonts/NotoSerifKR-OFL.txt',
  'assets/fonts/NotoSerifKR-Slogan.woff2' // Keep the previous face available for cached stylesheets.
]);
for (const item of [...lessons, ...data.collections]) {
  if (item.status === 'published') for (const asset of siteResourcePaths(item, downloads)) selected.add(asset);
}
for (const asset of selected) {
  const target = path.join(dist, asset);
  await mkdir(path.dirname(target), { recursive: true });
  await copyFile(path.join(publicRoot, asset), target);
}
await write('.nojekyll', '');
const routes = ['', 'library/', 'collection/', 'about/', ...lessons.flatMap(l => [`lessons/${l.id}/`, ...(l.status === 'published' && l.planPages?.length ? [`lessons/${l.id}/plan/`] : []), ...(l.status === 'published' && l.photos?.length ? [`lessons/${l.id}/photos/`] : []), ...(l.status === 'published' && l.artifacts?.length ? [`lessons/${l.id}/artifacts/`, ...l.artifacts.map(a => `lessons/${l.id}/artifacts/${a.id}/`)] : []), ...(l.status === 'published' && l.videos?.length ? [`lessons/${l.id}/songs/`] : []), ...(l.status === 'published' && linkedApps(l).length ? [`lessons/${l.id}/apps/`] : []), ...(l.status === 'published' ? embeddedApps(l).flatMap(app => app.manual ? [appRoute(l, app), `${appRoute(l, app)}manual/`] : [appRoute(l, app)]) : []), ...(l.status === 'published' ? (l.materials || []).map(material => materialRoute(l, material)) : [])])];
await write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${routes.map(r => `<url><loc>${origin}${href(r)}</loc></url>`).join('')}</urlset>`);
console.log(`Built ${routes.length} pages + 404; ${lessons.length} lessons; ${[...lessons, ...data.collections].flatMap(x => x.files ?? []).length} teaching files. Base: ${base}`);
console.log(`Downloads: ${downloads.files.length} files in GitHub release ${downloads.tag}.`);
