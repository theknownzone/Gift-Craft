import test from 'node:test'
import assert from 'node:assert/strict'
import { findBrand } from '../src/lib/brands.ts'
import { normalizeCard, newCard } from '../src/lib/cards.ts'
import { makeBackup, parseBackup, cardsToCsv } from '../src/lib/backup.ts'
import { mapCsvRows, parseCsv, guessMapping } from '../src/lib/transfer.ts'
const sample = newCard({brand:'Book My Show',code:'TEST123',value:50025,source:'QA',importBatch:'QA1',category:'Entertainment',expiry:'2028-01-01'})
test('aliases select the correct merchant, empty input does not pick Amazon',()=>{
  assert.equal(findBrand(' Book My Show ')?.name,'BookMyShow')
  assert.equal(findBrand('amazon pay')?.name,'Amazon')
  assert.equal(findBrand('')?.name,undefined)
})
test('JSON round trip preserves paise, PIN, tags, original code and receipts',()=>{
  const card = {...sample, pin:'ABC012',codeRaw:'Test-123',code:'Test-123',tags:['test'],spends:[{id:'a',at:'2026-01-01',amount:10015,note:'test'}]}
  assert.deepEqual(normalizeCard(parseBackup(makeBackup([card]))[0]),card)
})
test('used, archived and undated vouchers can be restored',()=>{
  for (const status of ['used','archived'] as const) {
    const card={...sample,status,expiry:'',value:0}
    assert.deepEqual(normalizeCard(parseBackup(makeBackup([card]))[0]),card)
  }
})
test('old rupee JSON retains decimals',()=>{
  const [card]=parseBackup(JSON.stringify([{...sample,moneyUnit:undefined,value:500.25,originalValue:500.25}]))
  assert.equal(normalizeCard(card).value,50025)
})
test('new CSV stores rupees including paise and keeps the category',()=>{
  const rows=parseCsv(cardsToCsv([sample]))
  assert.equal(rows[1][3],'500.25')
  const [c]=mapCsvRows(rows,guessMapping(rows[0]))
  assert.equal(c.value,50025)
  assert.equal(c.category,sample.category)
})
test('legacy Card Crate CSV stores paise, external spreadsheets use rupees',()=>{
  for(const text of ['Company,Code,PIN,Balance,Original,Spent,Expires,Shelf,Status,Note,Added\nDemo,TEST123,,50025,50025,0,,Food,active,,','Company,Code,Balance\nDemo,TEST123,500.25']){
    const rows=parseCsv(text)
    assert.equal(mapCsvRows(rows,guessMapping(rows[0]))[0].value,50025)
  }
})

import { topBrands } from '../src/lib/insights.ts'
test('archived cards do not inflate the top brands count', () => {
  assert.deepEqual(topBrands([{...sample,status:'archived'}]), [])
})
