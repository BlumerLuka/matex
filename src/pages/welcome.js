// Onboarding: five steps everyone goes through once. Account, chess.com, board look, target ratings, tour.
// Every other page is locked until this is done (see the guard in main.js).
import { $, $$, esc, html, icon, toast, logo } from '../ui.js';
import { profile, saveProfile, TCS } from '../lib/profile.js';
import { player, playerStats } from '../lib/chesscom.js';
import { store } from '../lib/store.js';
import { syncEnabled, currentUser, signIn, signUp, resetPassword, inRecovery, updatePassword, whenPulled, onAuth } from '../lib/sync.js';
import { lookPicker } from '../lib/lookpicker.js';
import { SITE_NAME } from '../config.js';

export const isOnboarded = () => (!syncEnabled() || !!currentUser()) && !!profile().username && !!store.get('onboarded');

const STEPS = [
  { id: 'account', label: 'Account' },
  { id: 'chess', label: 'chess.com' },
  { id: 'look', label: 'Your board' },
  { id: 'goals', label: 'Goals' },
  { id: 'tour', label: 'Get started' },
];
const cap = s => s[0].toUpperCase() + s.slice(1);

export default function welcome(app) {
  if (isOnboarded()) { location.hash = '#/'; return; }
  document.body.classList.add('onb');
  let alive = true, signupSent = '';
  // flow: null = choose sign in or create account; 'in' = sign in only (no steps); 'up' = the five steps in order.
  // Session lost on a device that finished onboarding before: straight to sign in.
  let flow = syncEnabled() && !currentUser() ? (store.get('onboarded') ? 'in' : null) : 'up';
  const done = i => [() => !syncEnabled() || !!currentUser(), () => !!profile().username, () => (store.get('onbStep', 0) > 2), () => !!profile().goals, () => !!store.get('onboarded')][i]();
  const firstOpen = () => { for (let i = 0; i < STEPS.length; i++) if (!done(i)) return i; return STEPS.length - 1; };
  let step = firstOpen();

  html(app, `<div class="onb-wrap">
    <div class="onb-top"><span class="brand-lg">${logo(32)}<b>${esc(SITE_NAME)}</b></span></div>
    <ol class="stepper" id="stepper"></ol>
    <div class="card onb-card" id="body"></div>
  </div>`);

  // The stepper only shows progress: steps cannot be clicked, so nothing can be skipped.
  function stepper() {
    const el = $('#stepper', app);
    el.classList.toggle('hidden', flow !== 'up');
    el.innerHTML = STEPS.map((s, i) => {
      const ok = i < step;
      return `<li class="${i === step ? 'cur' : ''} ${ok ? 'ok' : ''} ${i > 0 && i <= step ? 'line' : ''}"><span class="dot">${ok ? icon('check', 'sm') : i + 1}</span><span class="lbl">${s.label}</span></li>`;
    }).join('');
  }
  function go(i) { step = i; if (i > 2 && store.get('onbStep', 0) < i) store.set('onbStep', i); render(); window.scrollTo(0, 0); }
  const next = () => go(Math.min(STEPS.length - 1, step + 1));
  const nav = (canNext = true, label = 'Continue') => `<div class="onb-nav">${step > 0 ? `<button class="btn ghost" id="back">${icon('chevLeft', 'sm')}Back</button>` : '<span></span>'}<button class="btn pri" id="next" ${canNext ? '' : 'disabled'}>${label}${icon('chevRight', 'sm')}</button></div>`;
  const bindNav = (onNext = next) => { $('#back', app)?.addEventListener('click', () => go(step - 1)); $('#next', app)?.addEventListener('click', onNext); };

  function render() {
    stepper();
    const b = $('#body', app); b.className = 'card onb-card' + (STEPS[step].id === 'look' || STEPS[step].id === 'tour' ? ' wide' : '');
    ({ account, chess, look, goals, tour })[STEPS[step].id](b);
  }

  // 1. Account
  function account(b) {
    const u = currentUser();
    if (u && inRecovery()) {
      b.innerHTML = `<h2>Set a new password</h2><p class="muted">You opened a password reset link. Choose a new password.</p>
        <form class="stack" id="npf"><div class="field"><label for="np">New password</label><input class="input" id="np" type="password" autocomplete="new-password" minlength="8" required/></div><div id="err" class="small"></div><button class="btn pri" type="submit">Save password</button></form>`;
      $('#npf', b).onsubmit = async e => { e.preventDefault(); try { await updatePassword($('#np', b).value); toast('Password changed.'); render(); } catch (err) { $('#err', b).innerHTML = `<span class="bad">${esc(err.message)}</span>`; } };
      return;
    }
    if (!u && !flow) {
      b.innerHTML = `<h2>Welcome to ${esc(SITE_NAME)}</h2><p class="muted">Free chess training built on your own chess.com games.</p>
        <div class="choice"><button class="choice-b" data-f="up">${icon('plus')}<b>Create an account</b><span class="small muted">New here. Takes about two minutes.</span></button>
          <button class="choice-b" data-f="in">${icon('lock')}<b>Sign in</b><span class="small muted">You already have a ${esc(SITE_NAME)} account.</span></button></div>`;
      $$('[data-f]', b).forEach(x => x.onclick = () => { flow = x.dataset.f; render(); });
      return;
    }
    if (u) {
      b.innerHTML = `<h2>You are signed in</h2><p class="muted">Signed in as <b style="color:var(--text)">${esc(u.email)}</b>. Your progress is saved to this account.</p>${nav()}`;
      bindNav(); return;
    }
    let mode = flow, prefill = '', notice = '';
    const draw = () => {
      b.innerHTML = `<h2>${mode === 'up' ? `Create your ${esc(SITE_NAME)} account` : 'Welcome back'}</h2>
        <p class="muted">${mode === 'up' ? 'Free, and your progress follows you to every device.' : 'Sign in to continue where you left off.'}</p>
        <div style="height:var(--s4)"></div>
        ${signupSent && mode === 'up' ? `<div class="fb ok">${icon('check', 'sm')}<span>We sent a confirmation link to <b>${esc(signupSent)}</b>. Click it and you come straight back here, signed in. No email? Check your spam folder.</span></div>` : `
        <form class="stack" id="af"><div class="field"><label for="em">Email</label><input class="input" id="em" type="email" autocomplete="email" value="${esc(prefill)}" required/></div>
          <div class="field"><label for="pw">Password</label><input class="input" id="pw" type="password" autocomplete="${mode === 'in' ? 'current-password' : 'new-password'}" minlength="8" required/>${mode === 'up' ? '<span class="hint">At least 8 characters.</span>' : ''}</div>
          <div id="err" class="small">${notice}</div>
          <div class="row between"><button class="btn pri" type="submit" id="go">${mode === 'up' ? 'Create account' : 'Sign in'}${icon('chevRight', 'sm')}</button>${mode === 'in' ? '<button type="button" class="btn ghost sm" id="forgot">Forgot password</button>' : ''}</div></form>`}`;
      b.insertAdjacentHTML('beforeend', `<div class="onb-nav"><button class="btn ghost" data-m="">${icon('chevLeft', 'sm')}Back</button><span class="small muted">${mode === 'up' ? 'Already have an account?' : 'New here?'} <button class="linkbtn" data-m="${mode === 'up' ? 'in' : 'up'}">${mode === 'up' ? 'Sign in' : 'Create an account'}</button></span></div>`);
      $$('[data-m]', b).forEach(x => x.onclick = () => { mode = x.dataset.m || null; flow = mode; signupSent = ''; notice = ''; prefill = $('#em', b)?.value.trim() || prefill; if (!flow) return render(); stepper(); draw(); });
      $('#forgot', b)?.addEventListener('click', async () => { const em = $('#em', b).value.trim(); if (!em) return ($('#err', b).innerHTML = '<span class="bad">Enter your email first.</span>'); try { await resetPassword(em); $('#err', b).innerHTML = '<span class="good">Check your inbox for a reset link.</span>'; } catch (err) { $('#err', b).innerHTML = `<span class="bad">${esc(err.message)}</span>`; } });
      const f = $('#af', b);
      if (f) f.onsubmit = async e => {
        e.preventDefault(); const em = $('#em', b).value.trim(), pw = $('#pw', b).value;
        $('#go', b).disabled = true; $('#go', b).innerHTML = '<div class="spinner"></div>';
        try {
          if (mode === 'in') { await signIn(em, pw); await afterSignIn(); }
          else {
            const d = await signUp(em, pw);
            if (d.session) await afterSignIn();
            // Supabase answers a sign-up for an existing email without an error and without sending mail: switch to sign in.
            else if (d.user && !(d.user.identities || []).length) { mode = 'in'; flow = 'in'; stepper(); prefill = em; notice = `<span class="bad">This email already has a ${esc(SITE_NAME)} account. Sign in with your password, or use Forgot password.</span>`; draw(); $('#pw', b)?.focus(); }
            else { signupSent = em; draw(); }
          }
        } catch (err) { $('#err', b).innerHTML = `<span class="bad">${esc(friendly(err))}</span>`; $('#go', b).disabled = false; $('#go', b).innerHTML = `${mode === 'up' ? 'Create account' : 'Sign in'}`; }
      };
    };
    draw();
  }
  const friendly = err => /invalid login credentials/i.test(err.message) ? 'Wrong email or password. Forgot it? Use Forgot password below.' : /email not confirmed/i.test(err.message) ? 'Confirm the link in your email first, then sign in.' : err.message;
  async function afterSignIn() {
    await whenPulled();
    if (!alive) return;
    if (isOnboarded()) { location.hash = '#/'; return; }
    flow = 'up'; go(firstOpen());
  }

  // 2. chess.com
  function chess(b) {
    const p = profile();
    b.innerHTML = `<h2>Connect your chess.com account</h2>
      <p class="muted">${esc(SITE_NAME)} reads your public games and ratings from chess.com to analyse them and find what costs you points. Nothing is ever posted there.</p>
      <form class="field" id="cf" style="margin-top:var(--s4)"><label for="cu">chess.com username</label>
        <div class="row nw"><div class="input-wrap grow">${icon('profile', 'sm')}<input class="input" id="cu" value="${esc(p.username)}" placeholder="Your chess.com username" autocomplete="off" spellcheck="false"/></div><button class="btn" type="submit" id="chk">Check</button></div></form>
      <div id="who" style="margin-top:var(--s3)"></div>${nav(!!p.username)}`;
    bindNav();
    const show = async u => {
      const who = $('#who', b);
      who.innerHTML = '<div class="loading"><div class="spinner"></div>Looking you up on chess.com</div>';
      try {
        const pl = await player(u); const st = await playerStats(pl.username || u).catch(() => ({}));
        saveProfile({ username: pl.username || u, chessAvatar: pl.avatar || '' });
        who.innerHTML = `<div class="who-card">${pl.avatar ? `<img src="${esc(pl.avatar)}" alt=""/>` : `<span class="av">${icon('profile')}</span>`}<div class="grow"><b>${esc(pl.username || u)}</b><div class="row" style="gap:var(--s4);margin-top:4px">${TCS.map(t => st['chess_' + t] ? `<span class="small muted row nw" style="gap:4px">${icon(t, 'sm')}${cap(t)} <b style="color:var(--text)">${st['chess_' + t].last.rating}</b></span>` : '').join('')}</div></div><span class="tag good">${icon('check', 'sm')}Connected</span></div>`;
        $('#next', b).disabled = false; stepper();
      } catch (err) { who.innerHTML = `<div class="fb bad">${icon('x', 'sm')}<span>${esc(err.message)}. Check the spelling: it is the name on your chess.com profile.</span></div>`; $('#next', b).disabled = !profile().username; }
    };
    $('#cf', b).onsubmit = e => { e.preventDefault(); const u = $('#cu', b).value.trim(); if (u) show(u); };
    if (p.username) show(p.username);
  }

  // 3. Board look
  function look(b) {
    b.innerHTML = `<h2>Make the board yours</h2><p class="muted">Pick the board colours, the pieces and the highlight colour. You can change this any time in your profile.</p>
      <div id="lp" class="look-host" style="margin-top:var(--s4)"></div>${nav()}`;
    lookPicker($('#lp', b));
    bindNav(() => { store.set('onbStep', Math.max(3, store.get('onbStep', 0))); next(); });
  }

  // 4. Target ratings
  function goals(b) {
    const p = profile();
    b.innerHTML = `<h2>What are you aiming for?</h2><p class="muted">Set a target rating for each time control you play. Home and Stats then show how far you are. Leave one empty if you do not play it.</p>
      <div class="goal-grid" id="gg">${TCS.map(t => `<div class="goal-card"><div class="row nw" style="gap:8px">${icon(t)}<b>${cap(t)}</b></div><div class="xs muted" id="now-${t}">&nbsp;</div><input class="input" type="number" min="400" max="3200" step="50" data-tc="${t}" value="${p.goals?.[t] || ''}" placeholder="Target"/><div class="row" style="gap:6px" id="sug-${t}"></div></div>`).join('')}</div>
      <div id="gerr" class="small" style="margin-top:var(--s2)"></div>${nav()}`;
    playerStats(p.username).then(st => {
      if (!alive) return;
      TCS.forEach(t => {
        const r = st['chess_' + t]?.last?.rating; const inp = $(`[data-tc="${t}"]`, b);
        $('#now-' + t, b).textContent = r ? `Now ${r}` : 'No games yet';
        if (r) {
          const sug = [100, 200, 400].map(d => Math.ceil((r + d) / 50) * 50);
          $('#sug-' + t, b).innerHTML = sug.map(v => `<button class="chip sm" data-v="${v}">${v}</button>`).join('');
          $$(`#sug-${t} .chip`, b).forEach(c => c.onclick = () => { inp.value = c.dataset.v; });
          if (!inp.value && !p.goals) inp.value = sug[1];
        }
      });
    }).catch(() => {});
    bindNav(() => {
      const g = {}; $$('[data-tc]', b).forEach(x => { if (+x.value) g[x.dataset.tc] = +x.value; });
      if (!Object.keys(g).length) { $('#gerr', b).innerHTML = '<span class="bad">Set at least one target rating.</span>'; return; }
      saveProfile({ goals: g, goalRating: g.rapid || g.blitz || g.bullet });
      next();
    });
  }

  // 5. Tour
  function tour(b) {
    const F = [
      ['analyse', 'Game analysis', 'Every chess.com game, checked by Stockfish. Plain explanations of your mistakes, and you can try your own moves on the board.', '#/games'],
      ['puzzles', 'Puzzles', 'Rated puzzles, Puzzle Rush, and a review of the positions you got wrong in your own games.', '#/puzzles'],
      ['openings', 'Openings', '30 openings with every move explained. Learn the lines, then drill them until they are automatic.', '#/openings'],
      ['lessons', 'Lessons', '64 short lessons on tactics, strategy, endgames and how to think, each ending with practice.', '#/learn'],
      ['stats', 'Statistics', 'Your ratings over time, your strength by game phase, and what keeps costing you games.', '#/stats'],
    ];
    b.innerHTML = `<h2>You are all set</h2><p class="muted">Here is what you can do. Home shows a short plan for each day, about 30 minutes.</p>
      <div class="tour-grid">${F.map(([ic, t, d]) => `<div class="tour-card"><span class="ti">${icon(ic)}</span><b>${t}</b><p class="small muted">${d}</p></div>`).join('')}</div>
      ${nav(true, 'Start training')}`;
    bindNav(() => { store.set('onboarded', Date.now()); document.body.classList.remove('onb'); location.hash = '#/'; });
  }

  render();
  const off = onAuth(() => { if (alive && STEPS[step].id === 'account') render(); });
  return () => { alive = false; off(); document.body.classList.remove('onb'); };
}
