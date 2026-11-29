import test from 'node:test';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {mountPuzzle} from '../scripts/puzzle-box/view.js';
import {initialState,transition} from '../scripts/puzzle-box/engine.js';
import {SOLUTION} from './helpers/puzzle-solution.js';

function fixture(state=initialState(),control=true){
  const {document,window}=parseHTML('<html><body><main></main></body></html>');
  const root=document.querySelector('main'),view=mountPuzzle(root,{state,control});
  return {root,view,click(selector){root.querySelector(selector).dispatchEvent(new window.Event('click',{bubbles:true}));}};
}

test('player solves without inscriptions or success hints; only blocked attempts show resistance',()=>{
  const f=fixture();
  assert.equal(f.root.querySelector('.ring-clue'),null);
  assert.equal(f.root.querySelector('.gear-clue'),null);
  assert.equal(f.root.querySelector('.gear').getAttribute('title'),null);
  assert.equal(f.root.querySelectorAll('.ring').length,6);
  assert.equal(f.root.querySelector('.message').textContent,'');
  f.click('[data-action="socket"]');assert.equal(f.root.querySelector('.message').textContent,'Mechanizm stawia opór.');
  for(const action of SOLUTION){
    f.click(`[data-action="${action}"]`);assert.equal(f.root.querySelector('.message').textContent,'');
    assert.doesNotMatch(f.root.querySelector('.inventory').textContent,/kliknij|gniazdo/);
    if(action==='gear')assert.equal(f.root.querySelector('[data-action="key"]').classList.contains('hidden'),false);
  }
  assert.equal(f.root.querySelector('.cube').classList.contains('open'),true);
  assert.equal(f.root.querySelector('.loot').classList.contains('hidden'),false);
});

test('key is visually revealed opposite the gear only at the unlocking position; turns stay forward across wraps',()=>{
  const f=fixture();f.click('[data-action="slider"]');
  const latch=f.root.querySelector('[data-action="key"]');
  assert.ok(latch.closest('.left-flap'));assert.ok(f.root.querySelector('.gear').closest('.right-flap'));
  assert.equal(f.root.querySelector('.back [data-action="key"]'),null);
  for(let i=1;i<=12;i++){
    f.click('[data-action="gear"]');
    assert.equal(latch.textContent,i===7?'◆':'▰');
    assert.equal(latch.classList.contains('glow'),i===7);
    assert.equal(f.root.querySelector('.gear').classList.contains('glow'),false);
    assert.equal(f.root.querySelector('.gear').style.transform,`rotate(${i*30}deg)`);
    assert.equal(f.root.querySelector('.message').textContent,'');
  }
  f.click('[data-action="key"]');assert.equal(f.root.querySelector('.message').textContent,'Mechanizm stawia opór.');
  for(let i=0;i<7;i++)f.click('[data-action="gear"]');
  assert.equal(latch.getAttribute('aria-label'),'Mosiężny romb');
  f.click('[data-action="key"]');assert.match(f.root.querySelector('.inventory').textContent,/mosiężny romb/);
  assert.equal(latch.classList.contains('hidden'),true);
  f.click('[data-action="socket"]');
  const ring=f.root.querySelector('[data-action="ring:0"]'),angle=parseFloat(ring.style.transform.slice(7));
  for(let i=1;i<=4;i++){f.click('[data-action="ring:0"]');assert.equal(ring.style.transform,`rotate(${angle+i*90}deg)`);}
});

test('opening and resetting frame the six panels and direct loot collection to chat',()=>{
  const f=fixture(),cube=f.root.querySelector('.cube');
  assert.equal(cube.querySelectorAll('.face').length,6);
  assert.ok(cube.querySelector('.back-flap > .lid-flap > .top'));
  const opened=transition(initialState(),'force',true);
  f.view.render(opened,false);
  assert.equal(f.root.querySelector('.stage').classList.contains('unfolded'),true);
  assert.match(cube.style.transform,/rotateX\(-90deg\)/);
  assert.equal(f.root.querySelector('[data-view="net"]').classList.contains('hidden'),false);
  assert.equal(f.root.querySelector('[data-view="front"]').classList.contains('hidden'),true);
  assert.equal(f.root.querySelector('[data-action="take:5"]'),null);
  assert.match(f.root.querySelector('.loot').textContent,/Na czacie/);
  f.view.render(opened,true,{status:'claimed'});assert.match(f.root.querySelector('.loot').textContent,/jest w ekwipunku/);
  f.view.render(initialState(),true);
  assert.equal(cube.classList.contains('open'),false);
  assert.equal(f.root.querySelector('.stage').classList.contains('unfolded'),false);
  assert.equal(f.root.querySelector('[data-view="front"]').classList.contains('hidden'),false);
  assert.match(cube.style.transform,/rotateX\(-22deg\)/);
  assert.equal(f.root.querySelector('.message').textContent,'');
});

test('reopening a saved open box immediately frames the net',()=>{
  const f=fixture({...initialState(),opened:true});
  assert.match(f.root.querySelector('.cube').style.transform,/scale\(0.46\) rotateX\(-90deg\)/);
  assert.equal(f.root.querySelector('.message').textContent,'');
  f.click('[data-view="net"]');
  assert.match(f.root.querySelector('.cube').style.transform,/scale\(0.46\)/);
});
