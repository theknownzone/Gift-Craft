// A staggered descent after the lid clears. Use scene time, including still mode.
 for(const [i,x,y,size,angle] of [[0,755,331,74,-.52],[1,893,324,63,.44],[2,822,302,84,.1],[3,938,351,52,1.25]]){
  const startLeaf=1.48+i*.43;
  if(t<startLeaf)continue;
  const u=p(startLeaf,startLeaf+1.65),left=1-u;
  const sway=left*(66*sin(7*u+i*2)+34*(i%2?1:-1));
  const bounce=sin(Math.PI*p(startLeaf+1.65,startLeaf+1.87));
  photo('mint',x+sway,-58+(y+58)*u*(.42+.58*u)-7*bounce,size,angle+left*(3.4*sin(u*4+i)+2));
 }
