import {chain,rate} from './sim.mjs';
const G=[['loom_warden','loom_warden'],['loom_warden'],['loom_warden','drowned_void','crystal_husk']];
for (const tier of ['t1','t2','t3']) for (const lv of [10,12]) console.log('chain',tier,'lv'+lv,JSON.stringify(chain(G,lv,tier,{},40)),'t3 alone',JSON.stringify(rate(G[2],lv,tier,{},40)));
