import {rate} from './sim.mjs';
const T3=['loom_warden','drowned_void','crystal_husk'], B=['tangle_mote','tangle_mote'];
for(const tier of ['t3','t4'])for(const lv of [6,7,8,9,10])console.log('trial3',tier,'lv'+lv,JSON.stringify(rate(T3,lv,tier,{},60)));
for(const tier of ['t4'])for(const lv of [6,7,8,9,10,11])console.log('boss',tier,'lv'+lv,JSON.stringify(rate(B,lv,tier,{},60)));
for(const m of [1,0.85,0.75])for(const lv of [7,8,9])console.log('boss x'+m,'t4 lv'+lv,JSON.stringify(rate(B,lv,'t4',{hp:m,atk:m,mag:m},60)));
for(const m of [1,0.85,0.75])for(const lv of [6,7])console.log('trial3 x'+m,'t4 lv'+lv,JSON.stringify(rate(T3,lv,'t4',{hp:m,atk:m,mag:m},60)));
