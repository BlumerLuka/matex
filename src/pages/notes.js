// Notes: anyone with a Matex account can suggest an improvement. The owner sees every note and can
// approve some with the update password; a GitHub Action then makes the change and publishes it.
import { $, $$, esc, html, icon, fmtDate, toast } from '../ui.js';
import { client, currentUser, onAuth } from '../lib/sync.js';
import { profile } from '../lib/profile.js';

const STATUS = {
  new: ['Waiting', ''], approved: ['Queued for update', 'warn'], working: ['Being built', 'warn'],
  done: ['Live', 'good'], rejected: ['Not doing this', ''], failed: ['Update failed', 'bad'],
};

export async function addNote(body) {
  const c = await client(); if (!c) throw new Error('Sign in to leave a note.');
  if (!currentUser()) { const { data } = await c.auth.getSession(); if (!data.session) throw new Error('Sign in to leave a note.'); }
  const p = profile();
  const { error } = await c.from('notes').insert({ body: body.trim(), author: (p.displayName || p.username || 'Friend').slice(0, 40) });
  if (error) throw error;
}

export default function notes(app) {
  let alive = true, owner = false, ownerExists = true, list = [];
  html(app, `<div class="ph"><div><h1>Ideas for Matex</h1><p class="sub">Something missing, confusing or broken? Leave a note. Luka sees every note and picks which ones get built.</p></div></div>
    <div class="card stack" style="margin-bottom:var(--s4)">
      <textarea id="nbody" rows="3" maxlength="2000" placeholder="For example: I want a timer on the analysis board" style="width:100%;resize:vertical"></textarea>
      <div class="row between"><span class="xs muted">Be specific: what should change, and where.</span><button class="btn pri" id="nsend">${icon('check', 'sm')}Send note</button></div>
    </div>
    <div id="nowner"></div>
    <div class="sec-title"><h2 id="ntitle">Your notes</h2></div>
    <div id="nlist"><div class="loading"><div class="spinner"></div>Loading</div></div>`);

  onAuth(() => { if (alive) load(); });
  $('#nsend', app).onclick = async () => {
    const t = $('#nbody', app).value;
    if (t.trim().length < 3) return toast('Write a little more first.');
    try { await addNote(t); $('#nbody', app).value = ''; toast('Thanks, your note is in.'); load(); } catch (e) { toast(e.message); }
  };

  async function load() {
    const c = await client(); if (!alive) return;
    // Wait for the saved sign-in to be read, so the page does not think you are signed out.
    if (c && !currentUser()) { const { data } = await c.auth.getSession(); if (!alive) return; if (!data.session) { $('#nlist', app).innerHTML = '<p class="small muted">Sign in to leave and see notes.</p>'; return; } }
    if (!c) { $('#nlist', app).innerHTML = '<p class="small muted">Sign in to leave and see notes.</p>'; return; }
    const [o, ex, r] = await Promise.all([c.rpc('matex_is_owner'), c.rpc('matex_owner_exists'), c.from('notes').select('*').order('created_at', { ascending: false }).limit(200)]);
    if (!alive) return;
    owner = o.data === true; ownerExists = ex.data !== false; list = r.data || [];
    $('#ntitle', app).textContent = owner ? 'All notes' : 'Your notes';
    drawOwner();
    if (r.error) { $('#nlist', app).innerHTML = `<p class="small muted">Could not load notes: ${esc(r.error.message)}</p>`; return; }
    drawList();
  }

  function drawOwner() {
    const el = $('#nowner', app);
    if (owner) {
      const open = list.filter(n => ['new', 'failed'].includes(n.status)).length;
      el.innerHTML = `<div class="card row between nw" style="margin-bottom:var(--s4);gap:var(--s3)"><div class="grow"><b>Update Matex from notes</b><div class="small muted">Tick the notes to build, then press Update. You need your update password. The change goes live about 10 to 20 minutes later.</div></div><button class="btn pri" id="napply" ${open ? '' : 'disabled'}>${icon('play', 'sm')}Update</button></div>`;
      $('#napply', el).onclick = apply;
    } else if (!ownerExists) {
      el.innerHTML = `<div class="card stack" style="margin-bottom:var(--s4)"><b>Are you Luka? Set up the update password</b><p class="small muted">The first person to set this becomes the owner who approves notes. Use a password you do not use anywhere else.</p><div class="row"><input type="password" id="npw" placeholder="Update password, 8+ characters" autocomplete="new-password" style="flex:1;min-width:200px"/><button class="btn" id="nclaim">Set password</button></div></div>`;
      $('#nclaim', el).onclick = async () => {
        const c = await client(); const { error } = await c.rpc('matex_claim_owner', { pw: $('#npw', el).value });
        if (error) return toast(error.message);
        toast('You are the owner now.'); load();
      };
    } else el.innerHTML = '';
  }

  function drawList() {
    $('#nlist', app).innerHTML = list.length ? `<div class="stack">${list.map(n => { const [lbl, cls] = STATUS[n.status] || [n.status, ''];
      const pick = owner && ['new', 'failed'].includes(n.status);
      return `<div class="card note-row" data-id="${n.id}"><div class="row nw" style="gap:var(--s3);align-items:flex-start">
        ${pick ? `<input type="checkbox" class="npick" data-id="${n.id}" style="margin-top:4px"/>` : ''}
        <div class="grow"><div class="row between nw"><span class="small"><b>${esc(n.author)}</b> <span class="muted">${fmtDate(n.created_at, { day: 'numeric', month: 'short' })}</span></span><span class="tag ${cls}">${lbl}</span></div>
          <p style="margin:6px 0 0;white-space:pre-wrap">${esc(n.body)}</p>
          ${n.result ? `<p class="xs muted" style="margin-top:6px">${esc(n.result)}</p>` : ''}
          ${owner && n.status === 'new' ? `<button class="linkbtn xs" data-rej="${n.id}" style="margin-top:6px">Not doing this</button>` : ''}</div></div></div>`; }).join('')}</div>`
      : '<p class="small muted">No notes yet.</p>';
    $$('[data-rej]', app).forEach(b => b.onclick = async () => { const c = await client(); const { error } = await c.rpc('matex_reject_note', { note: b.dataset.rej }); if (error) toast(error.message); load(); });
  }

  function apply() {
    const ids = $$('.npick:checked', app).map(x => x.dataset.id);
    if (!ids.length) return toast('Tick at least one note first.');
    const back = document.createElement('div'); back.className = 'modal-back';
    back.innerHTML = `<div class="modal stack"><h3>Update Matex</h3><p class="small muted">${ids.length === 1 ? 'One note' : `${ids.length} notes`} will be built and published. Enter your update password.</p>
      <input type="password" id="mpw" autocomplete="current-password" placeholder="Update password"/>
      <div class="row" style="justify-content:flex-end"><button class="btn" data-x>Cancel</button><button class="btn pri" data-go>Update</button></div></div>`;
    document.body.appendChild(back);
    const close = () => back.remove();
    $('[data-x]', back).onclick = close; back.onclick = e => { if (e.target === back) close(); };
    $('#mpw', back).focus();
    const go = async () => {
      const c = await client(); const { data, error } = await c.rpc('matex_approve_notes', { ids, pw: $('#mpw', back).value });
      if (error) return toast(error.message === 'Wrong password' ? 'Wrong password.' : error.message);
      close(); toast(`${data} ${data === 1 ? 'note' : 'notes'} queued. Matex updates itself in about 10 to 20 minutes.`, 6000); load();
    };
    $('[data-go]', back).onclick = go;
    $('#mpw', back).onkeydown = e => { if (e.key === 'Enter') go(); };
  }

  load();
  const t = setInterval(() => { if (owner && list.some(n => ['approved', 'working'].includes(n.status))) load(); }, 30000);
  return () => { alive = false; clearInterval(t); };
}
