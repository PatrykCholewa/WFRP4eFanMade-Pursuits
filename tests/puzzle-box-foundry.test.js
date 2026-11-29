import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {parseHTML} from 'linkedom';
import {initialState} from '../scripts/puzzle-box/engine.js';
import {SOLUTION} from './helpers/puzzle-solution.js';

const ID='wfrp4e-fan-tools', CHANNEL=`module.${ID}`;
const manifest=JSON.parse(await readFile(new URL('../module.json',import.meta.url),'utf8'));

async function world(initial={state:initialState(),controller:null}) {
  const clients=[], users=[{id:'gm',isGM:true,active:true,name:'MG'},
    {id:'player',isGM:false,active:true,name:'Gracz'},
    {id:'observer',isGM:false,active:true,name:'Obserwator'}];
  let saved=structuredClone(initial), pending=[], delayed=false, failSave=false, sequence=0;
  const messages=new Map(),signals=[];
  const broadcast=(name,...args)=>{for(const c of clients)for(const fn of c.listeners.get(name)??[])fn(...args);};
  const hero={id:'hero',uuid:'Actor.hero',name:'Bohater',items:new Map(),testUserPermission:u=>u.isGM||u.id==='player',
    async createEmbeddedDocuments(_type,items,options){
      return items.map(source=>{const item={...structuredClone(source),id:source._id,actor:hero,parent:hero};item.system.location.value='';hero.items.set(item.id,item);broadcast('createItem',item,options,'gm');return item;});
    },
    async updateEmbeddedDocuments(_type,updates){for(const update of updates){const item=hero.items.get(update._id);item.system.location.value=update['system.location.value'];broadcast('updateItem',item,update,{},'player');}}
  };
  users[1].character=hero;
  const actors=new Map([[hero.id,hero]]);actors.filter=fn=>[...actors.values()].filter(fn);
  const ChatMessage={async create(raw){const id=`msg${++sequence}`,message={...raw,id,getFlag:(scope,key)=>raw.flags?.[scope]?.[key],async update(data){Object.assign(this,data);}};messages.set(id,message);return message;}};
  async function client(id) {
    const hooks=new Map(), events=new Map(), listeners=new Map(), notices=[], mounts=[];
    const {document}=parseHTML('<html><body></body></html>');
    let local=structuredClone(saved), config, choice='player', opens=0;
    const game={user:users.find(u=>u.id===id),users:{activeGM:users[0],
      get:id=>users.find(u=>u.id===id),filter:fn=>users.filter(fn)},
      modules:new Map([[ID,{}]]),actors,messages,settings:{
        register(_id,key,c){if(key==='puzzleBox')config=c;},get(_id,key){return key==='puzzleBoxUrnMacro'?'':structuredClone(local);},
        async set(_id,_key,value){
          if(failSave)throw new Error('Write failed');
          assert.equal(id,'gm');saved=structuredClone(value);
          for(const c of clients){const update=()=>c.receive(saved);if(delayed&&c!==item)pending.push(update);else update();}
        }
      },socket:{on:(name,fn)=>events.set(name,fn),emit(name,msg){
        if(!manifest.socket)return;
        for(const c of clients)if(c!==item)c.events.get(name)?.(structuredClone(msg));
      }}};
    class Application {
      static get defaultOptions(){return {};}
      render(){this.rendered=true;opens++;this.activateListeners([document.createElement('div')]);}
      activateListeners(){}
      bringToTop(){opens++;}
      close(){this.rendered=false;}
    }
    const context=vm.createContext({console:{error(){}},document,game,ChatMessage,fromUuid:async uuid=>uuid===hero.uuid?hero:null,
      Hooks:{once:(name,fn)=>hooks.set(name,fn),on(name,fn){listeners.set(name,[...(listeners.get(name)??[]),fn]);},callAll(name,...args){signals.push({name,args});for(const fn of listeners.get(name)??[])fn(...args);}},
      foundry:{utils:{randomID:()=>`id${++sequence}`},appv1:{api:{Application}},applications:{api:{DialogV2:{async wait(options){
        if(choice==='cancel')return 'cancel';
        const form=document.createElement('form');form.innerHTML=options.content;
        // Invoke the real callback with a native-like form and chosen selection.
        return options.buttons[0].callback(null,{form:{querySelector:()=>({value:choice})}});
      }}}}},ui:{notifications:Object.fromEntries(['warn','error','info'].map(kind=>[kind,msg=>notices.push({kind,msg})]))}});
    const view=new vm.SyntheticModule(['mountPuzzle'],function(){this.setExport('mountPuzzle',(_root,options)=>{
      const mount={...options,render(state,control){this.state=state;this.control=control;},destroy(){}};
      mounts.push(mount);return mount;
    });},{context});
    const engine=new vm.SourceTextModule(await readFile(new URL('../scripts/puzzle-box/engine.js',import.meta.url),'utf8'),{context});
    await engine.link(()=>{});
    const inventory=new vm.SourceTextModule(await readFile(new URL('../scripts/puzzle-box/inventory.js',import.meta.url),'utf8'),{context});
    await inventory.link(()=>engine);
    const module=new vm.SourceTextModule(await readFile(new URL('../scripts/puzzle-box/foundry.js',import.meta.url),'utf8'),{context});
    await module.link(spec=>spec==='./view.js'?view:spec==='./inventory.js'?inventory:engine);await module.evaluate();
    const item={game,events,listeners,notices,mounts,receive(value){local=structuredClone(value);config.onChange();},
      choose(value){choice=value;},get opens(){return opens;},get state(){return local;}};
    clients.push(item);hooks.get('init')();hooks.get('ready')();
    item.api=game.modules.get(ID).api.puzzleBox;return item;
  }
  return {client,users,hero,messages,signals,get saved(){return saved;},delay(){delayed=true;},flush(){for(const update of pending)update();pending=[];delayed=false;},fail(){failSave=true;}};
}
const settle=()=>new Promise(resolve=>setImmediate(resolve));

