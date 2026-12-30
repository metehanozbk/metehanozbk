async function main() {
  // Draws the last year of GitHub contributions as a round city: one lot per day, height = contributions.
  const login = process.env.LOGIN;
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { authorization: 'bearer ' + process.env.GITHUB_TOKEN, 'content-type': 'application/json' },
    body: JSON.stringify({ query: 'query($l:String!){user(login:$l){contributionsCollection{contributionCalendar{weeks{contributionDays{date contributionCount}}}}}}', variables: { l: login } }),
  });
  const json = await res.json();
  const weeks = json.data?.user?.contributionsCollection.contributionCalendar.weeks;
  if (!weeks) throw new Error('No calendar: ' + JSON.stringify(json.errors ?? json));
  const lots = weeks.flatMap((w, i) => w.contributionDays.map(d => ({ w: i, date: d.date, day: new Date(d.date).getUTCDay(), v: d.contributionCount })));

  // Figures
  const total = lots.reduce((s, l) => s + l.v, 0), active = lots.filter(l => l.v).length;
  const top = lots.reduce((a, b) => (b.v > a.v ? b : a));
  let best = 0, run = 0;
  for (const l of lots) { run = l.v ? run + 1 : 0; best = Math.max(best, run); }
  const say = (d, o) => new Date(d).toLocaleDateString('en-GB', { timeZone: 'UTC', ...o });
  const nf = n => n.toLocaleString('en-US');

  // Projection
  const S = 12.1, CX = 566, CY = 322, yaw = 0.75, sp = Math.sin(0.6), cp = Math.cos(0.6);
  const cy = Math.cos(yaw), sy = Math.sin(yaw), f = n => +n.toFixed(1);
  const pr = (x, y, z) => [CX + S * (x * sy - z * cy), CY + S * ((x * cy + z * sy) * sp - y * cp)];
  const pt = p => f(p[0]) + ' ' + f(p[1]);
  let seed = 91;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const ang = w => -Math.PI / 2 + ((w + 1) / (weeks.length + 1)) * Math.PI * 2;
  const ell = (r, fill, more = '', y = 0) => `<ellipse cx="${CX}" cy="${f(CY - y * S * cp)}" rx="${f(r * S)}" ry="${f(r * S * sp)}" fill="${fill}" ${more}/>`;
  const orbit = r => `M${f(CX - r * S)} ${CY}a${f(r * S)} ${f(r * S * sp)} 0 1 1 ${f(2 * r * S)} 0a${f(r * S)} ${f(r * S * sp)} 0 1 1 ${f(-2 * r * S)} 0`;
  const skin = v => v > 100 ? ['#A5854F', '#70592F', '#F0D9A8'] : v > 45 ? ['#5B5343', '#38332B', '#A39678'] : v > 20 ? ['#3D4353', '#262A35', '#727A90'] : ['#323849', '#1F2430', '#5A637A'];
  const tall = v => 0.45 + Math.sqrt(v) * 0.76;

  // Buildings, parks and the monument, painted back to front
  const plates = [], items = [];
  lots.forEach((l, i) => {
    const a = ang(l.w), r = 10.8 + l.day * 1.45, x = Math.cos(a) * r, z = Math.sin(a) * r, w = (Math.PI * 2 * r) / (weeks.length + 1);
    const R = [Math.cos(a), Math.sin(a)], T = [-Math.sin(a), Math.cos(a)];
    const at = (t, q, y) => pr(x + T[0] * t + R[0] * q, y, z + T[1] * t + R[1] * q);
    const quad = (s, d, y) => 'M' + [[-s, -d], [s, -d], [s, d], [-s, d]].map(c => pt(at(c[0], c[1], y))).join('L') + 'z';
    plates.push([l.v ? 0 : 1, quad(w * 0.45, 0.64, 0)]);
    const base = at(0, 0, 0), depth = x * cy + z * sy;
    let g = '';
    if (!l.v) {
      const n = 1 + Math.floor(rnd() * 3), near = [];
      for (let k = 0; k < n; k++) near.push([(rnd() - 0.5) * 0.85, (rnd() - 0.5) * 0.85, 0.26 + rnd() * 0.22]);
      for (const [t, q, s] of near) {
        const c = at(t, q, s * 1.2), q2 = s * S;
        g += `<circle cx="${f(c[0])}" cy="${f(c[1])}" r="${f(q2)}" fill="#23503F"/><circle cx="${f(c[0] - q2 * 0.25)}" cy="${f(c[1] - q2 * 0.28)}" r="${f(q2 * 0.62)}" fill="${rnd() > 0.5 ? '#3F7F61' : '#4C8C68'}"/>`;
      }
    } else {
      const h = tall(l.v), bw = Math.min(w * 0.8, 1.25), c = skin(l.v);
      const tiers = l.v > 60 ? [[0, 0.58, 1], [0.58, 0.26, 0.74], [0.84, 0.16, 0.46]] : l.v > 24 ? [[0, 0.74, 1], [0.74, 0.26, 0.68]] : [[0, 1, l.v > 8 ? 0.95 : 0.84]];
      const lit = 0.25 + Math.min(l.v / 70, 1) * 0.55;
      for (const [b, t, s] of tiers) {
        const y0 = b * h, y1 = (b + t) * h, hw = (bw * s) / 2, hd = 0.54 * s;
        for (const [ax, sg] of [[T, 1], [T, -1], [R, 1], [R, -1]]) {
          if ((ax[0] * cy + ax[1] * sy) * sg <= 0.02) continue;
          const side = ax === T, u = side ? hd : hw, e = side ? hw : hd;
          const P = (m, y) => side ? at(e * sg, m, y) : at(m, e * sg, y);
          const face = (ax[0] * sy - ax[1] * cy) * sg;
          g += `<path d="M${pt(P(-u, y0))}L${pt(P(u, y0))}L${pt(P(u, y1))}L${pt(P(-u, y1))}z" fill="${c[face < 0 ? 0 : 1]}"/>`;
          const span = Math.abs(P(u, 0)[0] - P(-u, 0)[0]), cols = Math.max(1, Math.round(span / 4.4)), rows = Math.floor((y1 - y0) / 0.46);
          let win = '';
          for (let m = 0; m < cols; m++) for (let n = 0; n < rows; n++) if (rnd() < lit) win += 'M' + pt(P(-u + ((m + 0.5) / cols) * 2 * u, y0 + ((n + 0.3) / rows) * (y1 - y0))) + 'v-2.4';
          if (win && span > 2.5) g += `<path d="${win}" stroke="${rnd() > 0.35 ? '#FFD591' : '#FFEBC4'}" stroke-width="${f(Math.min(2.1, (span / cols) * 0.5))}"${rnd() > 0.86 ? ` class="k" style="animation-delay:-${f(rnd() * 7)}s"` : ''}/>`;
        }
        g += `<path d="${quad(hw, hd, y1)}" fill="${c[2]}"/>`;
      }
      if (l.v > 45) g += `<path d="M${pt(at(0, 0, h))}V${f(at(0, 0, h + (l.v > 100 ? 1.7 : 0.8))[1])}" stroke="#F0D9A8" stroke-width="1.1"/>`;
    }
    items.push([depth, `<g class="u" style="transform-origin:0 ${f(base[1])}px;animation-delay:${(i * 0.008).toFixed(2)}s">${g}</g>`]);
  });
  const hub = pr(0, 4, 0), foot = pr(0, 0.5, 0);
  items.push([0, `<path d="M${pt(foot)}L${pt(hub)}" stroke="#D9BE8C" stroke-width="3"/><circle cx="${f(hub[0])}" cy="${f(hub[1])}" r="9" fill="url(#m)"/>` +
    ['#7FC8A9', '#F0A35E', '#8FB1F0', '#B7D36B'].map((c, k) => {
      const rx = 19 + k * 5, ry = 7 + k * 4.5;
      return `<g transform="translate(${pt(hub)}) rotate(${k * 47 - 30})"><ellipse rx="${rx}" ry="${ry}" fill="none" stroke="#D9BE8C" stroke-opacity=".75"/><circle r="2.8" fill="${c}"><animateMotion dur="${7 + k * 2}s" repeatCount="indefinite" path="M${-rx} 0a${rx} ${ry} 0 1 1 ${2 * rx} 0a${rx} ${ry} 0 1 1 ${-2 * rx} 0"/></circle></g>`;
    }).join('')]);
  items.sort((a, b) => a[0] - b[0]);

  // Months on the front half of the rim, traffic, stars
  const months = lots.filter(l => l.date.endsWith('-01')).map(l => {
    const a = ang(l.w), p = pr(Math.cos(a) * 23, 0, Math.sin(a) * 23);
    return p[1] > CY - 30 ? `<text x="${f(p[0])}" y="${f(p[1] + 4)}" font-size="14" text-anchor="middle" fill="#D9BE8C">${say(l.date, { month: 'short' })}</text>` : '';
  }).join('');
  let cars = '', stars = '';
  for (let k = 0; k < 26; k++) {
    const r = (k % 3 ? 21.1 : 9.3) + (k % 2 ? 0.34 : -0.34), d = f((k % 3 ? 70 : 34) + rnd() * 20);
    cars += `<circle r="1.7" fill="${k % 2 ? '#FFE2AD' : '#FF7A5C'}"><animateMotion dur="${d}s" begin="-${f(rnd() * d)}s" repeatCount="indefinite" path="${orbit(r)}" ${k % 2 ? '' : 'keyPoints="1;0" keyTimes="0;1" calcMode="linear"'}/></circle>`;
  }
  for (let k = 0; k < 46; k++) stars += `<circle cx="${f(rnd() * 880)}" cy="${f(rnd() * 190)}" r="${f(0.5 + rnd() * 0.6)}" fill="#FFF4DD" opacity="${f(0.2 + rnd() * 0.5)}"/>`;
  const tl = lots.indexOf(top), ta = ang(top.w), tr = 10.8 + top.day * 1.45;
  const tip = pr(Math.cos(ta) * tr, tall(top.v) + 1.9, Math.sin(ta) * tr);
  const stat = (y, label, value, note = '') => `<text x="46" y="${y}" font-size="16" fill="#9C9A95">${label}</text><text x="46" y="${y + 27}" font-size="25" font-weight="600" fill="#F3F1EC">${value}<tspan font-size="16" font-weight="400" fill="#9C9A95" dx="7">${note}</tspan></text>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 880 540" role="img" aria-label="Contribution city: ${nf(total)} contributions in the last year, one building per day" font-family="'Segoe UI',Inter,-apple-system,'Helvetica Neue',Arial,sans-serif">
<style>.u{animation:u .9s cubic-bezier(.2,.9,.3,1.15) both}@keyframes u{from{transform:scaleY(0)}}.k{animation:k 7s infinite}@keyframes k{0%,60%,100%{opacity:1}70%,85%{opacity:.25}}.b{animation:b 5s infinite}@keyframes b{50%{opacity:.35}}@media(prefers-reduced-motion:reduce){.u,.k,.b{animation:none}}</style>
<defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#0B0C0E"/><stop offset="1" stop-color="#181B24"/></linearGradient><linearGradient id="e" x2="1" y2="1"><stop stop-color="#D9BE8C" stop-opacity=".7"/><stop offset=".35" stop-color="#2C2D31"/><stop offset="1" stop-color="#D9BE8C" stop-opacity=".3"/></linearGradient><linearGradient id="m" x2="1" y2="1"><stop stop-color="#F6E7C6"/><stop offset="1" stop-color="#B08F58"/></linearGradient><radialGradient id="g"><stop stop-color="#FFC77A" stop-opacity=".3"/><stop offset="1" stop-color="#FFC77A" stop-opacity="0"/></radialGradient><linearGradient id="l" x2="0" y2="1"><stop stop-color="#FFE3A8" stop-opacity="0"/><stop offset="1" stop-color="#FFE3A8" stop-opacity=".75"/></linearGradient><clipPath id="c"><rect width="880" height="540" rx="18"/></clipPath></defs>
<g clip-path="url(#c)"><rect width="880" height="540" fill="url(#s)"/>${stars}
${ell(27, 'url(#g)', 'opacity=".5"')}${ell(24.2, '#0D0E12', '', -1.6)}${ell(24.2, '#262931', 'stroke="#D9BE8C" stroke-opacity=".7"')}${ell(21.8, '#131419')}${ell(20.4, '#1E2027')}${ell(10, '#131419')}${ell(8.6, '#2B2D35')}${ell(8.6, 'url(#g)')}${ell(3.2, '#1D1F26')}${ell(3.2, '#41434D', '', 0.5)}
<path d="${plates.filter(p => !p[0]).map(p => p[1]).join('')}" fill="#292C35"/><path d="${plates.filter(p => p[0]).map(p => p[1]).join('')}" fill="#1D3A2F"/>
${months}${cars}
${items.map(i => i[1]).join('\n')}
<rect class="b" x="${f(tip[0] - 1.5)}" y="0" width="3" height="${f(tip[1])}" fill="url(#l)"/>
<text x="${f(tip[0] + (tip[0] > 520 ? -28 : 28))}" y="${f(tip[1] - 14)}" font-size="17" font-weight="600" text-anchor="${tip[0] > 520 ? 'end' : 'start'}" fill="#F0D9A8">${top.v} on ${say(top.date, { day: 'numeric', month: 'short' })}</text>
<text x="44" y="76" font-size="38" font-weight="300" fill="#F3F1EC">Contribution <tspan font-weight="700">city</tspan></text><text x="46" y="107" font-size="18" fill="#9C9A95">Every building is a day.</text><text x="46" y="131" font-size="18" fill="#9C9A95">Quiet days are parks.</text>
<text x="46" y="326" font-size="16" fill="#9C9A95">Last year</text><text x="44" y="366" font-size="42" font-weight="700" fill="url(#m)">${nf(total)}</text>${stat(400, 'Longest streak', best, 'days')}${stat(458, 'Active days', active, 'of ' + lots.length)}
</g><rect x="1" y="1" width="878" height="538" rx="17" fill="none" stroke="url(#e)" stroke-width="1.5"/></svg>`;
  const { writeFile } = await import('node:fs/promises');
  await writeFile('assets/city.svg', svg);
  console.log(total, 'contributions,', lots.length, 'days,', svg.length, 'bytes');
}
main();
