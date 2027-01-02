from pathlib import Path
import random
src=Path('test_scanner113.py').read_text().split('\nop()\n')[0].replace('2026-12-29T09:33','2027-01-02T09:33')
random.seed(129)
rows=[("Amazon","8472615390654827","0482","500"),("Swiggy","7384650291564820","5048","750"),("Zomato","ZMT9XK72BC34","0079","1000"),("Croma","7305819460281735","2813","2500"),("Amazon","AQ9B02ILS5Z8","0061","3750")]
for i in range(15):
 rows.append((['Swiggy','Amazon','Croma'][i%3],str(random.randrange(10**15,10**16)),str(random.randrange(10000)).zfill(4),str((1+i)*100)))
src=src[:src.index('cases=')]+'cases='+repr(rows)+'\n'+src[src.index('def card(row)'):]
src=src.replace("if i==5","if i==20").replace("31/12/2027","31/12/{2026 if i==0 else 2027}")
exec(src)
t.set_default_timeout(120000)
def read():
 return t.locator('.scan-item').evaluate_all("""es=>es.map(e=>[...e.querySelectorAll('input')].map(x=>x.type=='checkbox'?x.checked:x.value))""")
op()
start=time.monotonic()
upload(*range(20));ready()
got=read()
print('BATCH',len(got),time.monotonic()-start,got)
for i,(brand,code,pin,amount) in enumerate(rows):
 a=next((r for r in got if code in r),[])
 print('MATCH',i,brand in a,code in a,pin in a,amount in a,('2026-12-31' if i==0 else '2027-12-31') in a)
assert len(got)==20
for i,(brand,code,pin,amount) in enumerate(rows):
 a=got[i]
 assert a[0:3]==[brand,amount,'2026-12-31' if i==0 else '2027-12-31'] and a[4]==pin
 assert a[3]==code or a[5]==False
close()
op();upload(0);ready();print('EXPIRED',read(),body()[-500:])
if not t.locator('.scan-pick input').first.is_checked():t.locator('.scan-pick').first.tap();wait(200)
print('buttons',buttons()[-300:])
t.get_by_role('button',name=re.compile('^Save 1 card',re.I)).first.tap(timeout=4000);wait(700)
print('SAVED',body()[:400])
t.reload();wait(2000)
print('RELOAD',body()[:400])
go('Shelf');print('SHELF',body()[:500])
op();upload(0);ready()
print('DUP',body()[-400:],read(),errors)
check('Already on your shelf' in body() and '0 selected' in body(),'duplicate after reload')
b.close();p.stop()
