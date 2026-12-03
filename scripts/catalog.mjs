import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';

export const root = path.resolve(import.meta.dirname, '..');
export const publicRoot = path.join(root, 'public');
export const base = '/class_studio/';
export const origin = 'https://flymesaturn.github.io';
export const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const href = value => base + value.replace(/^\/+/, '');
export const sizeLabel = bytes => bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export const resourcePaths = item => [
  ...(item.files || []).map(file => file.path),
  ...(item.status === 'published' && item.cover ? [item.cover] : []),
  ...(item.linkGroups || []).flatMap(group => (group.files || []).flatMap(file => [
    file.path, ...(file.previewPages || []).map(page => page.path),
  ])),
  ...['photos', 'planPages', 'artifacts'].flatMap(key => (item[key] || []).map(media => media.path)),
  ...(item.videos || []).flatMap(video => [video.path, video.poster]),
  ...(item.webApps || []).flatMap(app => app.manual ? [app.path, app.manual, ...app.manualPages.map(page => page.path)] : [app.path]),
  ...(item.materials || []).flatMap(material => [material.path, ...(material.pdf ? [material.pdf] : []), ...material.pages.map(page => page.path)]),
];

export async function validateCatalog(data, assetRoot = publicRoot) {
  const errors = [];
  const requireText = (value, label) => { if (typeof value !== 'string' || !value.trim()) errors.push(`${label}: 텍스트가 필요합니다.`); };
  const ids = new Set();
  const allowedStates = ['preparing', 'published', 'draft'];
  const isDate = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0,10) === v;
  const parts = Array.isArray(data.parts) ? data.parts : [];
  if (parts.length !== 2 || parts[0]?.id !== 'inquiry' || parts[1]?.id !== 'integration') errors.push('1부 inquiry와 2부 integration을 순서대로 유지해야 합니다.');
  for (const p of parts) for (const k of ['number','title']) requireText(p[k], `part.${k}`);
  if (!isDate(data.updated)) errors.push('catalog.updated: 올바른 날짜가 필요합니다.');
  if (!Array.isArray(data.lessons)) errors.push('lessons: 배열이 필요합니다.');
  async function files(item, label) {
    if (!allowedStates.includes(item.status)) errors.push(`${label}: 잘못된 공개 상태`);
    if (!Array.isArray(item.files)) { errors.push(`${label}.files: 배열이 필요합니다.`); return; }
    if (item.status === 'published' && !item.files.length && !item.links?.length && !item.linkGroups?.length && !item.photos?.length && !item.artifacts?.length && !item.videos?.length && !item.materials?.length && !item.webApps?.length) errors.push(`${label}: 공개 상태에는 실제 파일 또는 자료 링크가 필요합니다.`);
    if (item.status !== 'published' && item.files.length) errors.push(`${label}: 파일은 공개 상태에서만 등록할 수 있습니다.`);
    for (const file of item.files) {
      for (const key of ['label','format','path']) requireText(file[key], `${label}.files.${key}`);
      const rel = file.path || '';
      const absolute = path.resolve(assetRoot, rel);
      if (!/^files\/[a-zA-Z0-9_./-]+$/.test(rel) || rel.split('/').includes('..') || !absolute.startsWith(path.resolve(assetRoot) + path.sep)) { errors.push(`${label}: 안전한 files/ 경로가 필요합니다.`); continue; }
      if (path.extname(rel).slice(1).toUpperCase() !== file.format) errors.push(`${label}: 확장자와 형식이 다릅니다.`);
      try {
        const info = await stat(absolute);
        if (!info.isFile() || !info.size) errors.push(`${label}: 빈 파일 또는 일반 파일이 아닙니다.`);
        if (info.size > 50 * 1024 * 1024) errors.push(`${label}: 50 MB 초과 파일은 게시 방식을 먼저 검토하세요.`);
        file.bytes = info.size;
      } catch { errors.push(`${label}: 파일이 없습니다: ${rel}`); }
    }
  }
  async function media(item, label) {
    for (const key of ['photos', 'planPages', 'artifacts', 'previewPages']) {
      if (item[key] === undefined) continue;
      if (!Array.isArray(item[key])) { errors.push(`${label}.${key}: 배열이 필요합니다.`); continue; }
      if (item.status !== 'published' && item[key].length) errors.push(`${label}: 이미지는 공개 상태에서만 등록할 수 있습니다.`);
      const pictureIds = new Set();
      for (const picture of item[key]) {
        if (!picture || typeof picture !== 'object' || typeof picture.path !== 'string') {
          errors.push(`${label}.${key}: 이미지 경로가 필요합니다.`);
          continue;
        }
        if (key === 'photos' || key === 'artifacts') requireText(picture.alt, `${label}.${key}.alt`);
        if (key === 'photos' && picture.subject !== undefined && (!Array.isArray(item.subjects) || !item.subjects.includes(picture.subject))) {
          errors.push(`${label}.photos.subject: 수업에 포함된 교과가 필요합니다.`);
        }
        if (key === 'artifacts') {
          requireText(picture.label, `${label}.artifacts.label`);
          if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(picture.id || '')) errors.push(`${label}: 산출물 ID는 영문 소문자·숫자·하이픈만 사용합니다.`);
          if (pictureIds.has(picture.id)) errors.push(`${label}: 중복 산출물 ID`);
          pictureIds.add(picture.id);
        }
        if (![picture.width, picture.height].every(n => Number.isInteger(n) && n > 0)) errors.push(`${label}: 이미지 크기가 필요합니다.`);
        await files({status:'published', files:[{label:'이미지',format:path.extname(picture.path || '').slice(1).toUpperCase(),path:picture.path}]}, label);
        if (!/\.(webp|png|jpg|jpeg)$/i.test(picture.path || '')) errors.push(`${label}: 지원하지 않는 이미지 형식`);
      }
    }
    if (item.planPages?.length && !item.files.some(f => f.format === 'PDF')) errors.push(`${label}: 지도안 보기에는 PDF 원본이 필요합니다.`);
  }
  function validateLinks(links, status, label) {
    if (links === undefined) return;
    if (!Array.isArray(links)) { errors.push(`${label}: 배열이 필요합니다.`); return; }
    if (links.length && status !== 'published') errors.push(`${label}: 링크는 공개 상태에서만 등록할 수 있습니다.`);
    for (const link of links) {
      requireText(link?.label, `${label}.label`);
      try { const url = new URL(link?.url); if (url.protocol !== 'https:' || url.username || url.password) throw new Error(); }
      catch { errors.push(`${label}: 올바른 HTTPS 자료 링크가 필요합니다.`); }
    }
  }
  async function validateLinkGroups(lesson) {
    if (lesson.linkGroups === undefined) return;
    const label = `${lesson.id}.linkGroups`;
    if (!Array.isArray(lesson.linkGroups)) { errors.push(`${label}: 배열이 필요합니다.`); return; }
    const groupIds = new Set();
    for (const group of lesson.linkGroups) {
      const id = group?.id;
      if (typeof id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || groupIds.has(id)) errors.push(`${label}: 영문 소문자·숫자·하이픈을 사용한 고유한 활동 ID가 필요합니다.`);
      groupIds.add(id);
      requireText(group?.title, `${label}.title`);
      if (group?.subject !== undefined && (!Array.isArray(lesson.subjects) || !lesson.subjects.includes(group.subject))) {
        errors.push(`${label}.subject: 수업에 포함된 교과가 필요합니다.`);
      }
      if (!group?.links?.length && !group?.files?.length) errors.push(`${label}: 활동에 자료 링크 또는 파일이 하나 이상 필요합니다.`);
      validateLinks(group?.links, lesson.status, `${label}.links`);
      if (group?.files !== undefined) {
        await files({status: lesson.status, files: group.files, links: group.links}, `${label}.${id}`);
        for (const file of Array.isArray(group.files) ? group.files : []) {
          if (file.previewPages !== undefined) {
            await media({status: lesson.status, previewPages: file.previewPages}, `${label}.${id}.${file.label}`);
          }
        }
      }
    }
  }
  async function videos(lesson) {
    if (lesson.videos === undefined) return;
    if (!Array.isArray(lesson.videos)) { errors.push(`${lesson.id}.videos: 배열이 필요합니다.`); return; }
    if (!lesson.videos.length) return;
    if (lesson.status !== 'published') errors.push(`${lesson.id}: 영상은 공개 상태에서만 등록할 수 있습니다.`);
    for (const video of lesson.videos) {
      requireText(video.title, `${lesson.id}.videos.title`);
      await files({ status: 'published', files: [
        { label: video.title, format: 'MP4', path: video.path },
        { label: '썸네일', format: 'WEBP', path: video.poster },
      ] }, lesson.id);
    }
  }
  async function webApps(lesson) {
    if (lesson.webApps === undefined) return;
    if (!Array.isArray(lesson.webApps)) { errors.push(`${lesson.id}.webApps: 배열이 필요합니다.`); return; }
    if (lesson.webApps.length && lesson.status !== 'published') errors.push(`${lesson.id}: 웹앱은 공개 상태에서만 등록할 수 있습니다.`);
    const appIds = new Set();
    for (const app of lesson.webApps) {
      requireText(app.title, `${lesson.id}.webApps.title`);
      requireText(app.description, `${lesson.id}.webApps.description`);
      if (app.id !== undefined) {
        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(app.id || '') || appIds.has(app.id)) errors.push(`${lesson.id}: 영문 소문자·숫자·하이픈을 사용한 고유한 웹앱 ID가 필요합니다.`);
        appIds.add(app.id);
      }
      if (app.subject !== undefined && (!Array.isArray(lesson.subjects) || !lesson.subjects.includes(app.subject))) {
        errors.push(`${lesson.id}.webApps.subject: 수업에 포함된 교과가 필요합니다.`);
      }
      if (app.downloadName !== undefined && (typeof app.downloadName !== 'string' || /[/\\]/.test(app.downloadName) || path.extname(app.downloadName).toLowerCase() !== '.html')) {
        errors.push(`${lesson.id}.webApps.downloadName: HTML 파일명이 필요합니다.`);
      }
      const attachments = [{label:app.title, format:'HTML', path:app.path}];
      if (app.manual !== undefined) {
        if (!app.id) errors.push(`${lesson.id}: 설명서는 사이트에서 실행하는 웹앱에 연결해야 합니다.`);
        if (!Array.isArray(app.manualPages) || !app.manualPages.length) errors.push(`${lesson.id}: 설명서 미리보기 페이지가 필요합니다.`);
        attachments.push({label:'사용 설명서', format:'PDF', path:app.manual});
        await media({status:lesson.status, files:attachments, planPages:app.manualPages}, `${lesson.id}.webApps.manual`);
      }
      await files({status:'published', files:attachments}, lesson.id);
    }
  }
  async function materials(lesson) {
    if (lesson.materials === undefined) return;
    const label = `${lesson.id}.materials`;
    if (!Array.isArray(lesson.materials)) { errors.push(`${label}: 배열이 필요합니다.`); return; }
    const materialIds = new Set();
    for (const material of lesson.materials) {
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(material.id || '') || materialIds.has(material.id)) errors.push(`${label}: 영문 소문자·숫자·하이픈을 사용한 고유한 자료 ID가 필요합니다.`);
      materialIds.add(material.id);
      requireText(material.title, `${label}.title`);
      if (material.subject !== undefined && (!Array.isArray(lesson.subjects) || !lesson.subjects.includes(material.subject))) {
        errors.push(`${label}.subject: 수업에 포함된 교과가 필요합니다.`);
      }
      if (!['PDF', 'PPTX', 'HWPX'].includes(material.format)) errors.push(`${label}: PDF, PPTX 또는 HWPX 파일이 필요합니다.`);
      if (typeof material.downloadName !== 'string' || /[/\\]/.test(material.downloadName) || path.extname(material.downloadName).slice(1).toUpperCase() !== material.format) {
        errors.push(`${label}: 원본 형식과 일치하는 파일명이 필요합니다.`);
      }
      if (!Array.isArray(material.pages) || !material.pages.length) errors.push(`${label}: PDF 미리보기 페이지가 필요합니다.`);
      const pdf = material.format === 'PDF' && material.pdf === undefined
        ? material : {label:'PDF 미리보기',format:'PDF',path:material.pdf};
      const attachments = pdf === material ? [material] : [material,pdf];
      await files({status:lesson.status, files:attachments}, label);
      await media({status:lesson.status, files:[pdf], planPages:material.pages}, label);
    }
  }
  for (const lesson of data.lessons || []) {
    for (const k of ['id','title','summary','author','source','overview']) requireText(lesson[k], `lesson.${k}`);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(lesson.id || '')) errors.push('lesson.id: 영문 소문자·숫자·하이픈만 사용합니다.');
    if (ids.has(lesson.id)) errors.push(`중복 ID: ${lesson.id}`); ids.add(lesson.id);
    if (!parts.some(p => p.id === lesson.part)) errors.push(`${lesson.id}: 잘못된 part`);
    if (!Number.isInteger(lesson.order) || lesson.order < 1) errors.push(`${lesson.id}: 양의 정수 order가 필요합니다.`);
    for (const k of ['subjects','grades','tags']) {
      if (!Array.isArray(lesson[k]) || (k !== 'tags' && !lesson[k].length) || lesson[k].some(x => typeof x !== 'string' || !x.trim())) errors.push(`${lesson.id}.${k}: 텍스트 배열이 필요합니다.`);
    }
    const activityLabel = `${lesson.id}.activities`;
    if (!Array.isArray(lesson.activities) || !lesson.activities.length) {
      errors.push(`${activityLabel}: 활동 목록이 필요합니다.`);
    } else {
      const subjects = Array.isArray(lesson.subjects) ? lesson.subjects : [];
      for (const activity of lesson.activities) {
        requireText(typeof activity === 'string' ? activity : activity?.label, activityLabel);
        if (typeof activity !== 'string' && activity?.subject !== '융합' && !subjects.includes(activity?.subject)) {
          errors.push(`${activityLabel}.subject: 수업에 포함된 교과나 융합을 지정해야 합니다.`);
        }
      }
    }
    if (lesson.photoSubject !== undefined && (!lesson.photos?.length || !Array.isArray(lesson.subjects) || !lesson.subjects.includes(lesson.photoSubject))) {
      errors.push(`${lesson.id}.photoSubject: 활동 사진과 수업에 포함된 교과가 필요합니다.`);
    }
    if (!isDate(lesson.updated)) errors.push(`${lesson.id}: 올바른 updated 날짜가 필요합니다.`);
    await files(lesson, lesson.id);
    await media(lesson, lesson.id);
    validateLinks(lesson.links, lesson.status, `${lesson.id}.links`);
    await validateLinkGroups(lesson);
    await videos(lesson);
    await webApps(lesson);
    await materials(lesson);
  }
  const years = new Set();
  if (!Array.isArray(data.collections)) errors.push('collections: 배열이 필요합니다.');
  for (const book of Array.isArray(data.collections) ? data.collections : []) {
    if (!Number.isInteger(book?.year) || years.has(book.year)) {
      errors.push('자료집마다 고유한 연도가 필요합니다.');
      continue;
    }
    years.add(book.year);
    const label = `${book.year}년 자료집`;
    if (book.status === 'preparing') {
      if (book.cover || book.files?.length) errors.push(`${label}: 표지와 PDF는 공개 상태에서 등록합니다.`);
      continue;
    }
    if (book.status !== 'published') {
      errors.push(`${label}: 잘못된 공개 상태`);
      continue;
    }
    requireText(book.title, `${label}.title`);
    if (!Array.isArray(book.themes) || !book.themes.length || book.themes.some(t => typeof t !== 'string' || !t.trim())) {
      errors.push(`${label}: 주제 목록이 필요합니다.`);
    }
    if (!Array.isArray(book.files) || !book.files.some(f => f?.format === 'PDF')) errors.push(`${label}: 자료집 PDF가 필요합니다.`);
    await files(book, label);
    if (typeof book.cover !== 'string' || !/\.(webp|png|jpe?g)$/i.test(book.cover)) {
      errors.push(`${label}: 표지 이미지가 필요합니다.`);
    } else {
      await files({status: 'published', files: [{label: '표지', path: book.cover, format: path.extname(book.cover).slice(1).toUpperCase()}]}, label);
    }
  }
  if (errors.length) throw new Error(errors.join('\n'));
  return data;
}

export async function loadCatalog() {
  return validateCatalog(JSON.parse(await readFile(path.join(root, 'content/catalog.json'), 'utf8')));
}

export const visibleLessons = data => data.lessons.filter(l => l.status !== 'draft').sort((a,b) => data.parts.findIndex(p=>p.id===a.part) - data.parts.findIndex(p=>p.id===b.part) || a.order-b.order || a.id.localeCompare(b.id));
