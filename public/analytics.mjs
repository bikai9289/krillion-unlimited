const el = document.getElementById('runtime-config');
let runtime = {};
try { runtime = el ? JSON.parse(el.textContent || '{}') : {}; } catch {}

const allowed = location.hostname === 'krillion-unlimited.app' && !navigator.webdriver && !runtime.local;
function loadScript(src) {
  const s = document.createElement('script');
  s.async = true;
  s.src = src;
  document.head.append(s);
}

if (allowed) {
  if (runtime.plausible) {
    window.plausible = window.plausible || function () { (window.plausible.q = window.plausible.q || []).push(arguments); };
    window.plausible.init = function (o) { window.plausible.o = o || {}; };
    window.plausible.init();
    loadScript(runtime.plausible);
  }
  if (runtime.ga4) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', runtime.ga4, { anonymize_ip: true });
    loadScript('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(runtime.ga4));
  }
  if (runtime.clarity) {
    window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
    loadScript('https://www.clarity.ms/tag/' + encodeURIComponent(runtime.clarity));
  }
}

export function track(name, props = {}) {
  const eventName = String(name).toLowerCase().replace(/[^a-z0-9_]/g, '_');
  const entry = { name: eventName, props: { ...props }, at: Date.now() };
  window.__ku_events = window.__ku_events || [];
  window.__ku_events.push(entry);
  if (window.__ku_events.length > 100) window.__ku_events.shift();
  if (!allowed) return;
  window.plausible?.(name, { props });
  window.gtag?.('event', eventName, props);
  window.clarity?.('event', eventName);
}

document.addEventListener('click', e => {
  const cta = e.target.closest?.('[data-cta]');
  if (cta) {
    track('cta_clicked', { placement: cta.dataset.cta || 'unknown', path: location.pathname });
    return;
  }
  const link = e.target.closest?.('a[href]');
  if (link) {
    try {
      const target = new URL(link.getAttribute('href'), location.origin);
      if (target.origin === location.origin && target.pathname === '/' && target.searchParams.get('play') === '1') {
        track('cta_clicked', { placement: 'inline-play', path: location.pathname });
      }
    } catch {}
  }
});
