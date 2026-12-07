"""Every season re-themes the teacher and pupil screens: title, team names, currency, words; no Christmas words left, no errors."""
import sys,time,subprocess
from playwright.sync_api import sync_playwright
PORT=8142; B=f'http://localhost:{PORT}/index.html'; G='window.__ERGS.H.game'; errs=[]
srv=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'-d','/home/claude/xmas/dist'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(.6)
seasons=sys.argv[1:] or ['halloween','spring','summer','autumn','winter','christmas']
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome')
    for sid in seasons:
      ctx=b.new_context(viewport={'width':1400,'height':820}); h=ctx.new_page(); h.on('pageerror',lambda e:errs.append(str(e)))
      h.goto(B+'?host&net=local&nosw'); h.click(f'#s-season button[data-v="{sid}"]'); h.click('#s-gfx button[data-v="2d"]'); time.sleep(0.4)
      h.screenshot(path=f'/home/claude/xmas/shots/S_{sid}_setup.png')
      h.click('#openRoom'); h.wait_for_selector('.bigcode'); code=h.inner_text('.bigcode')
      p=ctx.new_page(); p.set_viewport_size({'width':390,'height':780}); p.on('pageerror',lambda e:errs.append(str(e)))
      p.goto(B+f'?code={code}&net=local&as=ss{sid}&nosw'); p.fill('#name','Aoife'); p.click('button[type=submit]'); p.wait_for_selector('#lobby-name')
      time.sleep(0.8); h.screenshot(path=f'/home/claude/xmas/shots/S_{sid}_lobby.png'); p.screenshot(path=f'/home/claude/xmas/shots/S_{sid}_phone_lobby.png')
      h.bring_to_front(); h.click('#startBtn'); h.wait_for_function(f'{G}.phase==="play"',timeout=15000); time.sleep(1.5)
      p.screenshot(path=f'/home/claude/xmas/shots/S_{sid}_phone_play.png')
      txt=p.inner_text('body')+h.inner_text('body')
      leaks=[] if sid=='christmas' else [w for w in (['Grinch','Santa','Christmas','present'] + ([] if sid=='winter' else ['snowflake'])) if w in txt]
      assert p.evaluate('window.__ERGS.PL.view.season') == sid, sid
      assert not leaks, (sid, leaks)
      print(sid,'season view:',p.evaluate('window.__ERGS.PL.view.season'),'| leftover words:',leaks)
      ctx.close()
    print('errors',errs or 'none')
    assert not errs
finally: srv.terminate()

print('SEASONS E2E PASSED')
