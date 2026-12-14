import { readFileSync } from 'node:fs';
const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH));
const number = event.number || event.issue.number;
const api = async (path, method = 'GET', body) => {
  const res = await fetch(process.env.GITHUB_API_URL + '/repos/' + process.env.GITHUB_REPOSITORY + path, {
    method, headers: {Authorization: 'Bearer ' + process.env.GH_TOKEN, 'Content-Type': 'application/json'},
    body: body && JSON.stringify(body),
  });
  if (!res.ok) throw Error(path + ' returned ' + res.status + ' ' + (await res.json()).message);
  return res.json();
};
const pr = await api('/pulls/' + number);
if (pr.state !== 'open') process.exit(0);
const comments = await api('/issues/' + number + '/comments?per_page=100');
const bot = comments.find(c => c.user.login === 'cloudflare-workers-and-pages[bot]' &&
  c.body.includes(pr.head.sha.slice(0,7)));
const preview = bot?.body.match(/https:\/\/[a-z0-9-]+-fieldhouse\.duncany12\.workers\.dev(?=["/])/i)?.[0];
if (!preview) process.exit(0); // The build bot updates its comment after deployment.
const marker = '<!-- fieldhouse-preview -->';
const old = comments.find(c => c.user.login === 'github-actions[bot]' && c.body.startsWith(marker));
const route = pr.body?.match(/^Review screen:\s*(\?\S+)/im)?.[1];
const params = new URLSearchParams(route || '?event=demo-hoops-classic&signin=organizer&tab=board');
const url = new URL(preview);
for (const key of ['event','game','signin','tab','screen']) {
  if (/^[a-z0-9_-]{1,70}$/i.test(params.get(key) || '')) url.searchParams.set(key,params.get(key));
}
const body = marker+'\n[Preview]('+preview+') · [See it here]('+url.href+') · '+pr.head.sha.slice(0,7);
if (body !== old?.body) await api(old ? '/issues/comments/'+old.id : '/issues/'+number+'/comments', old?'PATCH':'POST', {body});
