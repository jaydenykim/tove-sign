(() => {
  const form = document.querySelector('#estimate');
  if (!form) return;
  const page = document.body.dataset.service || 'Home';
  const width = matchMedia('(max-width: 760px)').matches ? 'mobile' : 'desktop';
  let channel = '';
  try {
    const query = new URLSearchParams(location.search);
    const host = document.referrer ? new URL(document.referrer).hostname : '';
    if (query.get('utm_source') === 'google' && query.get('utm_campaign') === 'business_profile') channel = 'Google Business Profile';
    else if (host === 'maps.apple.com') channel = 'Apple Maps';
    else if (host === 'maps.google.com') channel = 'Google Maps';
    else if (host === 'www.bing.com') channel = 'Bing';
    else if (host === 'www.google.com') channel = 'Google';
    else if (host === 'www.yelp.com') channel = 'Yelp';
    if (channel) sessionStorage.setItem('toveChannel',channel);
    else if (host === location.hostname) channel = sessionStorage.getItem('toveChannel') || '';
    else sessionStorage.removeItem('toveChannel');
  } catch {}
  const origin = page + ' / ' + width + (channel ? ' / Via ' + channel : '');
  const email = (subject, body) => 'mailto:yong@tovesign.com?subject=' +
    encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  const sms = message => 'sms:+17143934452' +
    (/iPhone|iPad|iPod/.test(navigator.userAgent) ? '&' : '?') + 'body=' + encodeURIComponent(message);
  const item = form.elements.kind;
  const subject = item.value === 'Help me choose' ? 'a sign' : item.value.toLowerCase();
  document.querySelectorAll('a[href^="sms:"]').forEach(a => {
    a.href = sms('Hi Tove Sign, I need pricing for ' + subject + ' at [business] in [city]. Target date: [date or flexible].\nTove Sign website / ' + origin);
  });
  document.querySelectorAll('[data-bid]').forEach(a => {
    a.href = email('Signage bid | [Project] | [City] | Due [Date]',
      'Project and address: \nBid deadline: \nScope (fabrication, installation or both): \nPlans or drawing link: \nSite contact: \n\nTove Sign website / ' + origin);
  });
  document.querySelectorAll('[data-project]').forEach(a => {
    a.addEventListener('click', () => {
      item.value = a.dataset.project;
      item.dispatchEvent(new Event('change'));
      form.elements.reference.value = a.dataset.example;
      document.querySelector('#chosen').textContent = 'Reference: ' + a.dataset.example;
    });
  });
  item.addEventListener('change', () => {
    form.elements.reference.value = '';
    document.querySelector('#chosen').textContent = '';
  });
  const result = document.querySelector('#preview');
  const draft = document.querySelector('#draft');
  const status = document.querySelector('#copyStatus');
  form.addEventListener('input', () => { result.hidden = true; });
  form.addEventListener('change', () => { result.hidden = true; });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const parts = [];
    for (const [key,val] of new FormData(form)) {
      if (val.trim()) parts.push(({business:'Business',city:'Project city',kind:'Sign',reference:'Reference',timing:'Target date',contact:'Contact',source:'Found you through',notes:'Details'})[key] + ': ' + val.trim());
    }
    draft.value = 'Hi Tove Sign, please send pricing and next steps for this project.\n\n' +
      parts.join('\n') + '\n\nTove Sign website / ' + origin;
    const title = 'Sign estimate | ' + form.elements.city.value.trim() + ' | ' + item.value;
    document.querySelector('#mail').href = email(title,draft.value);
    document.querySelector('#textDraft').href = sms(draft.value);
    status.textContent = '';
    result.hidden = false;
    result.focus({preventScroll:true});
    result.scrollIntoView({block:'center'});
  });
  document.querySelector('#copyDraft').onclick = async () => {
    try {
      await navigator.clipboard.writeText(draft.value);
      status.textContent = 'Copied. Paste into an email to yong@tovesign.com.';
    } catch {
      draft.focus(); draft.select();
      status.textContent = 'Select Copy, then paste into your email.';
    }
  };
  form.hidden = false;
  // Optional analytics hook. Never include any form fields or message contents.
  function track(action, estimateEntry = null) {
    // Clear the entry on other actions so a previous click cannot carry over.
    const event = {event:'tove_inquiry',action,page,width,channel,estimate_entry:estimateEntry};
    (window.dataLayer ||= []).push(event);
    window.toveAnalytics?.track(event);
  }
  document.addEventListener('click',e=>{
    const a=e.target.closest('a');
    if(!a) return;
    const action=a.hasAttribute('data-bid')?'bid_email':({'sms:':'text','mailto:':'email','tel:':'call'})[a.protocol] ||
      (a.hash==='#quote'?'estimate_start':'');
    if (action === 'estimate_start') {
      track(action, a.hasAttribute('data-project') ? 'project' : 'standard');
    } else if (action) {
      track(action);
    }
  });
  form.addEventListener('submit',()=>track('draft_prepared'));
})();
if ('IntersectionObserver' in window) {
  const bar = document.querySelector('.bar');
  const visibility = new Map();
  const observer = new IntersectionObserver(entries=>{
    entries.forEach(entry=>visibility.set(entry.target,entry.isIntersecting));
    bar.classList.toggle('covered',[...visibility.values()].some(Boolean));
  });
  document.querySelectorAll('.actions,.quoteBox').forEach(el=>observer.observe(el));
}
