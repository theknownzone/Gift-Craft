# Install into the packaged Home component, before packaging assets.
folder106=here/'banners'
sub('slot48=classic102?b:4','slot48=item102?b:4','isolate seasonal styling')
sub('weekly95=slot48===plan43.weekly&&!feature33&&!d','weekly95=!!item102?.weekly&&!feature33&&!d','weekly only on its own slide')
sub('weekly95?pickWeekly95(l,S):null,[weekly95,l,S]', 'weekly95?item102.weekly:null,[weekly95,item102]', 'no duplicate merchant on weekly panel')
sub('"data-index102":deck102.index','"data-index102":deck102.index,"data-art106":deck102.item!==undefined?"yes":undefined,"data-moment106":item102?.moment','stable artboard')
sub('tab:.44,copy:.67','tab:.5,category104:.56,copy:.67','balance manual navigation sounds')
for part106 in ('manager.js','motion.js','studio.js','scenes.js','carousel.js'):
    js+='\n'+(folder106/part106).read_text()+'\n'
flow_css+='\n'+(folder106/'home.css').read_text()+'\n'
new_files['assets/banners/clock.js']=(folder106/'clock.js').read_bytes()
