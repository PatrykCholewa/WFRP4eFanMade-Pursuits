import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {createPuzzleInventory,isInsideChest} from '../scripts/puzzle-box/inventory.js';
import {initialState} from '../scripts/puzzle-box/engine.js';

const ID='wfrp4e-fan-tools';
function fixture(){
  const {document,window}=parseHTML('<html><body></body></html>');
  let data={state:{...initialState(),opened:true},controller:'player'},sequence=0,queue=Promise.resolve(),macroName='',active=true,failLink=false,failClaimSave=false;
  const events=new Map(),notices=[],emitted=[],hookCalls=[],macroCalls=[],errors=[];
  const messages=new Map(),actors=new Map(),macros=new Map();
  const users=[{id:'gm',name:'MG',isGM:true},{id:'player',name:'Gracz',isGM:false},{id:'observer',name:'Obserwator',isGM:false}];
  const Hooks={on(name,fn){events.set(name,[...(events.get(name)??[]),fn]);},callAll(name,...args){
    hookCalls.push({name,args});for(const fn of events.get(name)??[])fn(...args);
  }};
  const collection=map=>Object.assign(map,{filter(fn){return [...map.values()].filter(fn);},getName(name){return [...map.values()].find(i=>i.name===name);}});
  const game={user:users[0],users:{activeGM:users[0],get:id=>users.find(u=>u.id===id),filter:fn=>users.filter(fn)},
    messages,actors:collection(actors),macros:collection(macros),settings:{register(){},get:()=>macroName},socket:{emit:(channel,msg)=>emitted.push({channel,msg})}};
  function actor(id,owners=['player']){
    const a={id,uuid:`Actor.${id}`,name:id==='hero'?'Bohater <&>':id,items:new Map(),
      testUserPermission(user){return user.isGM||owners.includes(user.id);},
      async createEmbeddedDocuments(type,items,options={}){
        assert.equal(type,'Item');const created=[];
        for(const source of items){
          const raw=structuredClone(source),id=options.keepId?raw._id:`item${++sequence}`;
          // Mirror WFRP PhysicalItemModel._preCreate, which clears location.
          raw.system??={};raw.system.location={value:''};
          const item={...raw,id,uuid:`${a.uuid}.Item.${id}`,actor:a,parent:a};
          a.items.set(id,item);created.push(item);Hooks.callAll('createItem',item,options,game.user.id);
        }
        return created;
      },
      async updateEmbeddedDocuments(type,updates){
        assert.equal(type,'Item');if(failLink){failLink=false;throw new Error('Simulated link failure');}
        for(const update of updates){
          const item=a.items.get(update._id);assert.ok(item);
          if(Object.hasOwn(update,'system.location.value'))item.system.location.value=update['system.location.value'];
          if(Object.hasOwn(update,'system.carries.value'))item.system.carries.value=update['system.carries.value'];
          if(update.name)item.name=update.name;
          Hooks.callAll('updateItem',item,update,{},game.user.id);
        }
      },
      async deleteEmbeddedDocuments(type,ids){assert.equal(type,'Item');for(const id of ids){const item=a.items.get(id);a.items.delete(id);Hooks.callAll('deleteItem',item,{},game.user.id);}}
    };
    actors.set(id,a);return a;
  }
  const hero=actor('hero');users[1].character=hero;
  const ChatMessage={async create(raw){
    const id=`message${++sequence}`,message={...raw,id,getFlag(scope,key){return this.flags?.[scope]?.[key];},async update(update){Object.assign(this,update);}};
    messages.set(id,message);return message;
  }};
  const schedule=task=>{const pending=queue.then(task);queue=pending.catch(e=>errors.push(e));return pending;};
  const save=async value=>{
    if(failClaimSave&&Object.values(value.rewards??{}).some(r=>r.status==='claimed')){failClaimSave=false;throw new Error('Simulated commit failure');}
    data=structuredClone(value);
  };
  const env={game,Hooks,document,ChatMessage,console:{error:e=>errors.push(e)},
    ui:{notifications:Object.fromEntries(['info','warn','error'].map(kind=>[kind,text=>notices.push({kind,text})]))},
    fromUuid:async uuid=>[...actors.values()].find(a=>a.uuid===uuid)??macros.get(uuid),
    foundry:{utils:{randomID:()=>`id${++sequence}`},applications:{api:{DialogV2:{
      async wait(options){return options.buttons[0].callback(null,{form:{querySelector:()=>({value:hero.uuid})}});}
    }}}}
  };
  const bridge=createPuzzleInventory({current:()=>data,save,schedule,primary:()=>active&&game.user.isGM},env);bridge.install();
  const f={bridge,game,hero,actor,Hooks,document,window,notices,emitted,hookCalls,macroCalls,errors,messages,schedule,
    get data(){return data;},get reward(){return data.rewards?.[data.rewardId];},
    setData:value=>data=structuredClone(value),active(value){active=value;},as(id){game.user=users.find(u=>u.id===id);},
    async flush(){await queue;await new Promise(resolve=>setImmediate(resolve));await queue;},
    async own(){await bridge.opened('player');await bridge.claim({rewardId:f.reward.id,actorUuid:hero.uuid,userId:'player'});return f.reward;},
    failLink(){failLink=true;},failClaimSave(){failClaimSave=true;},
    macro(){macroName='Konsekwencja';macros.set('Macro.consequence',{name:macroName,canExecute:true,execute:async context=>macroCalls.push(context)});},
    urn(){return hero.items.get(f.reward.itemIds[5]);},
    alarms(){return [...messages.values()].filter(m=>m.flags?.[ID]?.puzzleUrnRemoved);}
  };
  return f;
}

