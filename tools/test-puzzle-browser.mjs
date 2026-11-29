// Real Chromium hit testing: DOM .click() alone misses invisible 3D overlays.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {access,mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {dirname,join,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {GEAR_TURNS,RING_TURNS} from '../tests/helpers/puzzle-solution.js';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),dist=join(root,'dist');
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const candidates=[process.env.PUZZLE_BROWSER_PATH,
  process.env.PROGRAMFILES&&join(process.env.PROGRAMFILES,'Google/Chrome/Application/chrome.exe'),
  process.env['PROGRAMFILES(X86)']&&join(process.env['PROGRAMFILES(X86)'],'Microsoft/Edge/Application/msedge.exe'),
  '/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
let executable;
for(const candidate of candidates){try{await access(candidate);executable=candidate;break;}catch{}}
if(!executable)throw new Error('Set PUZZLE_BROWSER_PATH to a Chrome/Chromium/Edge executable.');
await mkdir(dist,{recursive:true});
const profile=await mkdtemp(join(dist,'puzzle-browser-'));
const page=`<!doctype html><html lang="pl"><meta charset="utf-8"><link rel="stylesheet" href="/styles/puzzle-box.css">
<style>body{margin:20px auto;max-width:620px;background:#100c12}button{padding:5px 10px}</style><main id="box"></main>
<script type="module">import {mountPuzzle} from '/scripts/puzzle-box/view.js';import {initialState} from '/scripts/puzzle-box/engine.js';
window.resetPuzzle=(control=true)=>{window.puzzle?.destroy();window.puzzle=mountPuzzle(document.getElementById('box'),{control});};
window.resetPuzzle();window.initialState=initialState;</script></html>`;
const server=createServer(async(req,res)=>{
  try{
    const path=new URL(req.url,'http://localhost').pathname;
    if(path==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');res.end(page);return;}
    if(!/^\/scripts\/puzzle-box\/[a-z-]+\.js$/.test(path)&&path!=='/styles/puzzle-box.css'){res.writeHead(404);res.end();return;}
    res.setHeader('Content-Type',path.endsWith('.css')?'text/css':'application/javascript');
    res.end(await readFile(join(root,path.slice(1))));
  }catch{res.writeHead(500);res.end();}
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const browser=spawn(executable,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check',
  '--disable-extensions',`--user-data-dir=${profile}`,'--remote-debugging-port=0','--remote-debugging-address=127.0.0.1',
  '--window-size=900,1000','about:blank'],{windowsHide:true,stdio:'ignore'});
let exited=false,spawnError;
browser.on('exit',()=>exited=true);browser.on('error',error=>spawnError=error);
let socket,call;
try{
  let port;
  for(let i=0;i<100;i++){
    if(spawnError)throw spawnError;
    if(exited)throw new Error('Browser exited before its debugger became ready.');
    try{port=Number((await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0]);break;}catch{await sleep(100);}
  }
  assert.ok(port,'Browser debugger did not start');
  const targets=await(await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  socket=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
  let sequence=0;const pending=new Map();
  socket.onmessage=event=>{const data=JSON.parse(event.data),request=pending.get(data.id);if(request){pending.delete(data.id);data.error?request.reject(data.error):request.resolve(data.result);}};
  call=(method,params={})=>new Promise((resolve,reject)=>{
    const id=++sequence,timer=setTimeout(()=>{pending.delete(id);reject(new Error(`Timed out: ${method}`));},10000);
    pending.set(id,{resolve:value=>{clearTimeout(timer);resolve(value);},reject:error=>{clearTimeout(timer);reject(error);}});
    socket.send(JSON.stringify({id,method,params}));
  });
  const evaluate=async expression=>{
    const result=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
    if(result.exceptionDetails)throw new Error(result.exceptionDetails.exception?.description??result.exceptionDetails.text);
    return result.result.value;
  };
  await call('Page.enable');
  await call('Page.navigate',{url:`http://127.0.0.1:${server.address().port}/`});
  for(let i=0;i<50;i++){if(await evaluate('!!window.puzzle'))break;await sleep(100);}
  assert.equal(await evaluate('!!window.puzzle'),true,'Puzzle did not mount');

  async function click(selector,edge=false){
    const point=await evaluate(`(()=>{
      const button=document.querySelector(${JSON.stringify(selector)}),rect=button.getBoundingClientRect();
      const x=rect.x+rect.width/2,y=rect.y+${edge?'10':'rect.height/2'};
      const target=document.elementFromPoint(x,y);
      return {x,y,hit:target?.closest('button')===button,target:target?.outerHTML,disabled:button.disabled};
    })()`);
    assert.equal(point.disabled,false,`Disabled: ${selector}`);
    assert.equal(point.hit,true,`Click blocked for ${selector}: ${point.target}`);
    await call('Input.dispatchMouseEvent',{type:'mousePressed',x:point.x,y:point.y,button:'left',clickCount:1});
    await call('Input.dispatchMouseEvent',{type:'mouseReleased',x:point.x,y:point.y,button:'left',clickCount:1});
    await sleep(350);
  }
  const view=face=>click(`[data-view="${face}"]`),action=(name,edge=false)=>click(`[data-action="${name}"]`,edge);

  // Unfolding wrappers must let bare wood/background gestures reach the stage.
  const background=await evaluate(`(()=>{const r=document.querySelector('.stage').getBoundingClientRect();return {x:r.x+20,y:r.y+20};})()`);
  const before=await evaluate("document.querySelector('.cube').style.transform");
  await call('Input.dispatchMouseEvent',{type:'mousePressed',...background,button:'left',clickCount:1});
  await call('Input.dispatchMouseEvent',{type:'mouseMoved',x:background.x+30,y:background.y+20,button:'left',buttons:1});
  await call('Input.dispatchMouseEvent',{type:'mouseReleased',x:background.x+30,y:background.y+20,button:'left',clickCount:1});
  assert.notEqual(await evaluate("document.querySelector('.cube').style.transform"),before,'Drag must rotate the cube');

  await view('bottom');await action('slider');
  const latchAppearance=await evaluate("document.querySelector('[data-action=key]').outerHTML");
  await view('left');await action('key');
  assert.equal(await evaluate("document.querySelector('.message').textContent"),'Mechanizm stawia opór.');
  await view('right');
  for(let turn=1;turn<=GEAR_TURNS;turn++){
    await action('gear');
    assert.equal(await evaluate("document.querySelector('.gear').style.transform"),`rotate(${turn*30}deg)`);
    if(turn<GEAR_TURNS)assert.equal(await evaluate("document.querySelector('[data-action=key]').outerHTML"),latchAppearance);
    else{
      assert.equal(await evaluate("document.querySelector('[data-action=key]').textContent"),'◆');
      assert.equal(await evaluate("document.querySelector('[data-action=key]').classList.contains('glow')"),true);
    }
    assert.equal(await evaluate("document.querySelector('.gear').classList.contains('glow')"),false);
  }
  assert.equal(await evaluate("document.querySelector('.message').textContent"),'');
  await view('left');
  const keyScreenshot=await call('Page.captureScreenshot',{format:'png'});
  await writeFile(join(dist,'puzzle-browser-key-revealed.png'),Buffer.from(keyScreenshot.data,'base64'));
  await action('key');
  assert.match(await evaluate("document.querySelector('.inventory').textContent"),/mosiężny romb/);
  await view('front');await action('socket');await view('top');
  assert.equal(await evaluate("document.querySelectorAll('.ring').length"),6);
  for(const [ring,turns] of RING_TURNS.entries())for(let i=0;i<turns;i++)await action(`ring:${ring}`,true);
  assert.deepEqual(await evaluate("[...document.querySelectorAll('.ring')].map(e=>parseFloat(e.style.transform.slice(7))%360)"),Array(6).fill(0));
  const ringsScreenshot=await call('Page.captureScreenshot',{format:'png'});
  await writeFile(join(dist,'puzzle-browser-six-rings.png'),Buffer.from(ringsScreenshot.data,'base64'));
  await action('seal');await sleep(1300);
  assert.equal(await evaluate("document.querySelector('.cube').classList.contains('open')"),true);
  assert.equal(await evaluate("document.querySelectorAll('.cube .face').length"),6);
  const screenshot=await call('Page.captureScreenshot',{format:'png'});
  await writeFile(join(dist,'puzzle-browser-solved.png'),Buffer.from(screenshot.data,'base64'));
  console.log('PASS: real mouse clicks on slider, gear, key, socket, all rings and seal; drag; full solution and unfolding.');
}finally{
  if(socket?.readyState===WebSocket.OPEN){try{await call('Browser.close');}catch{}socket.close();}
  else if(!exited)browser.kill();
  for(let i=0;i<50&&!exited;i++)await sleep(100);
  server.close();
  // Delete only this test's generated profile under the verified workspace dist.
  if(exited&&resolve(profile).startsWith(resolve(dist)+sep))await rm(profile,{recursive:true,force:true,maxRetries:3});
}
