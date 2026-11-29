import test from "node:test";
import assert from "node:assert/strict";
import {initialState,transition} from "../scripts/puzzle-box/engine.js";
test("mechanisms require prerequisites",()=>{const s=initialState();for(const a of ["gear","key","socket","seal","take:5","ring:0","reset","force","break"])assert.equal(transition(s,a),s);});
test("complete puzzle and distinguish opening from taking urn",()=>{let s=initialState();for(const a of ["slider","gear","gear","gear","key","socket","ring:0","ring:0","ring:0","ring:1","ring:2","ring:2","seal"])s=transition(s,a);assert.equal(s.opened,true);assert.equal(s.alerted,false);s=transition(s,"take:5");assert.equal(s.alerted,true);assert.equal(transition(s,"take:5"),s);});
test("GM overrides and reset",()=>{const s=initialState();assert.equal(transition(s,"force",true).alerted,false);const b=transition(s,"break",true);assert.equal(b.alerted,true);assert.deepEqual(b.taken,[0,1,2,3,4]);assert.deepEqual(transition(b,"reset",true),s);});
