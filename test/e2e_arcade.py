"""The six arcade minigames (runner, block blast, flappy, crossy, 2048, slice) play and score on a phone-sized screen."""
import sys,time,subprocess
from playwright.sync_api import sync_playwright
PORT=8162; B=f'http://localhost:{PORT}/index.html'; G='window.__ERGS.H.game'; errs=[]
import os
NEW=os.environ.get('GAMES','runner,blast,flappy,crossy,merge,slice').split(',')
srv=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'-d','/home/claude/xmas/dist'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(.6)
try:
  with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/google-chrome'); ctx=b.new_context(viewport={'width':1400,'height':820})
    h=ctx.new_page(); h.on('pageerror',lambda e:errs.append('host '+str(e))); h.goto(B+'?host&net=local')
    h.click('#s-mode button[data-v="race"]'); h.click('#s-teams button[data-v="2"]'); h.click('#openRoom'); h.wait_for_selector('.bigcode'); code=h.inner_text('.bigcode')
    ps=[]
    for i in range(2):
      p=ctx.new_page(); p.set_viewport_size({'width':390,'height':760}); p.on('pageerror',lambda e,i=i:errs.append(f'p{i} '+str(e))); p.on('console',lambda m,i=i: errs.append(f'p{i} {m.text}') if m.type=='error' else None)
      p.goto(B+f'?code={code}&net=local&as=gs{i}'); p.fill('#name',['Aoife','Tom'][i]); p.click('button[type=submit]'); ps.append(p)
    for p in ps: p.wait_for_selector('#lobby-name')
    h.click('#startBtn'); h.wait_for_function(f'{G}.phase==="play"',timeout=15000)
    for ev in NEW:
      h.evaluate(f'(()=>{{const g={G}; g.event=null; g.startEvent("{ev}"); g.event.phaseEnds=g.now()+300;}})()')
      ps[0].wait_for_function(f'window.__ERGS.PL.mode.indexOf("event:{ev}:live")===0',timeout=8000)
      time.sleep(1.6)
      for k in range(40):
        ps[0].evaluate("""(()=>{const els=[...document.querySelectorAll('.gt')];const el=els[Math.floor(Math.random()*els.length)];if(!el)return;const r=el.getBoundingClientRect();const x=r.left+r.width*(0.2+Math.random()*0.6),y=r.top+r.height*(0.2+Math.random()*0.6);
          const o={bubbles:true,cancelable:true,clientX:x,clientY:y,pointerId:1};el.dispatchEvent(new PointerEvent('pointerdown',o));
          if(Math.random()<0.5){const dx=(Math.random()-0.5)*160,dy=(Math.random()-0.5)*160;for(let i=1;i<=4;i++)el.dispatchEvent(new PointerEvent('pointermove',Object.assign({},o,{clientX:x+dx*i/4,clientY:y+dy*i/4})));el.dispatchEvent(new PointerEvent('pointerup',Object.assign({},o,{clientX:x+dx,clientY:y+dy})));}
          else el.dispatchEvent(new PointerEvent('pointerup',o));})()""")
        time.sleep(0.08)
      time.sleep(0.5)
      ps[0].screenshot(path=f'/tmp/A_{ev}.png')
      sc=ps[0].evaluate('window.__ERGS.PL.gs && window.__ERGS.PL.gs.score')
      time.sleep(0.4)
      hs=h.evaluate(f'{G}.players[Object.keys({G}.players)[0]].gscore')
      print(ev,'phone score',sc,'host saw',hs)
    h.evaluate(f'(()=>{{const g={G}; g.event.phaseEnds=g.now();}})()'); time.sleep(1); h.screenshot(path='/tmp/A_host_result.png')
    print('errors',errs or 'none')
finally: srv.terminate()
