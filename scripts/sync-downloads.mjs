import { loadCatalog } from './catalog.mjs';
import { createDownloadManifest, readDownloadBytes } from './downloads.mjs';

const manifest = await createDownloadManifest(await loadCatalog());
const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
if (!token) throw new Error('릴리즈 게시에는 GITHUB_TOKEN이 필요합니다. GitHub Actions의 다운로드 게시 작업을 사용하세요.');
const apiRoot = `https://api.github.com/repos/${manifest.repository}`;
const headers = {
  Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`,
  'X-GitHub-Api-Version': '2026-03-10', 'User-Agent': 'class-studio-downloads',
};
async function api(endpoint, { method = 'GET', body, binary, allowMissing = false } = {}) {
  const url = endpoint.startsWith('https://') ? endpoint : apiRoot + endpoint;
  if (!/^https:\/\/(api|uploads)\.github\.com\//.test(url)) throw new Error('잘못된 GitHub API 주소입니다.');
  const response = await fetch(url, {
    method, headers: { ...headers, ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(binary ? { 'Content-Type': 'application/octet-stream' } : {}) },
    body: binary || (body ? JSON.stringify(body) : undefined), signal: AbortSignal.timeout(180_000),
  });
  if (allowMissing && response.status === 404) return null;
  if (!response.ok) throw new Error(`GitHub ${method} 요청 실패 (${response.status}): ${new URL(url).pathname}`);
  return response.json();
}

let release = await api(`/releases/tags/${manifest.tag}`, { allowMissing: true });
if (!release) release = await api('/releases', { method: 'POST', body: {
  tag_name: manifest.tag, target_commitish: process.env.GITHUB_SHA || 'main',
  name: `수업공방 다운로드 자료 · ${manifest.tag.slice(10, 18)}`,
  body: '수업공방 홈페이지에서 공개 중인 지도안, 활동지, PPT와 자료집입니다.\n\n홈페이지: https://flymesaturn.github.io/class_studio/\n\n자료별 소개와 미리보기는 홈페이지에서 확인할 수 있습니다.',
  draft: true, prerelease: false,
} });
const existing = new Map();
for (let page = 1; ; page++) {
  const batch = await api(`/releases/${release.id}/assets?per_page=100&page=${page}`);
  for (const asset of batch) existing.set(asset.name, asset);
  if (batch.length < 100) break;
}
for (const file of manifest.files) {
  let asset = existing.get(file.name);
  if (!asset) {
    const url = new URL(release.upload_url.split('{')[0]);
    url.searchParams.set('name', file.name);
    url.searchParams.set('label', file.label);
    asset = await api(url.href, { method: 'POST', binary: await readDownloadBytes(file.path) });
    console.log(`Uploaded: ${file.path}`);
  }
  if (asset.state !== 'uploaded' || asset.name !== file.name || asset.size !== file.bytes || asset.digest !== `sha256:${file.sha256}`) {
    throw new Error(`릴리즈 파일의 이름·크기·내용이 일치하지 않습니다: ${file.path}`);
  }
}
if (release.draft) release = await api(`/releases/${release.id}`, { method: 'PATCH', body: { draft: false, make_latest: 'false' } });
// Check access without credentials before Pages can publish links to the release.
for (const file of manifest.files) {
  const response = await fetch(file.url, { method: 'HEAD', signal: AbortSignal.timeout(60_000) });
  if (!response.ok || Number(response.headers.get('content-length')) !== file.bytes) {
    throw new Error(`비로그인 다운로드를 확인할 수 없습니다 (${response.status}): ${file.path}`);
  }
}
console.log(`PASS: ${manifest.files.length} release assets, SHA-256, sizes and public downloads. ${release.html_url}`);
