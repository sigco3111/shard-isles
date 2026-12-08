import {rate,chain} from './sim.mjs';
const T3=['loom_warden','drowned_void','crystal_husk'];
for(const tier of ['t1','t2'])for(const lv of [6,7])for(const m of [1,0.9,0.8])console.log('trial3',tier,'lv'+lv,'x'+m,JSON.stringify(rate(T3,lv,tier,{hp:m,atk:m,mag:m},60)));
// trial chain 1->2->3
const ch=[['loom_warden','loom_warden'],['loom_warden'],T3];
for(const tier of ['t2','t3'])for(const lv of [6,7,8])for(const m of [1,0.85])console.log('trial1-3 chain',tier,'lv'+lv,'x'+m,JSON.stringify(chain(ch,lv,tier,{hp:m,atk:m,mag:m},60)));
