import {rate} from './sim.mjs';
for (const tier of ['t1','t2','t3']) for (const lv of [8,10,12]) console.log('trial2 loom_warden',tier,'lv'+lv,JSON.stringify(rate(['loom_warden'],lv,tier,{},40)));
