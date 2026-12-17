import test from 'node:test'
import assert from 'node:assert/strict'
import {parseVoucherText} from '../src/lib/voucherImport.ts'

for (const amount of [100,750,3750]) {
  test('Side by side import keeps both PINs at Rs '+amount,()=>{
    const data = `₹${amount*2} paid successfully
Voucher 1/2
BookMyShow     BookMyShow
Gift Voucher worth Rs. ${amount}      Gift Voucher worth Rs. ${amount}
Expires on 06/06/27     Expires on 06/06/27
Code       Code
TESTAK5821     TESTMF7835
Pin      Pin
0012345678901230     0012345678901231
Redeem now on BookMyShow    Redeem now on BookMyShow
You earned 6 cashback!`
    assert.deepEqual(parseVoucherText(data).rows.map(x=>[x.value,x.pin,x.code]),[
      [amount,'0012345678901230','TESTAK5821'],
      [amount,'0012345678901231','TESTMF7835']
    ])
  })
}
