(() => {
  'use strict';
  // Verified public measurement ID for the dedicated Tove Sign web stream.
  const MEASUREMENT_ID = 'G-MX5CD0QMQR';
  if (!/^G-[A-Z0-9]+$/.test(MEASUREMENT_ID)) return;
  if (location.protocol !== 'https:' || location.hostname !== 'tovesign.com') return;

  const pages = new Set(['Home','los-angeles','orange-county','san-diego','channel-letters',
    'led-lightbox-signs','monument-signs','foam-dimensional-letters','window-stickers-graphics',
    'banners-vehicle-decals','restaurant-signs','projects','anaheim','buena-park','cerritos',
    'fullerton','illuminated-business-signs','medical-office-signs','retail-store-signs',
    'shopping-center-signs','sign-replacement','storefront-sign-cost']);
  const page = document.body.dataset.service || 'Home';
  if (!pages.has(page)) return;
  const pageLocation = 'https://tovesign.com/' + (page === 'Home' ? '' : page + '/');
  const referrerHosts = new Set(['google.com','www.google.com','maps.google.com','maps.apple.com',
    'search.yahoo.com','duckduckgo.com','www.yelp.com','chatgpt.com','www.perplexity.ai',
    'gemini.google.com','copilot.microsoft.com','www.facebook.com','www.instagram.com']);
  let referrer = '';
  try {
    const url = new URL(document.referrer);
    if (referrerHosts.has(url.hostname) && url.protocol === 'https:') referrer = url.origin + '/';
    else if (url.origin === 'https://tovesign.com') {
      const slug = url.pathname.replace(/^\/|\/$/g, '') || 'Home';
      if (pages.has(slug)) referrer = url.origin + '/' + (slug === 'Home' ? '' : slug + '/');
    }
  } catch {}
  const actions = new Set(['estimate_start','draft_prepared','call','text','email','bid_email']);
  const channels = new Set(['Google Business Profile','Apple Maps','Google Maps','Google','Yelp','Bing']);
  const key = 'toveAnalyticsConsent-v1';
  let granted = false;
  let loaded = false;
  const privacyControl = () => navigator.globalPrivacyControl === true;
  const cookieConsent = {ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'};
  function readChoice() {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function saveChoice(value) {
    try { localStorage.setItem(key,value); } catch {}
  }
  // Separate the old local-only diagnostic queue from the one Google tag consumes.
  function gtag() { (window.toveMeasurementLayer ||= []).push(arguments); }
  function initialize() {
    if (loaded || !granted || privacyControl()) return;
    loaded = true;
    window['ga-disable-' + MEASUREMENT_ID] = false;
    gtag('consent','default',{...cookieConsent,analytics_storage:'denied'});
    gtag('consent','update',{...cookieConsent,analytics_storage:'granted'});
    gtag('js',new Date());
    gtag('config',MEASUREMENT_ID,{send_page_view:false,allow_google_signals:false,
      allow_ad_personalization_signals:false,page_location:pageLocation,page_referrer:referrer});
    gtag('event','page_view',{send_to:MEASUREMENT_ID,page_location:pageLocation,page_referrer:referrer});
    const tag = document.createElement('script');
    tag.async = true;
    tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + MEASUREMENT_ID + '&l=toveMeasurementLayer';
    document.head.append(tag);
  }
  function stop() {
    granted = false;
    window['ga-disable-' + MEASUREMENT_ID] = true;
    // Remove only GA cookies on the Tove Sign website.
    for (const cookie of document.cookie.split(';')) {
      const name = cookie.split('=')[0].trim();
      if (!/^_ga(?:_[A-Z0-9]+)?$/.test(name)) continue;
      document.cookie = name + '=; Max-Age=0; Path=/; Secure; SameSite=Lax';
      document.cookie = name + '=; Max-Age=0; Path=/; Domain=tovesign.com; Secure; SameSite=Lax';
    }
    if (loaded) location.reload();
  }
  window.toveAnalytics = Object.freeze({
    track(data) {
      // Never accept any form input, URL query, free text, project names or contact information.
      if (!granted || !loaded || privacyControl() || !data || !actions.has(data.action)) return;
      const event = {send_to:MEASUREMENT_ID,page_location:pageLocation,page_referrer:referrer,
        inquiry_action:data.action,landing_context:page,
        viewport:data.width === 'mobile' ? 'mobile' : 'desktop',
        reported_channel:channels.has(data.channel) ? data.channel : 'unknown'};
      if (data.action === 'estimate_start' && ['project','standard'].includes(data.estimate_entry)) {
        event.estimate_entry = data.estimate_entry;
      }
      gtag('event','tove_inquiry',event);
    }
  });
  const make = (tag,text) => {
    const el = document.createElement(tag);
    if (text) el.textContent = text;
    return el;
  };
  const style = make('style');
  style.textContent = '.tove-analytics{box-sizing:border-box;padding:10px 16px;background:#f6f5f1;color:#171e1d;border-bottom:1px solid #c9c9c2;font:14px/1.45 system-ui,sans-serif;display:flex;justify-content:center;align-items:center;gap:12px;flex-wrap:wrap}.tove-analytics[hidden]{display:none!important}.tove-analytics p{margin:0;max-width:600px;color:inherit;font:inherit}.tove-analytics a{color:inherit;text-decoration:underline}.tove-analytics button,.tove-analytics-settings{font:inherit;min-height:44px;cursor:pointer;border:1px solid currentColor;padding:8px 12px;border-radius:5px;background:transparent;color:inherit}.tove-analytics button:focus-visible,.tove-analytics-settings:focus-visible{outline:2px solid #1d6ba8;outline-offset:3px}.tove-analytics-settings{font-size:13px;justify-self:start;align-self:start}';
  document.head.append(style);
  const notice = make('aside');
  notice.className = 'tove-analytics';
  notice.setAttribute('aria-label','Website analytics preferences');
  const message = make('p','With your permission, Google Analytics uses analytics cookies and page and interaction data to help us improve this site. Your choice does not affect estimates. We do not send estimate details or message contents to Analytics. You can change your choice in Analytics preferences. ');
  const policy = make('a','Privacy policy');
  policy.href = '/privacy-policy/';
  message.append(policy);
  const allow = make('button','Allow analytics');
  const decline = make('button','No thanks');
  allow.type = decline.type = 'button';
  const settings = make('button','Analytics preferences');
  settings.type = 'button';
  settings.className = 'tove-analytics-settings';
  settings.setAttribute('aria-expanded','false');
  notice.id = 'tove-analytics-preferences';
  settings.setAttribute('aria-controls',notice.id);
  notice.append(message,allow,decline);
  const header = document.querySelector('header');
  if (header) header.after(notice);
  else document.body.prepend(notice);
  (document.querySelector('footer') || document.body).append(settings);
  function show(open) {
    notice.hidden = !open;
    settings.setAttribute('aria-expanded',String(open));
  }
  let openedFromSettings = false;
  function choose(value) {
    saveChoice(value);
    if (value === 'granted' && !privacyControl()) {
      granted = true;
      initialize();
    } else stop();
    show(false);
    if (openedFromSettings) settings.focus();
    else {
      const next = document.querySelector('main h1') || document.querySelector('h1');
      if (next) { next.setAttribute('tabindex','-1'); next.focus({preventScroll:true}); }
    }
    openedFromSettings = false;
  }
  allow.addEventListener('click',()=>choose('granted'));
  decline.addEventListener('click',()=>choose('denied'));
  settings.addEventListener('click',()=>{
    show(notice.hidden);
    openedFromSettings = !notice.hidden;
    if (openedFromSettings) decline.focus();
  });
  if (privacyControl()) {
    message.textContent = 'Analytics is off because your browser has enabled Global Privacy Control.';
    allow.hidden = true;
    stop();
    show(false);
  } else {
    const previous = readChoice();
    show(previous !== 'granted' && previous !== 'denied');
    if (previous === 'granted') {
      granted = true;
      initialize();
    }
  }
})();
