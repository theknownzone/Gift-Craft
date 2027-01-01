from pathlib import Path
exec(Path(__file__).with_name('test_all111.py').read_text().split('# Exercise')[0].replace('2026-12-29T09:33','2027-01-01T09:33'))
tap('Load demo vault');tap('Add demos');wait(480)
def expired():
 t.get_by_role('button',name=re.compile('^lapsed$',re.I)).last.tap();wait(350);tap('Show 1')
 check('Expired' in body() and 'Flipkart' in body(),'expired only')
def all_cards():
 go('Shelf');check('Everything' in body() and '12 cards' in body() and 'Clear filters' not in buttons(),'unfiltered Shelf')
tap('Filter vouchers');expired()
go('Home');all_cards()
go('Home');tap('Filter vouchers');expired()
assert t.evaluate('window.crateBack76()')=='1'
wait(450);all_cards()
tap('Filters');expired();go('Home');go('Shelf')
check('Expired' in body() and 'Flipkart' in body(),'direct Shelf filter retained')
tap('Clear filters');go('Home');tap('Expiring soon');check('2 cards' in body() and 'Zomato' in body(),'expiring soon only')
go('Home');all_cards()
check(not errors,'no JS errors')
b.close();p.stop()
