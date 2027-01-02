// The teams a fan follows. It only changes what this person sees
// first, so it needs no approval from the team. Kept in this browser, separately for each account.
const key = id => `quantatracker-following:${id || 'visitor'}`;
const clean = list => (Array.isArray(list) ? list : []).filter(item => item && typeof item.team === 'string' && item.team)
  .map(({team, player}) => ({team, player: typeof player === 'string' ? player : ''}));

export const followTeam = (list, team) => list.some(item => item.team === team) ? list : [...list, {team, player: ''}];
export const unfollowTeam = (list, team) => list.filter(item => item.team !== team);
export function followingStore(storage) {
  const memory = new Map();
  const read = id => {
    if (memory.has(id)) return memory.get(id);
    let list = [];
    try { list = clean(JSON.parse(storage().getItem(key(id)))); } catch {}
    memory.set(id, list);
    return list;
  };
  const write = (id, list) => {
    memory.set(id, list);
    try { list.length ? storage().setItem(key(id), JSON.stringify(list)) : storage().removeItem(key(id)); } catch {}
  };
  return {
    read, write,
    // Teams picked before signing in come along to the account.
    signIn(id) {
      const before = read('');
      if (!id || !before.length) return;
      write(id, before.reduce((list, {team, player}) => list.some(item => item.team === team) ? list : [...list, {team, player}], read(id)));
      write('', []);
    },
  };
}
