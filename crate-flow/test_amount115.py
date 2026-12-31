"""Run against the unpacked APK with Chromium, Playwright and synthetic vouchers."""
from pathlib import Path
scan_test=Path(__file__).with_name('test_scanner113.py').read_text()
pre,post=scan_test.split("tap('Save 4 cards');wait(500)")
exec(pre)
amount=t.locator('input.scan-input[inputmode=decimal]').first
amount.fill('125.50')
check(amount.input_value()=='125.50' and '4 selected' in body(),'scanner preserves paise')
for bad in ['125.500','-125','1,25','2e3','12.3.4','0','9999999999999999999']:
 amount.fill(bad)
 check('3 selected' in body(),'blocked '+bad)
amount.fill('₹1,250.50')
check(amount.input_value()=='1250.50' and '4 selected' in body(),'grouped paste')
tap('Save 4 cards');wait(500)
t.reload();wait(1800);go('Shelf');check('₹1,250.50' in body(),'exact paise after reload')
exec(post)
