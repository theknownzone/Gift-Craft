import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {BRANDS} from '../src/lib/brands.ts'
import {CATEGORIES} from '../src/types.ts'
import {CATEGORY_COVERS,MERCHANT_COVERS} from '../src/lib/art.ts'

test('Each category has a distinct product illustration, separate from promo tickets',()=>{
  const urls=CATEGORIES.map(category=>CATEGORY_COVERS[category].src)
  assert.equal(new Set(urls).size,CATEGORIES.length)
  assert.ok(urls.every(url=>!url.includes('cat-') && existsSync('public'+url)))
})
test('Catalog entries resolve to bundled, offline-ready artwork',()=>{
  const sw=readFileSync('public/sw.js','utf8')
  for(const {name} of BRANDS){
    const item=MERCHANT_COVERS[name]
    assert.ok(item?.alt && existsSync('public'+item.src),name)
    assert.ok(sw.includes(item.src.split('/').pop()!.split('.')[0]),name)
  }
})
