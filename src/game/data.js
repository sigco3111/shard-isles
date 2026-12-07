// Loads game data listed in data/manifest.json.
const base = import.meta.env.BASE_URL;
const get = async (p) => (await fetch(`${base}${p}`)).json();
export async function loadData(kinds = ['characters', 'enemies', 'skills', 'items']) {
  const man = await get('data/manifest.json'), out = {};
  for (const k of kinds) { out[k] = {}; await Promise.all(man[k].map(async (id) => { out[k][id] = await get(`data/${k}/${id}.json`); })); }
  return out;
}
