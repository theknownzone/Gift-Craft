import {test} from 'node:test'
import assert from 'node:assert/strict'
import {classify,draftToCard,parseVoucherText} from '../src/lib/voucherImport.ts'
import {mergeBackup} from '../src/lib/backup.ts'
import {guessMapping,mapCsvRows} from '../src/lib/transfer.ts'
import {dueReminders,reminderPlan,inQuietHours} from '../src/lib/notify.ts'
import {DEFAULT_SETTINGS} from '../src/lib/db.ts'
const settings={...DEFAULT_SETTINGS,notifications:true}
const line='Brand Name: Blinkit | Voucher Code: BK-TEST-1234 | Voucher PIN: 0012 | Amount: ₹500 | Valid Till: 2032-03-01'
const row=parseVoucherText(line).rows[0]
const card=draftToCard(row,'test')
test('voucher labels preserve PIN zeroes, printed code, brand and paise',()=>{
  assert.deepEqual([card.brand,card.codeRaw,card.pin,card.value,card.category,card.expiry],['Blinkit','BK-TEST-1234','0012',50000,'Groceries','2032-03-01'])
  assert.equal(classify([row],[card])[0].status,'duplicate')
  assert.equal(classify([{...row,pin:'9999'}],[card])[0].status,'conflict')
})
test('table column order, zero balance, invalid date and missing headers',()=>{
  const hdr='Voucher PIN,Brand Name,Voucher Code,Value,Balance,Expiry'
  const [draft]=parseVoucherText(hdr+'\n0034,Flipkart,FKTEST123,550,0,2032-02-29').rows
  assert.equal(draft.pin,'0034')
  assert.equal(draftToCard(draft,'x').value,0)
  assert.equal(parseVoucherText(hdr+'\n0034,Flipkart,FKTEST123,550,0,2032-02-31').rows[0].status,'review')
  assert.equal(parseVoucherText('Blinkit|BKTEST123|0123|500|2032-03-01').rows[0].status,'review')
})
test('CSV aliases never mistake voucher PIN for code or invent a deadline',()=>{
 const table=[['Voucher PIN','Brand Name','Voucher Code','Amount'],['0123','Blinkit','BKTEST499','500']]
 const [c]=mapCsvRows(table,guessMapping(table[0]))
 assert.deepEqual([c.code,c.pin,c.expiry],['BKTEST499','0123',''])
})
test('old backup cannot reopen or overwrite a spent voucher',()=>{
 const spent={...card,status:'used' as const,value:0}
 const extra={...card,id:'two',code:'NEW78999'}
 assert.deepEqual(mergeBackup([spent],[card,extra,extra]),[spent,extra])
})
test('expiry uses local calendar, 7/3/1/0 days across leap day and paise display',()=>{
 const start=new Date(2032,1,23,0,1)
 assert.deepEqual(reminderPlan([card],settings,start),{'2032-02-23':1,'2032-02-27':1,'2032-02-29':1,'2032-03-01':1})
 const [rem]=dueReminders([card],settings,start)
 assert.equal(rem.days,7)
 assert.match(rem.body,/₹500 /)
 assert.equal(dueReminders([card],settings,new Date(2032,2,1,23,59))[0].days,0)
 assert.equal(inQuietHours(settings,start),true)
 assert.equal(inQuietHours(settings,new Date(2032,1,23,7)),false)
})
test('no schedule after expiry, use, archive, disabling or clearing days',()=>{
 const now=new Date(2032,1,28)
 for(const patch of [{status:'used' as const},{status:'archived' as const},{value:0},{expiry:''},{expiry:'2032-02-27'}])
   assert.deepEqual(reminderPlan([{...card,...patch}],settings,now),{})
 assert.deepEqual(reminderPlan([card],{...settings,reminderDays:[]},now),{})
 assert.deepEqual(reminderPlan([card],{...settings,notifications:false},now),{})
})
test('two different PINs for the same code need review on both rows',()=>{
 const input=line+'\n\n'+line.replace('0012','9999')
 const rows=classify(parseVoucherText(input).rows,[])
 assert.deepEqual(rows.map(r=>r.status),['conflict','conflict'])
})
test('formatted chat export keeps the leading zero PIN and ignores the sender and timestamp',()=>{
 const [r]=parseVoucherText('[10:32 AM, 12/12/2026] Sender: *Brand Name:* Blinkit\n🎁 *E-Gift Card Number:* TEST990012\n🔑 *E-Gift Card PIN:* 0045\n💰 *GC Value:* 500\n📅 *Voucher expiry:* 2031-12-31').rows
 assert.deepEqual([r.brand,r.code,r.pin,r.expiry],['Blinkit','TEST990012','0045','2031-12-31'])
 assert.equal(r.status,'ready')
})
test('conflicting PINs in a single message need review',()=>{
 const [r]=parseVoucherText('Brand: Blinkit\nCode: TEST990012 PIN: 1234 PIN: 0088\nAmount: 500\nExpiry: 2031-12-31').rows
 assert.equal(r.status,'review')
})
