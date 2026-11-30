import {supabase} from './content';

type EventName = 'whatsapp' | 'booking' | 'procedure_view' | 'directions' | 'instagram';
type Tags = Window & {dataLayer?: unknown[]; fbq?: ((...args: unknown[])=>void) & {callMethod?: (...args: unknown[])=>void;queue?: unknown[][];loaded?: boolean;version?: string}};
const storageKey = 'elevate-consent';
const gtm = import.meta.env.VITE_GTM_ID || '';
const ga = import.meta.env.VITE_GA4_ID || '';
const meta = import.meta.env.VITE_META_PIXEL_ID || '';
export const measurementsEnabled = Boolean(gtm || ga || meta || import.meta.env.VITE_CLICK_METRICS === 'true');
let started = false;

export function consent() {
  try { return localStorage.getItem(storageKey); } catch { return null; }
}
function script(src: string) {
  const tag = document.createElement('script');
  tag.async = true;
  tag.src = src;
  document.head.append(tag);
}
export function startMetrics() {
  if (consent() !== 'yes' || !measurementsEnabled || started) return;
  started = true;
  const browser = window as Tags;
  const hasGtm = /^GTM-[A-Z0-9]+$/.test(gtm);
  if (hasGtm) {
    (browser.dataLayer ??= []).push({'gtm.start':Date.now(), event:'gtm.js'});
    script('https://www.googletagmanager.com/gtm.js?id=' + gtm);
  } else if (/^G-[A-Z0-9]+$/.test(ga)) {
    function gtag(...args: unknown[]) { (browser.dataLayer ??= []).push(args); }
    gtag('js', new Date());
    gtag('config', ga, {send_page_view:false, allow_google_signals:false});
    script('https://www.googletagmanager.com/gtag/js?id=' + ga);
  }
  if (!hasGtm && /^\d+$/.test(meta)) {
    const pixel: NonNullable<Tags['fbq']> = function (...args) {
      if (pixel.callMethod) pixel.callMethod(...args);
      else pixel.queue?.push(args);
    };
    pixel.queue = [];
    pixel.loaded = true;
    pixel.version = '2.0';
    browser.fbq = pixel;
    pixel('init', meta);
    script('https://connect.facebook.net/en_US/fbevents.js');
  }
}
export function setConsent(allow: boolean) {
  try {localStorage.setItem(storageKey, allow ? 'yes' : 'no');} catch {return;}
  if (allow) startMetrics();
  if (!allow && started) window.location.reload();
}
export function track(event: EventName) {
  if (consent() !== 'yes' || !measurementsEnabled) return;
  const browser = window as Tags;
  // Keep procedure pages out of third-party event payloads and tag execution.
  if (event !== 'procedure_view' && !/^\/procedimentos\//.test(window.location.pathname)) {
    startMetrics();
    if (gtm) browser.dataLayer?.push({event:'elevate_' + event});
    else {
      if (ga) browser.dataLayer?.push(['event','elevate_' + event]);
      browser.fbq?.('trackCustom','elevate_' + event);
    }
  }
  if (import.meta.env.VITE_CLICK_METRICS === 'true' && supabase) {
    void supabase.from('site_events').insert({event}).then(() => undefined);
  }
}
