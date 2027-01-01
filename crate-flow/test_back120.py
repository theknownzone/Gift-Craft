"""Run on an unpacked build in a temporary test profile."""
from pathlib import Path
exec(Path(__file__).with_name('test_all111.py').read_text().split('# Exercise')[0].replace('2026-12-29T09:33','2027-01-01T09:33'))
tap('Load demo vault');tap('Add demos');wait(500)
def back(expected="1"):
 assert t.evaluate('window.crateBack76()')==expected
 wait(420)
stage=t.locator('.showcase__stage').first
stage.locator('.showcase__go').tap();wait(440)
assert t.locator('dialog.recap117[open]').count()==1
back()
check(not t.locator('dialog.recap117[open]').count(),'recap closes')
search=t.locator('#home-search')
search.fill('Zomato');wait(450)
back()
check(search.input_value()=='','search clears')
back("0")
search.fill('Zomato');wait(450);texttap('Zomato')
assert btn('Close details').is_visible()
back()
check(not btn('Close details').is_visible(),'voucher closes')
go('Shelf');tap('Dining')
t.get_by_role('button',name=re.compile('^Zomato, Food')).first.tap();wait(400)
t.get_by_text('Zomato',exact=True).last.tap();wait(420)
back()
check('1 card' in body(),'return to folder')
back()
check('3 cards' in body(),'return to filtered Shelf')
tap('Clear filters')
check('12 cards' in body(),'clear filters')
back()
check(t.locator('.app').get_attribute('data-page')=='home' and not errors,'return to Home')
b.close();p.stop()
