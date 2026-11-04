"""Client account UI tests with a stand-in for the Supabase client (no network needed).
Serve public/ on :8780 first."""
import asyncio, json
from playwright.async_api import async_playwright
BASE = 'http://localhost:8780/'
MOCK = r"""
window.supabase = { createClient: function (url, key, opts) {
  var st = window.__sb = window.__sb || { user: null, otp: [], inserted: [], deleted: [] };
  function q(table) {
    var rows = { profiles: { full_name: 'Thandi M' },
      builds: [{ id: 'b1', code: 'KHA28-214000', name: null, created_at: '2026-10-01T10:00:00Z' }],
      commissions: [{ id: 'c1', title: 'Project A28 · No. 01', stage: 'Bodywork', build_code: 'KHA28-214000', created_at: '2026-09-01T10:00:00Z',
        commission_updates: [{ id: 'u1', stage: 'Chassis', body: 'Monocoque <b>cured</b>.', created_at: '2026-09-10T10:00:00Z' }] }] }[table];
    var b = { _single: false, select: function () { return b; }, eq: function () { return b; }, order: function () { return b; },
      maybeSingle: function () { b._single = true; return b; },
      insert: function (r) { st.inserted.push(r); return Promise.resolve({ error: null }); },
      delete: function () { return { eq: function (k, v) { st.deleted.push(v); return Promise.resolve({ error: null }); } }; },
      then: function (ok, no) { var d = b._single ? (table === 'builds' ? null : rows) : rows; return Promise.resolve({ data: d, error: null }).then(ok, no); } };
    return b;
  }
  return { auth: {
      getSession: function () { return Promise.resolve({ data: { session: st.user ? { user: st.user } : null } }); },
      signInWithOtp: function (a) { st.otp.push(a); return Promise.resolve({ error: { status: 422, message: 'Signups not allowed for otp' } }); },
      signOut: function () { st.user = null; try { localStorage.removeItem('kh.session'); } catch (e) {} return Promise.resolve({}); } },
    from: q };
} };
"""
results = []
def check(name, ok, extra=''):
    results.append(ok); print('PASS' if ok else 'FAIL', name, extra)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for dev in ['desk', 'phone']:
            ctx = await b.new_context(**(p.devices['iPhone 13'] if dev == 'phone' else {'viewport': {'width': 1440, 'height': 900}}), service_workers='block')
            hosts = set()
            ctx.on('request', lambda r: hosts.add(r.url.split('/')[2]))
            await ctx.route('**/vendor/supabase.js', lambda r: r.fulfill(body=MOCK, content_type='application/javascript'))
            pg = await ctx.new_page(); errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)))
            # sign-in: same message whether or not the address has an account
            await pg.goto(BASE + 'signin.html'); await pg.wait_for_timeout(500)
            await pg.click('#signinForm button[type=submit]')
            check(f'{dev} signin validates email', await pg.is_visible('#sEmailErr'))
            await pg.fill('#sEmail', 'client@example.com'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(400)
            check(f'{dev} signin shows neutral sent message', await pg.is_visible('#signinSent') and 'client@example.com' in await pg.inner_text('#signinSent'))
            otp = await pg.evaluate('window.__sb.otp[0]')
            check(f'{dev} signin never creates accounts', otp['options']['shouldCreateUser'] is False and otp['options']['emailRedirectTo'].endswith('portal.html'), json.dumps(otp))
            # portal signed out
            await pg.goto(BASE + 'portal.html'); await pg.wait_for_timeout(500)
            check(f'{dev} portal asks to sign in when signed out', await pg.is_visible('#pOut') and not await pg.is_visible('#pIn'))
            # ordinary pages never load the sign-in code
            await pg.goto(BASE + 'marque.html'); await pg.wait_for_timeout(800)
            check(f'{dev} public pages do not load sign-in code', await pg.evaluate('!window.supabase'))
            # signed in
            await ctx.add_init_script("try{localStorage.setItem('kh.session','x')}catch(e){}; window.__sb={user:{id:'u-1',email:'client@example.com'},otp:[],inserted:[],deleted:[]};")
            await pg.goto(BASE + 'portal.html'); await pg.wait_for_timeout(600)
            check(f'{dev} portal shows client', await pg.is_visible('#pIn') and (await pg.text_content('#pName')).strip() == 'Thandi M')
            check(f'{dev} portal has no saved-builds section', await pg.locator('#pBuilds').count() == 0)
            txt = await pg.inner_text('#pComms')
            check(f'{dev} portal shows commission and updates as text', 'bodywork' in txt.lower() and 'Monocoque <b>cured</b>.' in txt, txt[:120])
            await pg.goto(BASE + 'portal.html'); await pg.wait_for_timeout(500)
            async with pg.expect_navigation(url='**/signin.html') as nav:
                await pg.click('#pSignOut')
            check(f'{dev} sign out returns to sign in', 'signin' in (await nav.value).url)
            check(f'{dev} no third-party requests', hosts <= {'localhost:8780'}, str(hosts))
            check(f'{dev} no script errors', not errs, str(errs))
            await ctx.close()
        await b.close()
    print(f'\n{sum(results)}/{len(results)} account checks passed')
asyncio.run(main())
