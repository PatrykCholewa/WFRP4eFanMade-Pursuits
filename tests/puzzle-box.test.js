import test from "node:test";
import assert from "node:assert/strict";
import {initialState,transition,hint,normalizeState} from "../scripts/puzzle-box/engine.js";
import {SOLUTION} from "./helpers/puzzle-solution.js";
test("mechanisms require prerequisites",()=>{const s=initialState();for(const a of ["gear","key","socket","seal","take:5","ring:0","reset","force","break"])assert.equal(transition(s,a),s);});
test("complete puzzle does not trigger the urn consequence or accept obsolete take actions",()=>{let s=initialState();for(const a of SOLUTION)s=transition(s,a);assert.equal(s.opened,true);assert.equal(s.alerted,false);assert.equal(transition(s,"take:5"),s);});
test("GM overrides and reset never extract the urn",()=>{const s=initialState();assert.equal(transition(s,"force",true).alerted,false);const b=transition(s,"break",true);assert.equal(b.alerted,false);assert.deepEqual(b.taken,[0,1,2,3,4]);assert.deepEqual(transition(b,"reset",true),s);});

test("gear has twelve positions, only one permits extracting the key, and every position is reversible",()=>{
  let s=transition(initialState(),"slider");
  const positions=new Set();
  for(let turn=0;turn<12;turn++){
    positions.add(s.gear);const extracted=transition(s,"key");
    if(turn===7){assert.equal(extracted.key,"held");assert.equal(transition(extracted,"gear"),extracted);}
    else assert.equal(extracted,s);
    s=transition(s,"gear");
  }
  assert.equal(positions.size,12);assert.equal(s.gear,0);assert.match(hint(s),/12 pozycji/);
  for(let i=0;i<7;i++)s=transition(s,"gear");
  assert.equal(transition(s,"key").key,"held");
});

test("six rings have mixed non-hierarchical links without mutating the previous state",()=>{
  const s={...initialState(),key:"inserted"};
  const expected=[[2,2,0,2,1,2],[2,3,3,2,2,1],[1,3,0,3,1,1],[2,2,3,3,1,1],[1,2,0,2,2,2],[1,3,3,3,1,2]];
  for(let i=0;i<6;i++)assert.deepEqual(transition(s,`ring:${i}`).rings,expected[i]);
  assert.deepEqual(s.rings,[1,2,3,2,1,1]);assert.equal(transition(s,"seal"),s);
  assert.equal(transition(s,"ring:6"),s);
});

test("all 4096 ring configurations are reachable and solvable without resetting",()=>{
  const start={...initialState(),key:"inserted",rings:Array(6).fill(0)};
  const visited=new Set([start.rings.join("")]),queue=[start];
  for(let cursor=0;cursor<queue.length;cursor++){
    for(let ring=0;ring<6;ring++){
      const next=transition(queue[cursor],`ring:${ring}`),key=next.rings.join("");
      if(!visited.has(key)){visited.add(key);queue.push(next);}
    }
  }
  assert.equal(visited.size,4**6);assert.ok(visited.has(initialState().rings.join("")));
  // Every move has an inverse, so every reachable configuration can return.
  for(const s of queue)for(let ring=0;ring<6;ring++){
    let n=s;for(let i=0;i<4;i++)n=transition(n,`ring:${ring}`);
    assert.deepEqual(n.rings,s.rings);
  }
});

test("legacy state grows to six rings while preserving progress, opening, loot and angular gear position",()=>{
  const legacy={slider:true,gear:3,key:"inserted",rings:[0,1,2],opened:false,taken:[0],alerted:false};
  const upgraded=normalizeState(legacy);
  assert.deepEqual(upgraded.rings,[0,1,2,2,1,1]);assert.equal(upgraded.gear,9);
  assert.equal(upgraded.key,"inserted");assert.deepEqual(upgraded.taken,[0]);
  assert.equal(normalizeState(upgraded),upgraded);assert.deepEqual(legacy.rings,[0,1,2]);
  assert.equal(normalizeState({...legacy,opened:true}).opened,true);
  assert.deepEqual(transition(upgraded,"reset",true),initialState());
});