test('module enables the server socket needed for puzzle sharing and player actions',()=>{
  assert.equal(manifest.socket,true);
});

test('share opens player and observer, synchronizes player actions, and transfers control',async()=>{
  const w=await world(), gm=await w.client('gm'), player=await w.client('player'), observer=await w.client('observer');
  await gm.api.share();
  assert.equal(w.saved.controller,'player');
  assert.equal(player.opens,1);assert.equal(observer.opens,1);
  assert.equal(player.mounts[0].control,true);assert.equal(observer.mounts[0].control,false);
  assert.match(gm.notices.at(-1).msg,/Gracz/);
  player.mounts[0].onAction('slider');await settle();
  assert.equal(w.saved.state.slider,true);assert.equal(observer.mounts[0].state.slider,true);
  observer.game.socket.emit(CHANNEL,{type:'puzzleAction',action:'gear',userId:'observer'});await settle();
  assert.equal(w.saved.state.gear,0);
  gm.choose('observer');await gm.api.share();
  assert.equal(player.mounts[0].control,false);assert.equal(observer.mounts[0].control,true);
  assert.equal(player.opens,2);assert.equal(observer.opens,2);
});

test('open message arriving before controller setting still opens the player window',async()=>{
  const w=await world(),gm=await w.client('gm'),player=await w.client('player');
  w.delay();await gm.api.share();
  assert.equal(player.state.controller,null);assert.equal(player.opens,1);
  assert.equal(player.mounts[0].control,false);
  w.flush();assert.equal(player.mounts[0].control,true);
});

test('cancel, disconnected player, no active players and save errors do not report success',async()=>{
  const w=await world(),gm=await w.client('gm'),player=await w.client('player');
  gm.choose('cancel');await gm.api.share();assert.equal(player.opens,0);assert.equal(w.saved.controller,null);
  gm.choose('missing');await gm.api.share();assert.equal(gm.notices.at(-1).kind,'warn');
  gm.choose('player');w.fail();await gm.api.share();assert.equal(gm.notices.at(-1).kind,'error');assert.equal(player.opens,0);
  w.users.filter(u=>!u.isGM).forEach(u=>u.active=false);
  await gm.api.share();assert.match(gm.notices.at(-1).msg,/Brak aktywnych graczy/);
});

test('real module routes a player solve to a chat claim, creates inventory through GM, and triggers only on urn extraction',async()=>{
  const w=await world(),gm=await w.client('gm'),player=await w.client('player'),observer=await w.client('observer');
  await gm.api.share();
  for(const action of SOLUTION)player.mounts[0].onAction(action);
  await settle();
  const reward=w.saved.rewards[w.saved.rewardId];
  assert.equal(reward.solverId,'player');assert.equal(w.messages.size,1);assert.equal(w.hero.items.size,0);
  await observer.api.claim(reward.id);await settle();assert.equal(w.hero.items.size,0);
  await player.api.claim(reward.id);await settle();
  assert.equal(w.hero.items.size,7);assert.equal(w.saved.rewards[reward.id].status,'claimed');
  assert.equal(w.saved.state.alerted,false);
  const urn=w.hero.items.get(w.saved.rewards[reward.id].itemIds[5]);
  assert.equal(urn.system.location.value,w.saved.rewards[reward.id].chestId);
  await w.hero.updateEmbeddedDocuments('Item',[{_id:urn.id,'system.location.value':''}]);await settle();
  assert.equal(w.saved.state.alerted,true);
  assert.equal([...w.messages.values()].filter(m=>m.flags?.[ID]?.puzzleUrnRemoved).length,1);
  assert.equal(w.signals.filter(s=>s.name==='wfrp4eFanToolsUrnRemoved').length,1);
});

test('primary GM persists a legacy puzzle upgrade without replacing the controller or reward history',async()=>{
  const state={...initialState(),gear:2,key:'held',rings:[1,0,3]};delete state.version;
  const w=await world({state,controller:'player',rewardId:null,rewards:{old:{id:'old',status:'available'}}});
  await w.client('gm');await settle();
  assert.equal(w.saved.state.version,2);assert.equal(w.saved.state.gear,6);
  assert.deepEqual(w.saved.state.rings,[1,0,3,2,1,1]);assert.equal(w.saved.state.key,'held');
  assert.equal(w.saved.controller,'player');assert.equal(w.saved.rewards.old.id,'old');
});
