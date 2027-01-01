exec(open('test_latency121.py').read().split("tap('Load demo vault')")[0].replace("10:30","13:31"))
t.add_init_script("""(()=>{const W=window.Worker;window.Worker=class extends W{postMessage(m,...args){if(m?.token===undefined)super.postMessage(m,...args)}}})()""")
t.reload();wait(700)
tap('Load demo vault');tap('Add demos');wait(800)
stage=t.locator('.showcase__stage').first
def idx():return int(stage.get_attribute('data-index102'))
def next_auto():
 old=idx()
 t.wait_for_function('old=>Number(document.querySelector(".showcase__stage").dataset.index102)!==old',arg=old,timeout=8900)
 print('auto',old,idx())
 assert idx()==(old+1)%16
next_auto()
cdp=t.context.new_cdp_session(t)
def swipe():
 for d in [0,25,65,120,180,None]:
  cdp.send("Input.dispatchTouchEvent",{"type":"touchStart" if d==0 else "touchEnd" if d==None else "touchMove","touchPoints":[] if d==None else [{"x":270-d,"y":205}]})
 wait(400)
swipe();assert idx()==2
next_auto()
seen=[]
for i in [4,6]:
 while idx()<i:swipe()
 wait(1900)
 row=t.evaluate("""()=>{let f=document.querySelector('.counter__find'),p=getComputedStyle(f,'::before'),h=document.querySelector('.topbar');return [getComputedStyle(h).backgroundImage,p.backdropFilter,p.maskImage,document.querySelector('.reel110').getAnimations({subtree:true}).filter(a=>a.playState==='running').map(a=>a.animationName)]}""")
 print(i,row)
 shot("preview"+str(i))
 assert 'blur' in row[1] and '50%' in row[2] and row[3]
 seen.append(row[0])
assert seen[0]!=seen[1]
go('Shelf');go('Home');next_auto()
t.evaluate("window.dispatchEvent(new Event('pageshow'))")
next_auto()
t.emulate_media(reduced_motion="reduce")
old=idx();wait(7400);assert idx()==old
assert not errors,errors
print("PASS")
b.close();p.stop()
