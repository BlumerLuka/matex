// Profile: the one place for chess.com username, goal, picture, board look, settings and account.
import { $, $$, esc, html, icon, toast, seg, bindSegs, sw, tip } from '../ui.js';
import { profile, saveProfile, TCS, goalFor } from '../lib/profile.js';
import { lookPicker, PIECE_CREDITS } from '../lib/lookpicker.js';
import { SOUND_SETS, play } from '../lib/sound.js';
import { player, playerStats } from '../lib/chesscom.js';
import { store } from '../lib/store.js';
import { badgeGrid, checkBadges } from '../lib/badges.js';
import './insights.css';
import { syncEnabled, currentUser, onAuth, signIn, signUp, signOut, resetPassword, inRecovery, updatePassword } from '../lib/sync.js';

export default function profilePage(app) {
  let p = profile();
  html(app, `<div class="ph"><div><h1>Profile</h1><p class="sub">Your chess.com account, your goal and how Matex looks. Everything here is used across the whole site.</p></div></div>
    <div class="card pf-better"><div class="grow"><h3>How to get better</h3><p class="small muted">Your rating goes up when you train the right things in the right order. Start here.</p></div>
      <div class="pf-links"><a class="pf-link" href="#/improve"><span class="ic">${icon('target')}</span><span class="grow"><b>Road to 2000: the step by step plan</b><span class="xs muted">What to train for tactics, openings, middlegame, endgame and the clock</span></span>${icon('chevRight', 'sm')}</a>
      <a class="pf-link" href="#/plan"><span class="ic">${icon('lessons')}</span><span class="grow"><b>Your training plan</b><span class="xs muted">What to do after each game, every day and every month</span></span>${icon('chevRight', 'sm')}</a></div></div>
    <div class="grid g2" style="align-items:start">
      <div class="stack lg">
        <div class="card pad-lg stack lg">
          <div class="row nw" style="gap:var(--s5)">
            <div class="avatar" id="av"></div>
            <div class="stack sm grow"><h2 id="pname"></h2><span class="small muted" id="psub"></span>
              <div class="row"><label class="btn sm">${icon('upload', 'sm')}Upload picture<input type="file" accept="image/*" id="file" hidden/></label><button class="btn sm ghost" id="rmpic">Remove</button></div></div>
          </div>
          <div class="divider" style="margin:0"></div>
          <form class="field" id="uform"><label for="uname">chess.com username</label>
            <div class="row nw"><input class="input" id="uname" value="${esc(p.username)}" placeholder="e.g. Lpjano" autocomplete="off" spellcheck="false"/><button class="btn pri" type="submit" id="usave">Connect</button></div>
            <span class="hint" id="umsg">Your public games and ratings are read from chess.com. Nothing is posted there.</span></form>
          <div class="field"><label for="dname">Display name</label><input class="input" id="dname" value="${esc(p.displayName)}" placeholder="Optional"/></div>
        </div>
        <div class="card pad-lg stack lg">
          <div class="card-h" style="margin:0"><h3>Your target ratings</h3></div>
          <div class="grid g3">${TCS.map(t => `<div class="field"><label for="g-${t}" class="row nw" style="gap:6px">${icon(t, 'sm')}${t[0].toUpperCase() + t.slice(1)}</label><input class="input" id="g-${t}" data-tc="${t}" type="number" min="400" max="3200" step="50" value="${p.goals ? (p.goals[t] || '') : goalFor(p, t)}"/><span class="hint" id="now-${t}"></span></div>`).join('')}</div>
          <div class="field"><label for="gdate">Target date</label><input class="input" id="gdate" type="date" value="${esc(p.goalDate)}"/></div>
        </div>
        <div class="card pad-lg stack" id="acct"></div>
      </div>
      <div class="stack lg">
        <div class="card pad-lg stack lg">
          <div class="card-h" style="margin:0"><h3>Board look</h3><span class="xs muted">Applies to every board</span></div>
          <div id="look" class="look-host"></div>
          <div class="stack">${sw('coords', 'Show coordinates (a-h, 1-8)', p.coords)}${sw('anim', 'Animate piece moves', p.animation)}</div>
          <p class="xs faint">Piece designs from the lichess collection. ${esc(PIECE_CREDITS)}</p>
        </div>
        <div class="card pad-lg stack lg">
          <div class="card-h" style="margin:0"><h3>Sounds</h3><span class="xs muted">Click one to hear it</span></div>
          <div class="sound-pick" id="spick">${SOUND_SETS.map(([id, n]) => `<button data-s="${id}" class="${((p.sound || 'standard') === 'off' ? 'off' : 'standard') === id ? 'on' : ''}">${icon(id === 'off' ? 'x' : 'play', 'sm')}${esc(n)}</button>`).join('')}</div>
          <div class="field"><label for="vol">Volume</label><input type="range" id="vol" min="0" max="1" step="0.05" value="${p.volume ?? 0.7}"/></div>
          <p class="xs faint">Sounds from lichess (standard set, AGPLv3+).</p>
        </div>
        <div class="card pad-lg stack">
          <div class="card-h" style="margin:0"><h3>Training settings</h3></div>
          ${sw('guess', 'Start every game review with Find the turning point', store.get('guessFirst', false))}
          ${sw('auto', 'Go to the next puzzle automatically after a solve', store.get('pzAuto', true))}
        </div>
        <div class="card pad-lg stack">
          <div class="card-h" style="margin:0"><h3>Your data</h3></div>
          <p class="small muted">Progress (lessons, puzzles, openings, analysed games) is saved in this browser${syncEnabled() ? ', and in your account when you are signed in' : ''}. Make a backup file to move it to another browser.</p>
          <div class="row"><button class="btn sm" id="exp">${icon('arrowDown', 'sm')}Download backup</button><label class="btn sm">${icon('upload', 'sm')}Restore backup<input type="file" accept="application/json" id="imp" hidden/></label></div>
        </div>
      </div>
    </div>
    <div class="card pad-lg" id="badges" style="margin-top:var(--s3)"></div>`);

  // header
  function head() {
    p = profile();
    const pic = p.avatar || p.chessAvatar;
    $('#av', app).innerHTML = pic ? `<img src="${esc(pic)}" alt=""/>` : icon('profile');
    $('#pname', app).textContent = p.displayName || p.username || 'Your profile';
    $('#psub', app).innerHTML = p.username ? `chess.com/${esc(p.username)}` : 'Connect your chess.com account below';
    $('#rmpic', app).classList.toggle('hidden', !p.avatar);
  }
  head(); goalNow(); lookPicker($('#look', app)); account(); badges();
  function badges() {
    checkBadges();
    const b = badgeGrid();
    $('#badges', app).innerHTML = `<div class="card-h"><h3>Badges</h3><span class="tag ${b.n ? 'acc' : ''}">${b.n} of ${b.total}</span></div><p class="small muted" style="margin-bottom:var(--s3)">Earned by training on Matex and playing on chess.com. Locked ones show how to get them.</p>${b.html}`;
  }

  $('#uform', app).onsubmit = async e => {
    e.preventDefault();
    const u = $('#uname', app).value.trim(); const msg = $('#umsg', app);
    if (!u) { saveProfile({ username: '', chessAvatar: '' }); head(); msg.textContent = 'Disconnected.'; return; }
    $('#usave', app).innerHTML = '<div class="spinner"></div>'; msg.className = 'hint';
    try {
      const pl = await player(u);
      saveProfile({ username: pl.username || u, chessAvatar: pl.avatar || '' });
      msg.innerHTML = `<span class="good">Connected to ${esc(pl.username || u)}.</span> Your games are on the Games page.`;
      head(); goalNow();
    } catch (err) { msg.innerHTML = `<span class="bad">${esc(err.message)}</span>`; }
    $('#usave', app).textContent = 'Connect';
  };
  $('#dname', app).onchange = e => { saveProfile({ displayName: e.target.value.trim() }); head(); };
  $('#file', app).onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    const img = new Image(); img.src = URL.createObjectURL(f); await img.decode();
    const c = document.createElement('canvas'); c.width = c.height = 160;
    const s = Math.min(img.width, img.height);
    c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 160, 160);
    saveProfile({ avatar: c.toDataURL('image/jpeg', 0.85) }); head();
  };
  $('#rmpic', app).onclick = () => { saveProfile({ avatar: '' }); head(); };
  $$('[data-tc]', app).forEach(inp => inp.onchange = () => { const goals = {}; $$('[data-tc]', app).forEach(x => { if (+x.value) goals[x.dataset.tc] = +x.value; }); saveProfile({ goals, goalRating: goals.rapid || goals.blitz || goals.bullet || 2000 }); goalNow(); });
  $('#gdate', app).onchange = e => saveProfile({ goalDate: e.target.value });
  async function goalNow() {
    p = profile(); if (!p.username) return;
    try {
      const st = await playerStats(p.username); const seen = {};
      TCS.forEach(t => { const r = st['chess_' + t]?.last?.rating; if (r) seen[t] = r; const el = $('#now-' + t, app); if (el) el.innerHTML = r ? `Now ${r}` : 'No games yet'; });
      store.set('ratingsSeen', { ...store.get('ratingsSeen', {}), ...seen }); badges();
    } catch {}
  }

  $('#coords', app).onchange = e => saveProfile({ coords: e.target.checked });
  $('#anim', app).onchange = e => saveProfile({ animation: e.target.checked });
  $$('#spick button', app).forEach(b => b.onclick = () => {
    saveProfile({ sound: b.dataset.s }); $$('#spick button', app).forEach(x => x.classList.toggle('on', x === b));
    if (b.dataset.s !== 'off') { play('move'); setTimeout(() => play('capture'), 350); setTimeout(() => play('error'), 800); }
  });
  $('#vol', app).onchange = e => { saveProfile({ volume: +e.target.value }); play('move'); };
  $('#guess', app).onchange = e => store.set('guessFirst', e.target.checked);
  $('#auto', app).onchange = e => store.set('pzAuto', e.target.checked);

  // backup
  $('#exp', app).onclick = () => {
    const data = {}; for (const k of store.keys()) data[k] = store.get(k);
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ matex: 1, at: new Date().toISOString(), data })], { type: 'application/json' }));
    a.download = `matex-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click();
  };
  $('#imp', app).onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try { const j = JSON.parse(await f.text()); if (!j.data) throw new Error(); for (const [k, v] of Object.entries(j.data)) store.set(k, v); toast('Backup restored.'); setTimeout(() => location.reload(), 600); }
    catch { toast('That file is not a Matex backup.'); }
  };

  // account
  function account() {
    const el = $('#acct', app);
    if (!syncEnabled()) {
      el.innerHTML = `<div class="card-h" style="margin:0"><h3>Account</h3><span class="tag">Coming soon</span></div><p class="small muted">Accounts with email and password are being set up. Then your progress follows you to every device. Until then, use the backup file.</p>`;
      return;
    }
    const u = currentUser();
    if (u && inRecovery()) {
      el.innerHTML = `<div class="card-h" style="margin:0"><h3>Set a new password</h3>${icon('lock', 'sm')}</div>
        <form class="stack" id="npf"><div class="field"><label for="np">New password</label><input class="input" id="np" type="password" autocomplete="new-password" minlength="8" required/><span class="hint">At least 8 characters.</span></div>
          <div id="nperr" class="small"></div><div class="row"><button class="btn pri" type="submit">Save password</button></div></form>`;
      $('#npf', el).onsubmit = async e => { e.preventDefault(); try { await updatePassword($('#np', el).value); toast('Password changed. You are signed in.'); } catch (err) { $('#nperr', el).innerHTML = `<span class="bad">${esc(err.message)}</span>`; } };
      return;
    }
    if (u) {
      el.innerHTML = `<div class="card-h" style="margin:0"><h3>Account</h3><span class="tag good">${icon('cloud', 'sm')}Synced</span></div>
        <div class="kv"><span>Signed in as</span><b>${esc(u.email)}</b></div><div class="kv"><span>Last sync</span><span>${store.get('_lastSync') ? new Date(store.get('_lastSync')).toLocaleString('en-GB') : 'just now'}</span></div>
        <div class="row"><button class="btn sm" id="so">${icon('logout', 'sm')}Sign out</button></div>`;
      $('#so', el).onclick = async () => { await signOut(); toast('Signed out. Your progress stays in this browser too.'); };
      return;
    }
    let modeIn = true;
    const draw = () => {
      el.innerHTML = `<div class="card-h" style="margin:0"><h3>${modeIn ? 'Sign in' : 'Create an account'}</h3>${icon('lock', 'sm')}</div>
        <p class="small muted">Save your progress to an account so it works on every device.</p>
        <form class="stack" id="af"><div class="field"><label for="em">Email</label><input class="input" id="em" type="email" autocomplete="email" required/></div>
          <div class="field"><label for="pw">Password</label><input class="input" id="pw" type="password" autocomplete="${modeIn ? 'current-password' : 'new-password'}" minlength="8" required/>${modeIn ? '' : '<span class="hint">At least 8 characters.</span>'}</div>
          <div id="aerr" class="small"></div>
          <div class="row between"><button class="btn pri" type="submit">${modeIn ? 'Sign in' : 'Create account'}</button>${modeIn ? '<button type="button" class="btn ghost sm" id="forgot">Forgot password</button>' : ''}</div></form>
        <p class="small muted">${modeIn ? 'New here?' : 'Already have an account?'} <a href="#" id="swap">${modeIn ? 'Create an account' : 'Sign in'}</a></p>`;
      $('#swap', el).onclick = e => { e.preventDefault(); modeIn = !modeIn; draw(); };
      $('#forgot', el)?.addEventListener('click', async () => { const em = $('#em', el).value.trim(); if (!em) return ($('#aerr', el).innerHTML = '<span class="bad">Enter your email first.</span>'); try { await resetPassword(em); $('#aerr', el).innerHTML = '<span class="good">Check your inbox for a reset link.</span>'; } catch (err) { $('#aerr', el).innerHTML = `<span class="bad">${esc(err.message)}</span>`; } });
      $('#af', el).onsubmit = async e => {
        e.preventDefault(); const em = $('#em', el).value.trim(), pw = $('#pw', el).value;
        try {
          if (modeIn) await signIn(em, pw);
          else { const d = await signUp(em, pw); if (!d.session) $('#aerr', el).innerHTML = d.user && !(d.user.identities || []).length ? '<span class="bad">This email already has an account. Sign in instead, or use Forgot password.</span>' : '<span class="good">Almost done: confirm the link we sent to your email, then sign in.</span>'; }
        } catch (err) { $('#aerr', el).innerHTML = `<span class="bad">${esc(err.message)}</span>`; }
      };
    };
    draw();
  }
  const off = onAuth(() => account());
  return off;
}
