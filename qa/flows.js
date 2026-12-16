const puppeteer = require('puppeteer-core');
const BASE = 'http://localhost:8090';
const results = [];
function check(name, cond, detail = '') { results.push({ name, pass: !!cond, detail }); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fresh(b, { perm, prompt, splash = false } = {}) {
  const ctx = await b.createBrowserContext();
  const p = await ctx.newPage();
  await p.setViewport({ width: 390, height: 900 });
  await p.evaluateOnNewDocument((perm, prompt, splash) => {
    if (perm) globalThis.__qaPermission = perm;
    if (prompt) globalThis.__qaPromptResult = prompt;
    if (!splash) globalThis.__qaSkipSplash = true;
  }, perm, prompt, splash);
  p.on('pageerror', (e) => results.push({ name: 'pageerror', pass: false, detail: e.message }));
  return { ctx, p };
}
async function go(p, path) { await p.goto(BASE + path, { waitUntil: 'networkidle0' }); await sleep(600); }
async function hasText(p, t) { return p.evaluate((t) => document.body.innerText.toLowerCase().includes(t.toLowerCase()), t); }
async function click(p, t) {
  const els = await p.$$(`xpath/.//*[normalize-space(text())="${t}"]`);
  if (!els.length) throw new Error('no element: ' + t);
  await els[els.length - 1].click();
  await sleep(500);
}
async function events(p) { return p.evaluate(() => JSON.parse(localStorage.getItem('voltway.events') || '[]').reverse()); }
async function notify(p, path, { any = false } = {}) {
  await go(p, path);
  await click(p, "Notify me when it's back");
  if (any) await click(p, 'Any colour');
  await click(p, 'Notify me');
}

(async () => {
  const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
  // A: Not now, re-ask once, then cap
  {
    const { ctx, p } = await fresh(b, { perm: 'undetermined' });
    await notify(p, '/product/apex?size=L&colour=blood-red');
    check('A1 primer shown on first notify-me', await hasText(p, 'Be first when'));
    await click(p, 'Not now');
    check('A2 Not now -> in-app confirmation', await hasText(p, 'No problem'));
    await go(p, '/');
    check('A3 list shows watched sizes banner', await hasText(p, 'Watching 1 size'));
    await notify(p, '/product/traverse?size=M&colour=blood-red');
    check('A4 primer re-asked on later notify-me', await hasText(p, 'Be first when'));
    await click(p, 'Not now');
    await notify(p, '/product/ridgeline?size=XL&colour=stealth-black');
    check('A5 no third primer (cap = 2)', !(await hasText(p, 'Be first when')) && (await hasText(p, 'No problem')));
    const ev = await events(p);
    const names = ev.map((e) => e.event_name);
    check('A6 first event is app_opened', names[0] === 'app_opened', names.slice(0, 3).join(','));
    check('A7 push_primer_shown x2', names.filter((n) => n === 'push_primer_shown').length === 2);
    check('A8 push_primer_dismissed x2', names.filter((n) => n === 'push_primer_dismissed').length === 2);
    check('A9 notify_me_tapped x3 with size + colour_preference', ev.filter((e) => e.event_name === 'notify_me_tapped' && e.params.size && e.params.colour_preference).length === 3);
    check('A10 OS prompt never requested after Not now', !names.includes('push_permission_result'));
    check('A11 every event has anon device_id, session_id, ISO timestamp', ev.every((e) => /^[0-9a-f-]{36}$/.test(e.device_id) && e.session_id && !isNaN(Date.parse(e.timestamp))));
    const vi = ev.find((e) => e.event_name === 'view_item');
    check('A12 view_item params', vi && vi.params.item_id === 'apex' && vi.params.price === 5499 && vi.params.currency === 'GBP' && vi.params.size === 'L' && vi.params.colour === 'blood-red', JSON.stringify(vi && vi.params));
    check('A13 view_item_list fired', names.includes('view_item_list'));
    await ctx.close();
  }
  // B: accept -> granted
  {
    const { ctx, p } = await fresh(b, { perm: 'undetermined', prompt: 'granted' });
    await notify(p, '/product/apex?size=L&colour=blood-red', { any: true });
    await click(p, 'Turn on alerts');
    check('B1 granted -> confirmation', await hasText(p, "Done. We'll tell you"));
    const ev = await events(p);
    const by = (n) => ev.find((e) => e.event_name === n);
    check('B2 push_primer_accepted', !!by('push_primer_accepted'));
    check('B3 push_permission_result granted', by('push_permission_result')?.params.status === 'granted');
    const ns = by('notification_scheduled');
    check('B4 notification_scheduled with campaign, delay, deep link', ns && ns.params.campaign === 'back_in_stock' && ns.params.delay_seconds === 10 && String(ns.params.deep_link).includes('/product/apex'), JSON.stringify(ns && ns.params));
    check('B5 any colour -> other colour restocked', ns && ns.params.colour === 'stealth-black');
    await sleep(10000);
    await go(p, '/product/apex?size=L&colour=stealth-black&source=notification');
    check('B6 after restock: variant in stock, preselected, banner', (await hasText(p, "It's back: size L in Stealth Black")) && (await hasText(p, 'Add to basket')));
    await p.evaluateOnNewDocument(() => { globalThis.__qaPermission = 'granted'; }); // OS remembers the grant
    await notify(p, '/product/traverse?size=M&colour=blood-red');
    check('B7 granted user skips primer next time', (await hasText(p, "Done. We'll tell you")) && !(await hasText(p, 'Be first when')));
    await ctx.close();
  }
  // C: accept -> OS denied
  {
    const { ctx, p } = await fresh(b, { perm: 'undetermined', prompt: 'denied' });
    await notify(p, '/product/apex?size=L&colour=blood-red');
    await click(p, 'Turn on alerts');
    check('C1 OS denied -> Settings card, request kept', (await hasText(p, 'Notifications are off')) && (await hasText(p, 'Open Settings')));
    const ev = await events(p);
    check('C2 push_permission_result denied', ev.some((e) => e.event_name === 'push_permission_result' && e.params.status === 'denied'));
    await p.evaluateOnNewDocument(() => { globalThis.__qaPermission = 'denied'; }); // OS remembers the denial
    await notify(p, '/product/traverse?size=M&colour=blood-red');
    check('C3 denied user never re-primed', !(await hasText(p, 'Be first when')) && (await hasText(p, 'Notifications are off')));
    await ctx.close();
  }
  // D: deep links
  {
    const { ctx, p } = await fresh(b);
    await go(p, '/product/ridgeline?size=XL&colour=mercury-silver');
    check('D1 deep link preselects variant', (await hasText(p, 'Colour · Mercury Silver')) && (await hasText(p, 'Add to basket')));
    await go(p, '/product/doesnotexist?size=L');
    check('D2 unknown product -> safe fallback', await hasText(p, "We couldn't find that bike"));
    await go(p, '/product/apex?size=XXL&colour=%3Cimg%20src=x%20onerror=alert(1)%3E');
    check('D3 invalid size/colour ignored, defaults used', (await hasText(p, 'Colour · Blood Red')) && (await hasText(p, 'Select a frame size')));
    check('D4 no injected markup rendered', await p.evaluate(() => !document.querySelector('img[src="x"]')));
    await go(p, '/product/apex?size=L&colour=blood-red&source=notification');
    check('D5 spoofed source=notification shows no false restock', !(await hasText(p, "It's back: size")));
    await ctx.close();
  }
  // F: product page accordions
  {
    const { ctx, p } = await fresh(b);
    await go(p, '/product/apex?size=S&colour=blood-red');
    check('F1 Specification open by default', (await hasText(p, '250 W rear hub, 40 Nm')));
    check('F2 FAQ, Warranty, Cycle to Work, Finance closed by default', !(await hasText(p, 'Do I need a licence')) && !(await hasText(p, 'Lifetime, original owner')) && !(await hasText(p, 'Basic-rate taxpayer')) && !(await hasText(p, '0% APR')));
    await click(p, 'FAQ');
    check('F3 FAQ opens on tap', await hasText(p, 'Do I need a licence'));
    await click(p, 'Cycle to Work Schemes');
    check('F4 Cycle to Work shows product-specific saving (28% of £5,499 = £1,540)', await hasText(p, '£1,540'));
    await click(p, 'Finance');
    check('F5 Finance shows 12-month price (£459/month)', await hasText(p, '£459/month'));
    await click(p, 'Specification');
    check('F6 Specification closes on tap', !(await hasText(p, '250 W rear hub, 40 Nm')));
    await ctx.close();
  }
  // G: sticky footer CTA
  {
    const { ctx, p } = await fresh(b, { perm: 'undetermined' });
    const sticky = () => p.evaluate(() => !!document.querySelector('[data-testid="sticky-cta"]'));
    const stickyText = () => p.evaluate(() => document.querySelector('[data-testid="sticky-cta"]')?.innerText || '');
    const scrollDown = async () => { await p.mouse.move(200, 500); await p.mouse.wheel({ deltaY: 1400 }); await sleep(800); };
    await go(p, '/product/apex?size=S&colour=blood-red');
    check('G1 sticky footer hidden while in-page CTA is visible', !(await sticky()));
    await scrollDown();
    const t = await stickyText();
    check('G2 sticky footer appears on scroll with price, variant and Add to basket', t.includes('£5,499') && t.includes('S · Blood Red') && t.includes('Add to basket'), t);
    await go(p, '/product/apex?size=L&colour=blood-red');
    await scrollDown();
    check('G3 sold-out variant: sticky shows Notify me', (await stickyText()).includes('Notify me'));
    await click(p, 'Notify me');
    check('G4 sticky Notify me opens the notify-me sheet', await hasText(p, "Get told when it's back"));
    await go(p, '/product/apex?colour=blood-red');
    await scrollDown();
    check('G5 no size selected: sticky shows Select size', (await stickyText()).includes('Select size'));
    await ctx.close();
  }
  // H: splash, tabs, basket, account
  {
    const { ctx, p } = await fresh(b, { splash: true });
    const has = (id) => p.evaluate((id) => !!document.querySelector(`[data-testid="${id}"]`), id);
    await p.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
    await sleep(800);
    check('H1 brand splash shows on load with strapline', (await has('brand-splash')) && (await hasText(p, 'Find your Voltway')));
    await sleep(2600);
    check('H2 splash hands off to the Bikes home screen', !(await has('brand-splash')) && (await hasText(p, 'Ride further')));
    await ctx.close();
  }
  {
    const { ctx, p } = await fresh(b);
    const has = (id) => p.evaluate((id) => !!document.querySelector(`[data-testid="${id}"]`), id);
    await go(p, '/');
    check('H3 tab bar shows Workshop, Bikes, Parts, Basket', (await hasText(p, 'Workshop')) && (await hasText(p, 'Parts')) && (await hasText(p, 'Basket')));
    await click(p, 'Workshop');
    check('H4 Workshop tab shows services', await hasText(p, 'E-bike service'));
    await click(p, 'Parts');
    check('H5 Parts tab shows catalogue preview', await hasText(p, 'Parts shop coming soon'));
    await click(p, 'Basket');
    check('H6 Basket empty state', await hasText(p, 'Your basket is empty'));
    await go(p, '/product/apex?size=S&colour=blood-red');
    await click(p, 'Add to basket');
    check('H7 Add to basket confirms', await hasText(p, 'Added to basket'));
    const ev = await events(p);
    const atc = ev.find((e) => e.event_name === 'add_to_cart');
    check('H8 add_to_cart event with item, size, colour, price, GBP, quantity', atc && atc.params.item_id === 'apex' && atc.params.size === 'S' && atc.params.colour === 'blood-red' && atc.params.price === 5499 && atc.params.currency === 'GBP' && atc.params.quantity === 1, JSON.stringify(atc && atc.params));
    await go(p, '/basket');
    check('H9 Basket lists the item with subtotal', (await has('basket-line')) && (await hasText(p, 'Size S · Blood Red')) && (await hasText(p, '£5,499')));
    check('H10 Basket tab shows a count badge', await p.evaluate(() => [...document.querySelectorAll('div')].some((d) => d.innerText === '1' && getComputedStyle(d).backgroundColor === 'rgb(179, 18, 27)')));
    await click(p, 'Remove');
    check('H11 Remove empties the basket', await hasText(p, 'Your basket is empty'));
    await go(p, '/');
    await p.click('[data-testid="account-button"]');
    await sleep(800);
    check('H12 account icon opens a disabled coming-soon sheet', (await hasText(p, 'Sign in or create an account')) && (await hasText(p, 'Coming soon')));
    check('H13 sign-in fields are not editable', await p.evaluate(() => [...document.querySelectorAll('input')].every((i) => i.readOnly || i.disabled)));
    await go(p, '/product/apex?size=S&colour=blood-red');
    check('H14 product page also has the account icon', await has('account-button'));
    await ctx.close();
  }
  // E: event log and reset
  {
    const { ctx, p } = await fresh(b, { perm: 'undetermined' });
    await notify(p, '/product/apex?size=L&colour=blood-red');
    await click(p, 'Not now');
    await go(p, '/debug');
    check('E1 debug screen lists events', (await hasText(p, 'notify_me_tapped')) && (await hasText(p, 'push_primer_dismissed')));
    check('E2 device id shown (not pending)', !(await hasText(p, 'pending')));
    await click(p, 'Reset demo');
    await sleep(500);
    check('E3 reset clears alerts and primer', await hasText(p, '0 / 0'));
    const ls = await p.evaluate(() => JSON.stringify(localStorage));
    check('E4 no PII-like fields stored', !/email|phone|"lat|"lng|address/i.test(ls));
    await ctx.close();
  }
  await b.close();
  for (const r of results) console.log((r.pass ? 'PASS ' : 'FAIL ') + r.name + (r.pass ? '' : '  ' + r.detail));
  console.log(`${results.filter((r) => r.pass).length}/${results.length} passed`);
})().catch((e) => {
  console.error('FATAL', e.message);
  for (const r of results) console.log((r.pass ? 'PASS ' : 'FAIL ') + r.name + ' ' + r.detail);
});