test('opening posts one claim card; claim creates a container and links six real WFRP items after creation',async()=>{
  const f=fixture();await f.bridge.opened('player');await f.bridge.opened('player');
  assert.equal(f.messages.size,1);assert.equal(f.hero.items.size,0);
  assert.match([...f.messages.values()][0].content,/Dodaj otwartą skrzynię do ekwipunku/);
  await f.bridge.claim({rewardId:f.reward.id,actorUuid:f.hero.uuid,userId:'player'});
  assert.equal(f.hero.items.size,7);assert.equal(f.reward.status,'claimed');
  const chest=f.hero.items.get(f.reward.chestId);assert.equal(chest.type,'container');
  assert.equal(chest.system.carries.value,0);
  assert.equal([...f.hero.items.values()].reduce((sum,item)=>sum+item.system.encumbrance.value,0),0);
  assert.equal([...f.hero.items.values()].filter(i=>i.system.location.value===chest.id).length,6);
  assert.equal(f.urn().name,'Czarna urna');assert.equal(isInsideChest(f.urn(),f.reward.id),true);
  assert.equal(f.data.state.alerted,false);assert.equal(f.alarms().length,0);
  assert.match([...f.messages.values()][0].content,/Bohater &lt;&amp;&gt;/);
  chest.system.carries.value=10; // An already claimed chest from the previous build.
  await f.bridge.recover();await f.flush();
  assert.equal(chest.system.carries.value,0);assert.equal(f.hero.items.size,7);
  assert.equal(isInsideChest(f.urn(),f.reward.id),true);assert.equal(f.alarms().length,0);
});

test('concurrent repeated claim messages cannot duplicate the bundle',async()=>{
  const f=fixture();await f.bridge.opened('player');
  const request={type:'puzzleClaim',rewardId:f.reward.id,actorUuid:f.hero.uuid,userId:'player'};
  f.bridge.receive(request);f.bridge.receive(request);await f.flush();
  assert.equal(f.hero.items.size,7);assert.equal(f.reward.status,'claimed');
  assert.equal(f.emitted.filter(e=>e.msg.type==='puzzleClaimResult'&&e.msg.ok).length,2);
});

test('observer, actor without ownership, and stale card are rejected before item creation',async()=>{
  const f=fixture();await f.bridge.opened('player');const id=f.reward.id;
  await assert.rejects(f.bridge.claim({rewardId:id,actorUuid:f.hero.uuid,userId:'observer'}),/może odebrać/);
  const other=f.actor('other',[]);
  await assert.rejects(f.bridge.claim({rewardId:id,actorUuid:other.uuid,userId:'player'}),/uprawnień/);
  f.setData({...f.data,state:initialState(),rewardId:null});
  await assert.rejects(f.bridge.claim({rewardId:id,actorUuid:f.hero.uuid,userId:'player'}),/poprzedniego/);
  assert.equal(f.hero.items.size,0);assert.equal(other.items.size,0);
});

