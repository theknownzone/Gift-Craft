import assert from 'node:assert/strict'
import test from 'node:test'
import {existsSync,readFileSync} from 'node:fs'
import {INTRO_DURATION,INTRO_AUDIO,INTRO_IMAGES,INTRO_FONTS,INTRO_STAGES,LANDING_SECONDS,stageAt} from '../src/lib/intro.ts'
test('Pocket Cinema follows the eight approved timings',()=>{
 assert.equal(INTRO_DURATION,35000)
 assert.deepEqual(INTRO_STAGES,[0,6350,11250,15000,18420,21450,27400,30000])
 INTRO_STAGES.forEach((start,i)=>{
  assert.equal(stageAt(start),i)
  if(i)assert.equal(stageAt(start-1),i-1)
 })
 assert.ok(INTRO_DURATION-LANDING_SECONDS*1000>34500)
})
test('Canvas artwork, fonts and score ship locally without the old movie',()=>{
 const worker=readFileSync('public/sw.js','utf8')
 assert.ok(worker.includes(INTRO_AUDIO))
 for(const path of [INTRO_AUDIO,...Object.values(INTRO_IMAGES),...Object.values(INTRO_FONTS)])assert.ok(existsSync('public'+path),path)
 assert.ok(!existsSync('public/inside.mp4'))
 assert.doesNotMatch(readFileSync('src/components/Unboxing.tsx','utf8'),/<video\b|HTMLVideoElement/)
})
