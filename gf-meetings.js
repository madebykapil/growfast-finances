/* gf-meetings.js — the meeting record of one scope, shared by Projects, Tasks, HR and Finances.
   Meetings are planned in Growfast Meeting (meeting.growfast.agency) and linked to a project, a task
   or a department; this shows that scope's meetings and a "Plan a meeting" link that opens the Meeting
   app with the link filled in.

   gfMeetings.mount(el, {sb, scope, id, compact})
     sb       the app's signed-in supabase client
     scope    'project' | 'task' | 'hr' | 'finance' | 'sales' | 'marketing'
     id       the project or task id (for 'project' and 'task')
     compact  true: upcoming first, at most 5 earlier ones (for sheets)
   Data: public.meet_scope(p_scope, p_id), which checks the viewer's access to that scope.
   Copy this file next to each app's index.html (like gf-select.js) and keep the copies identical. */
window.gfMeetings = (function () {
  const URL = 'https://meeting.growfast.agency';
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const DEPT = { hr: 'HR', finance: 'Finance', sales: 'Sales', marketing: 'Marketing' };

  function css() {
    if (document.getElementById('gfm-css')) return;
    const s = document.createElement('style'); s.id = 'gfm-css';
    s.textContent = `.gfm{--gw:var(--work,#5B4BFF);--gs:var(--soft,var(--mute,#6E6A92));--gl:var(--line,#E4E0F7);--gk:var(--sunk,var(--soft-bg,#ECE9FB));text-align:left}
.gfm-h{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px}
.gfm-h b{font-size:16px}.gfm-h small{color:var(--gs);font-size:13px}
.gfm-new{margin-left:auto;display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:0 14px;border-radius:12px;background:var(--gw);color:#fff!important;font-weight:700;font-size:13px;text-decoration:none!important;white-space:nowrap}
.gfm-l{display:grid;gap:0}
.gfm-r{display:grid;grid-template-columns:64px minmax(0,1fr);gap:12px;padding:10px 2px;border-top:1px dashed var(--gl);color:inherit;text-decoration:none}
.gfm-r:first-child{border-top:0}
.gfm-d{font-weight:800;font-size:15px;line-height:1.15;font-variant-numeric:tabular-nums}.gfm-d small{display:block;font-weight:500;font-size:12px;color:var(--gs)}
.gfm-t{font-weight:700;font-size:14.5px;line-height:1.3}.gfm-m{font-size:13px;color:var(--gs);margin-top:2px;overflow-wrap:anywhere}
.gfm-o{font-size:13px;margin-top:4px;padding:6px 10px;border-radius:10px;background:var(--gk);white-space:pre-wrap;overflow-wrap:anywhere}
.gfm-tg{display:inline-block;font-size:11.5px;font-weight:700;border-radius:99px;padding:1px 8px;margin-left:6px;vertical-align:1px;background:var(--gk);color:var(--gs)}
.gfm-tg.up{background:color-mix(in srgb,var(--gw) 16%,transparent);color:var(--gw)}.gfm-tg.ok{background:color-mix(in srgb,#19B26B 16%,transparent);color:#19B26B}.gfm-tg.x{text-decoration:line-through}
.gfm-r.past .gfm-t{opacity:.85}.gfm-r.cx{opacity:.55}
.gfm-e{color:var(--gs);font-size:14px;padding:8px 0}
.gfm-more{background:none;border:0;color:var(--gw);font:inherit;font-weight:700;font-size:13px;cursor:pointer;padding:8px 0;min-height:36px}`;
    document.head.appendChild(s);
  }

  const when = d => d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  const tm = d => d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

  function row(m, scope) {
    const s = new Date(m.starts_at), now = Date.now(), past = s.getTime() + m.duration_min * 60000 < now;
    const tag = m.cancelled ? '<span class="gfm-tg x">Cancelled</span>' : m.status === 'done' ? '<span class="gfm-tg ok">Done</span>' :
      m.status === 'no_show' ? '<span class="gfm-tg">No-show</span>' : past ? '' : '<span class="gfm-tg up">Upcoming</span>';
    const link = [];
    if (scope !== 'task' && m.task_title) link.push('✅ ' + m.task_title);
    if (scope !== 'project' && scope !== 'task' && m.project_name) link.push('📁 ' + m.project_name);
    if (m.dept && scope !== m.dept) link.push(DEPT[m.dept] || m.dept);
    if (m.kind === 'client' && (m.client_company || m.client_name)) link.push(m.client_company || m.client_name);
    const ppl = (m.people || []).map(n => String(n).split(' ')[0]).join(', ');
    return `<a class="gfm-r${past ? ' past' : ''}${m.cancelled ? ' cx' : ''}" href="${URL}/#agenda" target="_blank" rel="noopener">
  <div class="gfm-d">${esc(when(s))}<small>${esc(tm(s))}</small></div>
  <div><div class="gfm-t">${esc(m.title)}${tag}</div>
  <div class="gfm-m">${esc([ppl, link.join(' · '), m.place && !/^https?:/i.test(m.place) ? m.place : ''].filter(Boolean).join(' · '))}</div>
  ${m.outcome ? `<div class="gfm-o">${esc(m.outcome.length > 280 ? m.outcome.slice(0, 280) + '…' : m.outcome)}</div>` : ''}</div></a>`;
  }

  async function mount(el, o) {
    if (!el || !o || !o.sb) return;
    css(); el.classList.add('gfm');
    const newUrl = URL + '/#new=' + encodeURIComponent(o.scope + (o.id ? ':' + o.id : ''));
    const head = (n) => `<div class="gfm-h"><span aria-hidden="true">📅</span><div><b>Meetings</b><br><small>${n}</small></div><a class="gfm-new" href="${newUrl}" target="_blank" rel="noopener">＋ Plan a meeting</a></div>`;
    el.innerHTML = head('Loading…');
    const key = Symbol(); el._gfm = key;
    const { data, error } = await o.sb.rpc('meet_scope', { p_scope: o.scope, p_id: o.id || null });
    if (el._gfm !== key) return;
    if (error) { el.innerHTML = head('Couldn’t load meetings') ; return; }
    const list = data || [], now = Date.now();
    const up = list.filter(m => !m.cancelled && new Date(m.starts_at).getTime() + m.duration_min * 60000 >= now).reverse();
    const past = list.filter(m => !up.includes(m));
    const sub = !list.length ? 'None yet. Meetings linked here become part of this record.' :
      `${up.length ? up.length + ' upcoming · ' : ''}${past.length} earlier`;
    const lim = o.compact ? 5 : 30;
    const draw = (all) => {
      const shown = all ? past : past.slice(0, lim);
      el.innerHTML = head(esc(sub)) + (list.length ? `<div class="gfm-l">${up.map(m => row(m, o.scope)).join('')}${shown.map(m => row(m, o.scope)).join('')}</div>` +
        (past.length > shown.length ? `<button type="button" class="gfm-more">Show ${past.length - shown.length} more</button>` : '') : '');
      const b = el.querySelector('.gfm-more'); if (b) b.onclick = () => draw(true);
    };
    draw(false);
  }
  return { mount };
})();
