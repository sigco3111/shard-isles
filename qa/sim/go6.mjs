import {chain,rate} from './sim.mjs';
const G=(f,n)=>Array(n).fill(f);
console.log('gull x4 t1 lv6',JSON.stringify(chain(G(['void_gull','void_gull','void_gull'],4),6,'t1',{},80)));
console.log('husk x4 t2 lv7',JSON.stringify(chain(G(['crystal_husk','crystal_husk','crystal_husk'],4),7,'t2',{},80)));
console.log('drowned x4 t3 lv8',JSON.stringify(chain(G(['drowned_void','drowned_void','drowned_void'],4),8,'t3',{},80)));
console.log('trial1-3 t3 lv7',JSON.stringify(chain([['loom_warden','loom_warden'],['loom_warden'],['loom_warden','drowned_void','crystal_husk']],7,'t3',{},80)));
console.log('trial3 single t2 lv7',JSON.stringify(rate(['loom_warden','drowned_void','crystal_husk'],7,'t2',{},80)));
console.log('boss t4 lv7',JSON.stringify(rate(['tangle_mote','tangle_mote'],7,'t4',{},80)),'lv8',JSON.stringify(rate(['tangle_mote','tangle_mote'],8,'t4',{},80)));
