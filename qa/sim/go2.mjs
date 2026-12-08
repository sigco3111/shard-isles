import {chain} from './sim.mjs';
const G=(f,n)=>Array(n).fill(f);
const gull=['void_gull','void_gull','void_gull'];
for(const tier of ['t0','t1'])for(const lv of [5,6,7])console.log('gull x4 chain',tier,'lv'+lv,JSON.stringify(chain(G(gull,4),lv,tier,{})));
const husk=['crystal_husk','crystal_husk','crystal_husk'];
for(const tier of ['t1','t2'])for(const lv of [6,7,8])console.log('husk x4 chain',tier,'lv'+lv,JSON.stringify(chain(G(husk,4),lv,tier,{})));
const dv=['drowned_void','drowned_void','drowned_void'];
for(const tier of ['t2','t3'])for(const lv of [7,8,9])console.log('drowned x4 chain',tier,'lv'+lv,JSON.stringify(chain(G(dv,4),lv,tier,{})));