test('player chat click requests their assigned actor over the socket; observer button is disabled',async()=>{
  const f=fixture();await f.bridge.opened('player');const message=[...f.messages.values()][0];
  const html=f.document.createElement('div');html.innerHTML=message.content;
  f.as('observer');f.Hooks.callAll('renderChatMessageHTML',message,html);
  assert.equal(html.querySelector('button').disabled,true);
  f.as('player');f.Hooks.callAll('renderChatMessageHTML',message,html);
  assert.equal(html.querySelector('button').disabled,false);
  html.querySelector('button').dispatchEvent(new f.window.Event('click'));await f.flush();
  const request=f.emitted.at(-1).msg;
  assert.equal(request.actorUuid,f.hero.uuid);assert.equal(request.userId,'player');assert.equal(request.type,'puzzleClaim');
  assert.equal(f.hero.items.size,0);
  f.as('gm');f.bridge.receive(request);await f.flush();assert.equal(f.hero.items.size,7);
});

test('chat card rendered before its world setting becomes usable when the setting arrives',async()=>{
  const f=fixture();await f.bridge.opened('player');const message=[...f.messages.values()][0],saved=f.data;
  const html=f.document.createElement('div');html.innerHTML=message.content;f.document.body.append(html);
  f.as('player');f.setData({state:saved.state,controller:'player'});f.Hooks.callAll('renderChatMessageHTML',message,html);
  assert.equal(html.querySelector('button').disabled,true);
  f.setData(saved);f.bridge.refreshCards();assert.equal(html.querySelector('button').disabled,false);
  f.as('gm');await f.bridge.claim({rewardId:f.reward.id,actorUuid:f.hero.uuid,userId:'player'});
  f.bridge.refreshCards();assert.equal(html.querySelector('button').disabled,true);
});

test('removing urn triggers a persistent GM whisper, hook and optional macro exactly once',async()=>{
  const f=fixture();await f.own();f.macro();
  const urn=f.urn();await f.hero.updateEmbeddedDocuments('Item',[{_id:urn.id,'system.location.value':''}]);await f.flush();
  assert.equal(f.reward.triggered,true);assert.equal(f.data.state.alerted,true);
  assert.equal(f.alarms().length,1);assert.deepEqual(f.alarms()[0].whisper,['gm']);
  assert.equal(f.macroCalls.length,1);assert.equal(f.macroCalls[0].urn,urn);
  assert.equal(f.hookCalls.filter(c=>c.name==='wfrp4eFanToolsUrnRemoved').length,1);
  await f.hero.updateEmbeddedDocuments('Item',[{_id:urn.id,'system.location.value':f.reward.chestId}]);
  await f.hero.updateEmbeddedDocuments('Item',[{_id:urn.id,'system.location.value':''}]);await f.flush();
  await f.bridge.recover();assert.equal(f.alarms().length,1);assert.equal(f.macroCalls.length,1);
});

test('an urn put back before queued work runs still triggers its committed extraction',async()=>{
  const f=fixture();await f.own();
  // Mutate both moves synchronously, like two rapid server document updates.
  const urn=f.urn();urn.system.location.value='';f.Hooks.callAll('updateItem',urn,{}, {},'player');
  urn.system.location.value=f.reward.chestId;f.Hooks.callAll('updateItem',urn,{}, {},'player');
  await f.flush();assert.equal(f.alarms().length,1);
});

test('moving the entire chest or other contents does not trigger; another urn with the same name is unrelated',async()=>{
  const f=fixture();await f.own();
  await f.hero.createEmbeddedDocuments('Item',[{_id:'bag',name:'Plecak',type:'container',system:{}},{_id:'unrelated',name:'Czarna urna',type:'trapping',system:{}}],{keepId:true});
  await f.hero.updateEmbeddedDocuments('Item',[{_id:f.reward.chestId,'system.location.value':'bag'},
    {_id:f.reward.itemIds[0],'system.location.value':''},{_id:'unrelated',name:'Inna urna'}]);
  await f.flush();assert.equal(f.alarms().length,0);assert.equal(f.reward.triggered,false);
});

