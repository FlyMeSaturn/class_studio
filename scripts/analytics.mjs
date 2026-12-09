import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { root, origin, base } from './catalog.mjs';

export function validateAnalytics(config) {
  if (!config || typeof config !== 'object' || Array.isArray(config)) throw new Error('방문 통계 설정이 필요합니다.');
  const measurementId = config.measurementId;
  if (measurementId === null) return { measurementId: null };
  if (typeof measurementId !== 'string' || !/^G-[A-Z0-9]{6,20}$/.test(measurementId)) {
    throw new Error('Google Analytics 측정 ID는 G-로 시작하는 영문 대문자·숫자여야 합니다.');
  }
  return { measurementId };
}

export async function loadAnalytics() {
  return validateAnalytics(JSON.parse(await readFile(path.join(root, 'content/analytics.json'), 'utf8')));
}

export function analyticsTag(config) {
  const { measurementId } = validateAnalytics(config);
  if (!measurementId) return '';
  return `<script data-analytics="ga4" data-measurement-id="${measurementId}">
(() => {
  if (window.location.origin !== ${JSON.stringify(origin)} || !window.location.pathname.startsWith(${JSON.stringify(base)})) return;
  try { if (window.localStorage?.getItem('class_studio_analytics_disabled') === 'true') return; } catch { return; }
  if (window.__classStudioAnalyticsLoaded) return;
  window.__classStudioAnalyticsLoaded = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  let referrer = '';
  try {
    const source = new URL(document.referrer);
    if (source.protocol === 'https:' || source.protocol === 'http:') {
      referrer = source.origin === window.location.origin ? source.origin + source.pathname : source.origin + '/';
    }
  } catch {}
  window.gtag('js', new Date());
  window.gtag('config', ${JSON.stringify(measurementId)}, {
    page_location: window.location.origin + window.location.pathname,
    page_referrer: referrer,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    cookie_prefix: 'class_studio',
    cookie_path: ${JSON.stringify(base)},
    send_page_view: true
  });
  const tag = document.createElement('script');
  tag.async = true;
  tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + ${JSON.stringify(measurementId)};
  document.head.appendChild(tag);
})();
</script>`;
}
