import {rate} from './sim.mjs';
const S=[
 ['갈매기4연전 void_gull x4',['void_gull','void_gull','void_gull','void_gull'],[5,6,7,8],'t1'],
 ['유리꽃 crystal_husk x3',['crystal_husk','crystal_husk','crystal_husk'],[6,7,8,9],'t2'],
 ['익사자 drowned_void x3',['drowned_void','drowned_void','drowned_void'],[7,8,9,10],'t3'],
 ['시련3 warden+void+husk',['loom_warden','drowned_void','crystal_husk'],[8,9,10,11],'t4'],
 ['별추락 보스 mote x2',['tangle_mote','tangle_mote'],[12,13,14,15],'t4'],
];
for(const [n,f,lvs,tier] of S){console.log(n,tier);for(const lv of lvs)console.log(' lv'+lv,JSON.stringify(rate(f,lv,tier,{},40)));}
