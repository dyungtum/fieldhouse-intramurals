export const demoAccounts = [
  { id: 'demo-scorekeeper', username: 'scorekeeper', password: 'scorekeeper1', role: 'scorekeeper', label: 'Scorekeeper' },
  { id: 'demo-guest', username: 'guest', password: 'guest1', role: 'guest', label: 'Tournament guest', tournaments: ['demo-hoops-classic', 'demo-river-city'] },
  { id: 'demo-coach', username: 'coach', password: 'coach1', role: 'coach', label: 'Coach', tournaments: ['demo-hoops-classic', 'demo-river-city'] },
  { id: 'demo-parent', username: 'parent', password: 'parent1', role: 'parent', label: 'Parent', email: 'jamie.ellis@example.com', tournaments: ['demo-hoops-classic'], children: ['demo-athlete-alex', 'demo-sharks-4'] },
  // Someone who just made an account: no team and no player yet. Everything starts from here.
  { id: 'demo-new-parent', username: 'newparent', password: 'newparent1', role: 'parent', label: 'New parent', email: 'dana.vance@example.com' },
  { id: 'demo-user', username: 'organizer', password: 'organizer1', role: 'organizer', label: 'Organizer' },
  { id: 'demo-player', username: 'morgan', password: 'morgan1', role: 'player', workspace: 'im', label: 'Morgan Player' },
  { id: 'league-sam', username: 'sam', password: 'sam1', role: 'player', workspace: 'im', label: 'Sam Rivera' },
  { id: 'demo-official', username: 'official', password: 'official1', role: 'official', workspace: 'im', label: 'Casey Referee' },
];

const sessionKey = 'quantatracker-demo-session';

// These accounts exercise the UI with fictional data served by GitHub Pages.
export function readDemoSession() {
  try {
    // Remembered across tabs and visits (localStorage), so testers stay signed in. Older tabs used sessionStorage.
    const id = localStorage.getItem(sessionKey) || sessionStorage.getItem(sessionKey);
    return demoAccounts.find(account => account.id === id) || null;
  } catch {
    return null;
  }
}

export function authenticateDemo(username, password) {
  return demoAccounts.find(account => account.username === username.trim().toLowerCase() && account.password === password) || null;
}

export function writeDemoSession(account) {
  try {
    for (const storage of [localStorage, sessionStorage]) {
      if (account) storage.setItem(sessionKey, account.id);
      else storage.removeItem(sessionKey);
    }
  } catch {
    // The active tab can still run the demo if session storage is disabled.
  }
}

export function canScore(account) {
  return account?.role === 'organizer' || account?.role === 'scorekeeper';
}

export function canSeeTournamentStats(account, tournamentId) {
  return canScore(account) || Boolean(account?.tournaments?.includes(tournamentId));
}
