import {chain} from './sim.mjs';
const G=(f,n)=>Array(n).fill(f);
const cases=[['gull',['void_gull','void_gull','void_gull'],'t1',6],['husk',['crystal_husk','crystal_husk','crystal_husk'],'t2',7],['drowned',['drowned_void','drowned_void','drowned_void'],'t3',8]];
for(const [n,g,tier,lv] of cases){for(const m of [1,0.9,0.8,0.7,0.6]){const o={hp:m,atk:m,mag:m};console.log(n,tier,'lv'+lv,'x'+m,JSON.stringify(chain(G(g,4),lv,tier,o,60)));}}
// atk-only
for(const [n,g,tier,lv] of cases){for(const m of [0.85,0.75,0.65]){console.log(n,'atk-only x'+m,JSON.stringify(chain(G(g,4),lv,tier,{atk:m,mag:m},60)));}}
