const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawn } = require('node:child_process');
const root = __dirname;
const {pathToFileURL,fileURLToPath}=require('node:url');
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-qa-'));
const mime = {'.html':'text/html','.css':'text/css','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.pdf':'application/pdf','.woff2':'font/woff2'};
const server = http.createServer((req,res)=>{
  let p;
  try { p = path.resolve(root, '.' + decodeURIComponent(new URL(req.url,'http://localhost').pathname)); } catch {res.writeHead(400).end();return;}
  if (!p.startsWith(root + path.sep) && p !== root) {res.writeHead(403).end();return;}
  if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p=path.join(p,'index.html');
  fs.readFile(p,(err,data)=>{if(err){res.writeHead(404).end();return;}res.writeHead(200,{'Content-Type':mime[path.extname(p).toLowerCase()] || 'application/octet-stream'}).end(data);});
});
const delay = ms => new Promise(r=>setTimeout(r,ms));
async function main(){
  const candidates=[process.env.EDGE_PATH,'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe','C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'].filter(Boolean);
  const browser=candidates.find(p=>fs.existsSync(p));
  if(!browser) throw Error('Set EDGE_PATH to a Chromium executable');
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const base=process.env.FILE_MODE ? pathToFileURL(root).href : 'http://127.0.0.1:'+server.address().port;
  const profile=path.join(scratch,'profile');
  const proc=spawn(browser,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:process.env.QA_DEBUG?'inherit':'ignore'});
  let ws;
  try {
    const portFile=path.join(profile,'DevToolsActivePort');
    for(let i=0;i<100&&!fs.existsSync(portFile);i++) await delay(100);
    if(!fs.existsSync(portFile)) throw Error('Chromium did not start');
    const port=fs.readFileSync(portFile,'utf8').split(/\r?\n/)[0];
    const pages=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
    ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl);
    await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j;});
    let id=0;const pending=new Map(), errors=[];
    ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.method==='Inspector.targetCrashed') console.error('Browser renderer crashed');if(m.id){const p=pending.get(m.id);if(!p)return;pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text);else if(m.method==='Network.loadingFailed' && !m.params.canceled && !(process.env.OFFLINE && m.params.blockedReason==="inspector")) errors.push(m.params.errorText);};
    const send=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;
      const timer=setTimeout(()=>reject(Error('Timed out on '+method)),15000);
      pending.set(n,{resolve:result=>{clearTimeout(timer);resolve(result)},reject});ws.send(JSON.stringify({id:n,method,params}));});
    const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value;};
    await send('Runtime.enable');await send('Page.enable');await send('Network.enable');
    if(process.env.OFFLINE) await send('Network.setBlockedURLs',{urls:['https://*']});
    let failed=false;
    for(const [name,width,height,mobile] of [['desktop',1440,900,false],['mobile',375,812,true],['compact',320,640,true],['tablet',768,1024,true]]){
      console.log('Checking',name);errors.length=0;
      await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile});
      await send('Emulation.setTouchEmulationEnabled',{enabled:mobile});
      await send('Page.navigate',{url:base+'/index.html'});
      for(let i=0;i<100;i++){await delay(100);if(await evaluate("document.readyState === 'complete' && location.pathname.endsWith('/index.html')"))break;}
      await delay(500);
      const result=await evaluate(`(async()=>{const local=[...document.querySelectorAll('[src],link[href],a[href]')].map(el=>({tag:el.tagName,url:el.src||el.href})).filter(x=>x.url&&x.url.startsWith(new URL('.', location.href).href)); const urls=[...new Set(local.map(x=>x.url.split('#')[0]))];const broken=[];if(location.protocol!=="file:")await Promise.all(urls.map(async url=>{try{const r=await fetch(url,{method:'HEAD'});if(!r.ok)broken.push(url);}catch{broken.push(url);}}));const missing=[...document.querySelectorAll('a[href^="#"]')].map(a=>a.getAttribute('href')).filter(h=>h.length>1&&!document.getElementById(decodeURIComponent(h.slice(1))));return {files:urls.filter(u=>u.startsWith("file:")),title:document.title,viewport:innerWidth,scrollWidth:document.documentElement.scrollWidth,broken,missing,images:[...document.images].filter(i=>i.getAttribute("src")&&i.complete&&!i.naturalWidth).map(i=>i.src),links:document.querySelectorAll('a[href]').length};})()`);
      for(const file of result.files)if(!fs.existsSync(fileURLToPath(file)))result.broken.push(file);
      delete result.files;
      await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
      await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Tab',code:'Tab',windowsVirtualKeyCode:9});
      const focus=await evaluate('({tag:document.activeElement.tagName})');
      if(await evaluate("scrollY>0 || document.querySelector('#world-directory').offsetHeight>0")) throw Error('Unexpected initial scroll or directory visibility');
      await send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
      const reduced=await evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches");
      await send('Emulation.setEmulatedMedia',{features:[]});
      if(!await evaluate(`[...document.querySelectorAll('.entry-pin')].every(pin=>{
        const r=pin.getBoundingClientRect();
        return r.left>=0 && r.right<=innerWidth && (r.top>innerHeight || pin.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)));
      })`)) throw Error('Map hit area blocked at '+width);
      const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});
      fs.writeFileSync(path.join(process.env.SHOTS||scratch,name+'.png'),Buffer.from(shot.data,'base64'));
      await evaluate("document.querySelector('.entry-start').click()");
      await delay(100);
      if(!await evaluate("location.hash==='#world-first-site'"))throw Error('Start link failed');
      await evaluate("document.querySelector('.entry-pin-morph').click()");
      await delay(450);
      if(!await evaluate("location.hash==='#morph-lab'"))throw Error('Map navigation failed');
      await evaluate("document.querySelector('#morph-lab .ml-grid>div:first-child details').open=true");
      await delay(400);
      if(!await evaluate("!!document.querySelector('#morph-lab canvas')"))throw Error('Route geometry failed');
      const hardware=await evaluate(`(()=>{
        const lab=document.getElementById('morph-lab');
        const route=lab.querySelector('canvas').closest('details');
        const view=route.querySelectorAll('select')[2];
        view.selectedIndex=1;
        view.dispatchEvent(new Event('change'));
        const spatial=route.querySelector('[aria-label^="3D routing view"]')!==null;
        view.selectedIndex=0;
        view.dispatchEvent(new Event('change'));
        const registers=Array.from(lab.querySelectorAll('select')).find(s=>s.options.length===110);
        return spatial && registers && Array.from(registers.options).every(option=>{
          registers.value=option.value;
          registers.dispatchEvent(new Event('change'));
          return registers.closest('details').querySelector('[aria-live]').textContent.includes(option.value);
        });
      })()`);
      if(!hardware) throw Error('Route mode or netlist trace failed');
      await evaluate("document.querySelector('.station-nav summary').click();document.querySelector('.station-nav a[href=\"#about\"]').click()");
      await delay(100);
      if(!await evaluate("location.hash==='#about' && !document.querySelector('.station-nav details').open"))throw Error('Overview navigation failed');
      console.log(name,await evaluate("JSON.stringify({domReadyMs:Math.round(performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd),resources:performance.getEntriesByType('resource').length})"));
      await evaluate(`document.querySelector('.entry-directory-button').click(); document.querySelector('#world-directory a[href="#project-cache"]').click()`);
      await delay(200);
      if(!await evaluate("document.querySelector('#project-lab').offsetHeight>0 && document.querySelector('#project-cache').ariaPressed==='true' && document.querySelectorAll('#project-lab svg').length>=3"))throw Error('Cache directory failed');
      await evaluate("document.querySelector('#project-pong').click()");
      for(const id of ['morph-lab','mento-lab','project-lab','about','product-work','projects','experience','education','skills','research','highlights','gallery','recommendations','contact','world']) {
        await evaluate("location.hash='"+id+"'");
        await delay(140);
        const check=await evaluate(`(()=>{
          const el=document.getElementById('${id}'), click=s=>el.querySelector(s).click();
          let ok=el.getBoundingClientRect().height>0;
          if(el.id!=='world')ok&&=Math.abs(document.querySelector('.station-nav').getBoundingClientRect().top)<2;
          if(el.id==='project-lab')ok&&=getComputedStyle(el.querySelector('p')).color===getComputedStyle(el).color;
          if(el.id==='morph-lab'){click('[data-replay] button');click('[data-replay] button');ok&&=/Accumulator\\s+27/.test(el.querySelector('[data-replay] output').textContent);click('[data-replay] button')}
          if(el.id==='gallery'){
            click('.album a');
            const modal=document.querySelector('#img-lightbox');
            ok&&=modal.open;
            modal.querySelector('[data-next]').click();
            ok&&=modal.querySelector('img').src.endsWith('SIH_cup.jpg');
            modal.close();
          }
          if(el.id==='mento-lab'){click('[data-node=wrist]');ok&&=el.querySelector('[data-node=wrist]').ariaPressed==='true'}
          if(el.id==='project-lab'){
            click('#pl-play');ok&&=el.querySelector('#pl-play').textContent==='Pause';click('#pl-reset');
            click('[data-pl=cache]');click('button[type=submit]');click('button[type=submit]');ok&&=el.querySelector('#pl-result').textContent.includes('Hit');
            click('[data-pl=sleep]');
            const sleep=el.querySelector('[data-pl-panel=sleep]');
            for(const option of sleep.querySelectorAll('select')){option.selectedIndex=1;option.dispatchEvent(new Event('change'));}
            ok&&=sleep.textContent.includes('77.38%')&&sleep.textContent.includes('79.98%');
            click('[data-study=models]');click('[data-pl=parcel]');click('[data-flow="2"]');click('[data-pl=pong]');
          }
          return {ok,width:document.documentElement.scrollWidth,top:Math.round(el.getBoundingClientRect().top)};
        })()`);
        if(!check.ok||check.width>width||check.top< -1||check.top>100){console.log(id,check);failed=true}
        if(process.env.SHOTS && name==='mobile')fs.writeFileSync(path.join(process.env.SHOTS,id+'.png'),Buffer.from((await send('Page.captureScreenshot',{format:'png'})).data,'base64'));
      }
      console.log(JSON.stringify({name,...result,focus,reduced,errors:[...errors]}));
      if(!reduced||focus.tag==='BODY'||result.scrollWidth>width||result.broken.length||result.missing.length||result.images.length||errors.length)failed=true;
    }
    console.log('Screenshots: '+(process.env.SHOTS||scratch));
    if(failed)process.exitCode=1;
  } finally {if(ws){if(ws.readyState===1)ws.send(JSON.stringify({id:99999,method:'Browser.close'}));ws.close()}proc.unref();server.closeAllConnections();server.close();}
}
main().catch(e=>{console.error(e);server.close();process.exitCode=1;});