test('urn remains safe inside a bag in the chest; taking that bag outside triggers',async()=>{
  const f=fixture();await f.own();
  await f.hero.createEmbeddedDocuments('Item',[{_id:'bag',name:'Worek',type:'container',system:{}}],{keepId:true});
  await f.hero.updateEmbeddedDocuments('Item',[{_id:'bag','system.location.value':f.reward.chestId},{_id:f.urn().id,'system.location.value':'bag'}]);
  await f.flush();assert.equal(f.alarms().length,0);
  await f.hero.updateEmbeddedDocuments('Item',[{_id:'bag','system.location.value':''}]);await f.flush();
  assert.equal(f.alarms().length,1);
});

test('deleting the urn and transferring it out to another actor cannot bypass the trigger',async()=>{
  const f=fixture();await f.own();const urn=f.urn();
  const other=f.actor('other');const copy={...urn};delete copy.actor;delete copy.parent;
  await other.createEmbeddedDocuments('Item',[copy]);await f.flush();
  assert.equal(f.alarms().length,1);
  const g=fixture();await g.own();await g.hero.deleteEmbeddedDocuments('Item',[g.urn().id]);await g.flush();
  assert.equal(g.alarms().length,1);
});

test('retry after failed WFRP placement completes the reserved items without duplicating or triggering',async()=>{
  const f=fixture();await f.bridge.opened('player');f.failLink();
  const request={rewardId:f.reward.id,actorUuid:f.hero.uuid,userId:'player'};
  await assert.rejects(f.bridge.claim(request),/link failure/);
  assert.equal(f.hero.items.size,7);assert.equal(f.reward.status,'pending');assert.equal(f.alarms().length,0);
  await f.bridge.recover();assert.equal(f.hero.items.size,7);assert.equal(f.reward.status,'claimed');
  assert.equal(isInsideChest(f.urn(),f.reward.id),true);assert.equal(f.alarms().length,0);
});

test('retry after a failed final commit preserves item IDs and completes the same claim',async()=>{
  const f=fixture();await f.bridge.opened('player');f.failClaimSave();
  await assert.rejects(f.bridge.claim({rewardId:f.reward.id,actorUuid:f.hero.uuid,userId:'player'}),/commit failure/);
  const ids=[...f.hero.items.keys()];await f.bridge.recover();
  assert.deepEqual([...f.hero.items.keys()],ids);assert.equal(f.reward.status,'claimed');assert.equal(f.alarms().length,0);
});

test('GM reconnect reconciles an urn removed while no GM was active',async()=>{
  const f=fixture();await f.own();f.active(false);
  await f.hero.updateEmbeddedDocuments('Item',[{_id:f.urn().id,'system.location.value':''}]);await f.flush();
  assert.equal(f.alarms().length,0);f.active(true);await f.bridge.recover();
  assert.equal(f.alarms().length,1);assert.equal(f.reward.triggered,true);
});

test('reset leaves previously claimed items and their trigger intact; the next solve has a new reward',async()=>{
  const f=fixture();await f.own();const old=f.reward,urn=f.urn();
  f.setData({...f.data,state:initialState(),rewardId:null});
  await f.hero.updateEmbeddedDocuments('Item',[{_id:urn.id,'system.location.value':''}]);await f.flush();
  assert.equal(f.data.rewards[old.id].triggered,true);assert.equal(f.data.state.alerted,false);
  assert.equal(f.hero.items.size,7);
  f.setData({...f.data,state:{...initialState(),opened:true}});await f.bridge.opened('player');
  assert.notEqual(f.reward.id,old.id);assert.equal(f.reward.status,'available');
});

test('containment walks stop on missing containers or loops',()=>{
  const actor={items:new Map()},urn={actor,system:{location:{value:'a'}}};
  actor.items.set('a',{system:{location:{value:'b'}}});actor.items.set('b',{system:{location:{value:'a'}}});
  assert.equal(isInsideChest(urn,'reward'),false);
  actor.items.delete('a');assert.equal(isInsideChest(urn,'reward'),false);
});
