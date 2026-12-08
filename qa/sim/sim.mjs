import fs from 'fs';
import { createBattle, mulberry32 } from '/home/sandbox/dio/diorama-engine/src/battle/atb.js';
import { autoStep } from '/home/sandbox/dio/diorama-engine/src/battle/auto.js';
import { withGear, grantedSkills } from '/home/sandbox/dio/diorama-engine/src/battle/equip.js';
const GEAR = (()=>{const s=fs.readFileSync('/home/sandbox/dio/shard-isles/src/game/gear.js','utf8');const m=s.match(/export const GEAR = (\{[\s\S]*?\n\});/);return eval('('+m[1]+')');})();
const R='/home/sandbox/dio/shard-isles/data/';
const rd=(d)=>Object.fromEntries(fs.readdirSync(R+d).filter(f=>f.endsWith('.json')).map(f=>{const j=JSON.parse(fs.readFileSync(R+d+'/'+f));return [j.id??f.slice(0,-5),j];}));
const data={characters:rd('characters'),enemies:rd('enemies'),skills:rd('skills'),items:rd('items')};
const P=['apprentice','gunner','wanderer'];
const TIERS={
 t0:{apprentice:{weapon:'sewing_needle',armor:'patch_vest',charm:'wind_charm'},gunner:{weapon:'sewing_needle',armor:'patch_vest',charm:'wind_charm'},wanderer:{weapon:'brass_staff',armor:'mist_cloak',charm:'shard_charm'}},
 t1:{apprentice:{weapon:'gale_staff',armor:'sailcloth_vest',charm:'compass_charm'},gunner:{weapon:'gale_dagger',armor:'sailcloth_vest',charm:'compass_charm'},wanderer:{weapon:'gale_staff',armor:'sailcloth_vest',charm:'compass_charm'}},
 t2:{apprentice:{weapon:'archive_staff',armor:'ink_robe',charm:'wax_seal_charm'},gunner:{weapon:'archive_blade',armor:'ink_robe',charm:'wax_seal_charm'},wanderer:{weapon:'archive_staff',armor:'ink_robe',charm:'wax_seal_charm'}},
 t3:{apprentice:{weapon:'rift_staff',armor:'rift_mail',charm:'hollow_charm'},gunner:{weapon:'rift_axe',armor:'rift_mail',charm:'hollow_charm'},wanderer:{weapon:'rift_staff',armor:'rift_mail',charm:'hollow_charm'}},
 t4:{apprentice:{weapon:'skyway_staff',armor:'severed_plate',charm:'needle_charm'},gunner:{weapon:'skyway_sword',armor:'severed_plate',charm:'needle_charm'},wanderer:{weapon:'skyway_staff',armor:'severed_plate',charm:'needle_charm'}},
};
export function run(foes,lv,tier,seed,over={},carry=null){
  const eq=TIERS[tier]; const units=[];
  for(const id of P){const c=data.characters[id];let st=withGear(c.stats,eq[id],GEAR);const k=1+0.12*(lv-1);st={...st};for(const key of ['hp','mp','atk','def','mag','mdef'])if(st[key])st[key]=Math.round(st[key]*k);
    units.push({id,side:'ally',name:id,stats:st,skills:[...(c.skills??[]),...grantedSkills(eq[id],GEAR,c.skills??[])]});}
  foes.forEach((f,i)=>{const e=data.enemies[f];const s={...e.stats};for(const[k,v]of Object.entries(over))if(s[k])s[k]=Math.round(s[k]*v);units.push({id:f+i,side:'foe',name:f,stats:s,elem:e.elem,skills:e.skills});});
  const items=JSON.parse(JSON.stringify(data.items)); items.potion.count=5;
  const b=createBattle({units,skills:data.skills,items,rng:mulberry32(seed),wait:false});
  if(carry)for(const u of b.units)if(u.side==='ally'&&carry[u.id]){u.hp=Math.max(1,carry[u.id].hp);u.mp=carry[u.id].mp;}
  const pol={mp:'normal',items:'emergency'};
  let t=0;const hp0=()=>b.units.filter(u=>u.side==='ally').map(u=>u.hp/u.maxHp);
  let acc=0;while(!b.over&&t<900){b.tick(0.05);acc+=0.05;if(acc>0.45){acc=0;autoStep(b,pol,{skills:data.skills,items});}t+=0.05;}
  const al=b.units.filter(u=>u.side==='ally');
  return {state:Object.fromEntries(al.map(u=>[u.id,{hp:u.hp,mp:u.mp}])),win:b.over==='victory',hpLeft:al.reduce((s,u)=>s+u.hp,0)/al.reduce((s,u)=>s+u.maxHp,0),t};
}
export function rate(foes,lv,tier,over,n=40){let w=0,h=0;for(let i=0;i<n;i++){const r=run(foes,lv,tier,1000+i,over);if(r.win){w++;h+=r.hpLeft;}}return {win:w/n,hp:w?+(h/w).toFixed(2):0};}
export function chain(groups,lv,tier,over,n=40){let ok=0,reach=[0,0,0,0,0,0];for(let i=0;i<n;i++){let st=null,done=true;for(let g=0;g<groups.length;g++){const r=run(groups[g],lv,tier,2000+i*7+g,over,st);if(!r.win){done=false;break;}reach[g]++;st=r.state;}if(done)ok++;}return {chainWin:ok/n,reach:reach.slice(0,groups.length).map(x=>x/n)};}
if(process.argv[2]==='probe'){console.log(JSON.stringify(run(['void_gull','void_gull','void_gull'],6,'t1',1)));}
