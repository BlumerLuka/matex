// Profile: the one place for chess.com username, goal, picture, board look, settings and account.
import { $, $$, esc, html, icon, toast, seg, bindSegs, sw, tip } from '../ui.js';
import { profile, saveProfile, BOARDS, boardImage } from '../lib/profile.js';
import { player, playerStats } from '../lib/chesscom.js';
import { store } from '../lib/store.js';
import { syncEnabled, currentUser, onAuth, signIn, signUp, signOut, resetPassword, inRecovery, updatePassword } from '../lib/sync.js';

export default function profilePage(app) {
  let p = profile();
  html(app, `<div class="ph"><div><h1>Profile</h1><p class="sub">Your chess.com account, your goal and how Matex looks. Everything here is used across the whole site.</p></div></div>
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
          <div class="card-h" style="margin:0"><h3>Your goal</h3>${tip('Used on the Stats page and the training plan to show how far you are.')}</div>
          <div class="grid g2"><div class="field"><label for="grating">Target rating</label><input class="input" id="grating" type="number" min="400" max="3000" step="50" value="${p.goalRating}"/></div>
            <div class="field"><label for="gdate">Target date</label><input class="input" id="gdate" type="date" value="${esc(p.goalDate)}"/></div></div>
          <div class="field"><label>Time control</label>${seg('gtc', [{ value: 'rapid', label: 'Rapid', icon: 'rapid' }, { value: 'blitz', label: 'Blitz', icon: 'blitz' }, { value: 'rapid+blitz', label: 'Rapid and blitz' }, { value: 'bullet', label: 'Bullet', icon: 'bullet' }], p.goalTc, 'wide')}</div>
          <div id="goalnow" class="small muted"></div>
        </div>
        <div class="card pad-lg stack" id="acct"></div>
      </div>
      <div class="stack lg">
        <div class="card pad-lg stack lg">
          <div class="card-h" style="margin:0"><h3>Board</h3><span class="xs muted">Applies to every board</span></div>
          <div class="row nw" style="gap:var(--s4);align-items:flex-start"><div id="bprev" style="width:132px;flex-shrink:0"></div>
            <div class="board-pick grow" id="bpick">${BOARDS.map((b, i) => `<button data-b="${i}" title="${esc(b[0])}"><span class="sw" style="background:${boardImage(b[1], b[2])} center/cover"></span>${esc(b[0])}</button>`).join('')}
              <button data-b="-1" title="Your own colours"><span class="sw" id="cusw" style="display:grid;place-items:center;background:var(--surf2)">${icon('plus', 'sm')}</span>Custom</button></div></div>
          <div class="row ${p.board === -1 ? '' : 'hidden'}" id="custom"><label class="row small muted">Light <input type="color" id="cl" value="${p.customLight || '#e8e8e8'}"/></label><label class="row small muted">Dark <input type="color" id="cd" value="${p.customDark || '#6a6a6a'}"/></label></div>
          <div class="stack">${sw('coords', 'Show coordinates (a-h, 1-8)', p.coords)}${sw('anim', 'Animate piece moves', p.animation)}</div>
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
    </div>`);

  // header
  function head() {
    p = profile();
    const pic = p.avatar || p.chessAvatar;
    $('#av', app).innerHTML = pic ? `<img src="${esc(pic)}" alt=""/>` : icon('profile');
    $('#pname', app).textContent = p.displayName || p.username || 'Your profile';
    $('#psub', app).innerHTML = p.username ? `chess.com/${esc(p.username)}` : 'Connect your chess.com account below';
    $('#rmpic', app).classList.toggle('hidden', !p.avatar);
  }
  head(); goalNow(); boardPrev(); account();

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
  $('#grating', app).onchange = e => { saveProfile({ goalRating: +e.target.value || 2000 }); goalNow(); };
  $('#gdate', app).onchange = e => saveProfile({ goalDate: e.target.value });
  bindSegs(app, (k, v) => { if (k === 'gtc') { saveProfile({ goalTc: v }); goalNow(); } });
  async function goalNow() {
    const el = $('#goalnow', app); p = profile();
    if (!p.username) { el.textContent = ''; return; }
    try {
      const st = await playerStats(p.username);
      const tcs = p.goalTc.split('+');
      el.innerHTML = tcs.map(t => { const r = st['chess_' + t]?.last?.rating; return r ? `${t[0].toUpperCase() + t.slice(1)} now <b style="color:var(--text)">${r}</b>, ${p.goalRating - r > 0 ? `${p.goalRating - r} to go` : 'goal reached'}` : ''; }).filter(Boolean).join(' · ');
    } catch { el.textContent = ''; }
  }

  // board
  function boardPrev() {
    p = profile();
    $$('#bpick button', app).forEach(b => b.classList.toggle('on', +b.dataset.b === p.board));
    $('#bprev', app).innerHTML = `<div style="aspect-ratio:1;border-radius:6px;background:var(--board-img) center/cover"></div>`;
    $('#custom', app).classList.toggle('hidden', p.board !== -1);
  }
  $$('#bpick button', app).forEach(b => b.addEventListener('click', () => {
    const i = +b.dataset.b;
    if (i === -1) saveProfile({ board: -1, customLight: $('#cl', app).value, customDark: $('#cd', app).value }); else saveProfile({ board: i });
    boardPrev();
  }));
  ['cl', 'cd'].forEach(id => $('#' + id, app).addEventListener('input', () => { saveProfile({ board: -1, customLight: $('#cl', app).value, customDark: $('#cd', app).value }); boardPrev(); }));
  $('#coords', app).onchange = e => saveProfile({ coords: e.target.checked });
  $('#anim', app).onchange = e => saveProfile({ animation: e.target.checked });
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
          else { const d = await signUp(em, pw); if (!d.session) $('#aerr', el).innerHTML = '<span class="good">Almost done: confirm the link we sent to your email, then sign in.</span>'; }
        } catch (err) { $('#aerr', el).innerHTML = `<span class="bad">${esc(err.message)}</span>`; }
      };
    };
    draw();
  }
  const off = onAuth(() => account());
  return off;
}
