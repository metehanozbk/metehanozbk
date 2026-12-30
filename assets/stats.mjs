async function main() {
  // Draws one card with the all-time totals, the last 12 months and the most used languages.
  const login = process.env.LOGIN, host = 'https://github-readme-stats-orpin-two-88.vercel.app/api';
  const get = async url => { const r = await fetch(url); if (!r.ok) throw new Error(r.status + ' ' + url); return r.text(); };
  const stats = await get(`${host}?username=${login}&count_private=true&include_all_commits=true&show=prs_merged`);
  const langs = await get(`${host}/top-langs/?username=${login}&layout=compact&langs_count=10`);
  const num = k => { const m = stats.match(new RegExp(k + '\\s*:\\s*(\\d+)')); if (!m) throw new Error('Missing ' + k); return +m[1]; };
  const all = [...langs.matchAll(/data-testid="lang-name"[^>]*>\s*([^<]+?)\s+([\d.]+)%/g)].map(m => [m[1], +m[2]]);
  if (!all.length) throw new Error('No languages');
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { authorization: 'bearer ' + process.env.GITHUB_TOKEN, 'content-type': 'application/json' },
    body: JSON.stringify({ query: 'query($l:String!){user(login:$l){contributionsCollection{contributionCalendar{weeks{contributionDays{date contributionCount}}}}}}', variables: { l: login } }),
  });
  const days = (await res.json()).data.user.contributionsCollection.contributionCalendar.weeks.flatMap(w => w.contributionDays);
  const sums = {};
  for (const d of days) sums[d.date.slice(0, 7)] = (sums[d.date.slice(0, 7)] ?? 0) + d.contributionCount;
  const months = Object.entries(sums).slice(-12), peak = Math.max(...months.map(m => m[1]), 1);

  const W = '#F3F1EC', D = '#9C9A95', G = '#D9BE8C', nf = n => n.toLocaleString('en-US'), f = n => +n.toFixed(2);
  const text = (x, y, s, t, more = '') => `<text x="${x}" y="${y}" font-size="${s}" ${more}>${t}</text>`;
  const cell = (x, v, label) => text(x, 174, 25, nf(v), 'font-weight="600"') + text(x, 197, 16, label, `fill="${D}"`);

  // Last 12 months
  const bars = months.map(([m, v], i) => {
    const h = Math.max(3, (v / peak) * 62), x = 46 + i * 31.6, top = v === peak;
    return `<rect class="u" style="animation-delay:${f(i * 0.06)}s" x="${f(x)}" y="${f(296 - h)}" width="21" height="${f(h)}" rx="3" fill="${top ? 'url(#m)' : '#4A5063'}"/>`
      + text(f(x + 10.5), 317, 14, new Date(m + '-01').toLocaleDateString('en-GB', { month: 'narrow', timeZone: 'UTC' }), `text-anchor="middle" fill="${top ? G : D}"`)
      + (top ? text(f(x + 21), f(287 - h), 15, nf(v), `text-anchor="end" font-weight="600" fill="${G}"`) : '');
  }).join('');

  // Languages
  const tints = ['#8FB1F0', G, '#7FC8A9', '#F0A35E', '#EC93A8', '#B7D36B'];
  const list = all.slice(0, 6), rest = 100 - list.reduce((s, l) => s + l[1], 0);
  if (rest >= 0.5) list.push(['Other', rest]);
  const R = 72, C = 2 * Math.PI * R;
  let at = 0;
  const ring = list.map(([, p], i) => {
    const len = Math.max(1, (p / 100) * C - 4), arc = `<circle r="${R}" fill="none" stroke="${tints[i] ?? '#5B5E68'}" stroke-width="20" stroke-dasharray="${f(len)} ${f(C - len)}" stroke-dashoffset="${f(-at)}"/>`;
    at += (p / 100) * C;
    return arc;
  }).join('');
  const y0 = 200 - ((list.length - 1) * 31) / 2;
  const rows = list.map(([n, p], i) => {
    const y = y0 + i * 31;
    return `<circle cx="676" cy="${y - 5.5}" r="5" fill="${tints[i] ?? '#5B5E68'}"/>` + text(689, y, 16, n) + text(838, y, 16, p.toFixed(1) + '%', `text-anchor="end" fill="${D}"`);
  }).join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 344" role="img" aria-label="${nf(num('Total Commits'))} commits, ${nf(num('Total PRs'))} pull requests. Most used languages: ${list.map(l => l[0] + ' ' + l[1].toFixed(1) + '%').join(', ')}" font-family="'Segoe UI',Inter,-apple-system,'Helvetica Neue',Arial,sans-serif" fill="${W}">
<style>.u{transform-box:fill-box;transform-origin:bottom;animation:u .9s cubic-bezier(.2,.9,.3,1.1) both}@keyframes u{from{transform:scaleY(0)}}.o{animation:o 24s linear infinite}@keyframes o{to{transform:rotate(360deg)}}@media(prefers-reduced-motion:reduce){.u,.o{animation:none}}</style>
<defs><linearGradient id="b" x2="1" y2="1"><stop stop-color="#141518"/><stop offset="1" stop-color="#0B0C0E"/></linearGradient><linearGradient id="e" x2="1" y2="1"><stop stop-color="${G}" stop-opacity=".7"/><stop offset=".35" stop-color="#2C2D31"/><stop offset="1" stop-color="${G}" stop-opacity=".3"/></linearGradient><linearGradient id="m" x2="1" y2="1"><stop stop-color="#F6E7C6"/><stop offset="1" stop-color="#B08F58"/></linearGradient><radialGradient id="l"><stop stop-color="#8FB1F0" stop-opacity=".13"/><stop offset="1" stop-color="#8FB1F0" stop-opacity="0"/></radialGradient></defs>
<rect width="880" height="344" rx="18" fill="url(#b)"/><ellipse cx="562" cy="194" rx="220" ry="150" fill="url(#l)"/>
${text(46, 62, 22, 'All time', 'font-weight="300"')}${text(44, 124, 54, nf(num('Total Commits')), 'font-weight="700" fill="url(#m)"')}${text(210, 124, 18, 'commits', `fill="${D}"`)}
${cell(46, num('Total PRs'), 'pull requests')}${cell(190, num('Total PRs Merged'), 'merged')}${cell(300, num('Total Issues'), 'issues')}
${text(46, 230, 15, 'Contributions by month', `fill="${D}"`)}${bars}<path d="M442 44V300" stroke="#2C2D31"/>
${text(474, 62, 22, 'Languages', 'font-weight="300"')}<g transform="translate(562 194)"><g transform="rotate(-90)">${ring}</g><circle r="92" fill="none" stroke="${G}" stroke-opacity=".25"/><g class="o"><circle cy="-92" r="3.5" fill="${G}"/></g>${text(0, 4, 30, Math.round(list[0][1]) + '%', 'text-anchor="middle" font-weight="700"')}${text(0, 26, 15, list[0][0], `text-anchor="middle" fill="${D}"`)}</g>
${rows}<rect x="1" y="1" width="878" height="342" rx="17" fill="none" stroke="url(#e)" stroke-width="1.5"/></svg>`;
  const { writeFile } = await import('node:fs/promises');
  await writeFile('assets/stats.svg', svg);
  console.log(num('Total Commits'), 'commits,', all.length, 'languages');
}
main().catch(e => console.log('::warning::Kept the previous stats card. ' + e.message));
