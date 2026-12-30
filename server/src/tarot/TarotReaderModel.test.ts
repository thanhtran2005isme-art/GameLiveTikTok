import assert from 'node:assert/strict';
import { test } from 'node:test';
// The model is JavaScript because Three's runtime is used without its optional
// type dependency tree. Test geometry and animation on Node without WebGL.
import { createReaderModel, poseReader } from '../../../src/tarot/TarotReaderModel.js';

test('original reader contains actual mesh geometry and articulated hand nodes',()=>{
 const model=createReaderModel();
 assert.ok(model.root.getObjectByName('Face')?.isMesh);
 assert.ok((model.root.getObjectByName('Hat_Curved_Crown')?.geometry.attributes.position.count??0)>100);
 assert.ok(model.root.getObjectByName('Left_Hand'));
 assert.ok(model.root.getObjectByName('Right_Hand'));
 assert.ok(model.root.getObjectByName('Deck_Anchor'));
});
test('shuffle and deal animate the hand and held deck without changing reading data',()=>{
 const model=createReaderModel();
 const idle=model.right.wrist.position.clone();
 poseReader(model,'SHUFFLE',.7);
 assert.ok(model.right.wrist.position.distanceTo(idle)>.1);
 poseReader(model,'DEAL',.8,0,5);
 assert.ok(model.drawn.visible);
 const first=model.drawn.position.clone();
 poseReader(model,'DEAL',.8,4,5);
 assert.ok(model.drawn.position.distanceTo(first)>.1);
 poseReader(model,'IDLE',0);
 assert.equal(model.drawn.visible,false);
 assert.ok(model.deck.position.distanceTo(model.left.wrist.position)<.2);
});
