/* LIFEOS AI — Complete Interactive Frontend Application */
(function () {
  'use strict';

  const L = window.LifeOS;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = L.escapeHtml;

  let state = null;
  let activeView = 'home';
  let quickMood = 'happy';

  // Journal UI state
  let activeJournalId = null;
  let journalPhotoData = '';
  let journalCalDate = new Date();
  let journalDateFilter = '';

  // Planner UI state
  let plannerView = 'daily';
  let plannerCursor = new Date();

  // Future UI state
  let futureView = 'goals';
  let goalCatFilter = 'all';

  // Studio draft state (preview before applying!)
  let studioDraft = null;
  let studioDirty = false;

  // Onboarding temp state
  let obState = { step: 1, world: 'girl', themeId: 'pink-scrapbook', mode: 'light', name: '', bio: '' };

  /* ==================== HELPERS ==================== */
  function toast(msg) {
    const box = $('#toast-container');
    if (!box) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => el.remove(), 2900);
  }

  function persist() {
    const ok = L.saveState(state);
    if (!ok) {
      toast('Storage almost full — try removing large uploaded photos.');
    }
  }

  function formatDateISO(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function parseISODate(iso) {
    const [y, m, d] = (iso || L.todayISO()).split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1);
  }

  function prettyDate(iso) {
    const d = parseISODate(iso);
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function getMonday(date) {
    const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    d.setDate(diff);
    return d;
  }

  function renderSimpleMd(text) {
    const safe = esc(text || '');
    return safe
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/_(.+?)_/g, '<em>$1</em>')
      .replace(/\n/g, '<br />');
  }

  function computeStreak() {
    let streak = 0;
    const dateSet = new Set();
    state.journal.forEach((e) => { if (e.date) dateSet.add(e.date); });
    state.tasks.forEach((t) => { if (t.done && t.date) dateSet.add(t.date); });
    state.habits.forEach((h) => {
      Object.entries(h.checks || {}).forEach(([k, v]) => { if (v) dateSet.add(k); });
    });
    for (let i = 0; i < 365; i++) {
      const iso = L.offsetDateISO(-i);
      if (dateSet.has(iso)) streak++;
      else if (i > 0) break;
    }
    return streak;
  }

  /* ==================== THEME & GLOBAL VISUAL SYNC ==================== */
  function applyAppearance() {
    const ap = state.appearance;
    const theme = L.getTheme(ap.themeId);
    const html = document.documentElement;
    html.setAttribute('data-world', ap.world);
    html.setAttribute('data-theme', theme.id);
    html.setAttribute('data-mode', ap.mode);
    html.setAttribute('data-card-style', ap.cardStyle || 'scrapbook');
    html.setAttribute('data-font', ap.font || 'cozy');

    if (ap.customBg) {
      html.style.setProperty('--bg', ap.customBg);
      html.style.setProperty('--bg-pattern', `radial-gradient(rgba(128,128,128,0.14) 1.4px, transparent 1.4px)`);
    } else {
      html.style.removeProperty('--bg');
      html.style.removeProperty('--bg-pattern');
    }

    if (ap.customAccent) {
      html.style.setProperty('--primary', ap.customAccent);
      html.style.setProperty('--primary-soft', `color-mix(in srgb, ${ap.customAccent} 18%, transparent)`);
      html.style.setProperty('--border-strong', `color-mix(in srgb, ${ap.customAccent} 46%, transparent)`);
    } else {
      html.style.removeProperty('--primary');
      html.style.removeProperty('--primary-soft');
      html.style.removeProperty('--border-strong');
    }

    // Mode icon
    const modeIcon = $('#mode-icon');
    if (modeIcon) modeIcon.textContent = ap.mode === 'dark' ? '☀' : '☾';

    // Brand mark SVG
    const brandMark = $('#brand-mark');
    if (brandMark) {
      const key = ap.world === 'boy' ? 'planet' : 'teddy';
      brandMark.innerHTML = L.getStickerSvg(key);
    }
    const brandWorld = $('#brand-world-tag');
    if (brandWorld) brandWorld.textContent = theme.name;
    const footerInfo = $('#footer-theme-info');
    if (footerInfo) footerInfo.textContent = `${theme.name} · ${ap.mode === 'dark' ? 'Dark' : 'Light'}`;

    // Cover background
    const cover = $('#hero-cover');
    if (cover) {
      if (state.profile.coverDataUrl) {
        cover.style.backgroundImage = `url("${state.profile.coverDataUrl}")`;
        cover.style.backgroundSize = 'cover';
      } else {
        const presets = L.BANNER_PRESETS[ap.world] || [];
        const match = presets.find((p) => p.id === state.profile.coverPreset);
        if (match && match.css) {
          cover.style.backgroundImage = match.css;
        } else {
          cover.style.backgroundImage = theme.bannerStyle;
        }
      }
    }

    renderBackgroundDecor();
    renderHero();
    applyTranslations();
  }

  function renderBackgroundDecor() {
    const layer = $('#bg-decor');
    if (!layer) return;
    if (!state.appearance.showDecor) {
      layer.innerHTML = '';
      return;
    }
    const pool = L.getStickersByWorld(state.appearance.world).slice(0, 6);
    const spots = [
      { left: '3%', top: '14%', size: 68, rot: -12 },
      { left: '92%', top: '18%', size: 74, rot: 14 },
      { left: '2%', top: '56%', size: 58, rot: 9 },
      { left: '93%', top: '62%', size: 62, rot: -10 },
      { left: '6%', top: '86%', size: 56, rot: 6 },
      { left: '90%', top: '88%', size: 60, rot: -8 }
    ];
    layer.innerHTML = spots.map((pos, i) => {
      const stk = pool[i % pool.length];
      return `<div class="decor-float" style="left:${pos.left};top:${pos.top};width:${pos.size}px;height:${pos.size}px;--r:${pos.rot}deg">${stk.svg}</div>`;
    }).join('');
  }

  function applyTranslations() {
    const lang = state.settings.language || 'en';
    $$('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      el.textContent = L.t(key, lang);
    });
    const wb = $('#hero-world-badge');
    if (wb) {
      wb.textContent = state.appearance.world === 'boy'
        ? `🌌 ${L.t('world_boy', lang)}`
        : `🌸 ${L.t('world_girl', lang)}`;
    }
  }

  /* ==================== HERO & DRAGGABLE STICKERS ==================== */
  function renderHero() {
    const hour = new Date().getHours();
    const lang = state.settings.language || 'en';
    const greetKey = hour < 12 ? 'greet_morning' : hour < 18 ? 'greet_afternoon' : 'greet_evening';
    $('#hero-greeting').textContent = `${L.t(greetKey, lang)}, ${state.profile.name}`;
    $('#hero-handle').textContent = state.profile.handle || '@lifeos';
    $('#hero-bio').textContent = state.profile.bio || '';

    const av = $('#hero-avatar');
    if (state.profile.avatarDataUrl) {
      av.innerHTML = `<img src="${state.profile.avatarDataUrl}" alt="${esc(state.profile.name)}" />`;
    } else {
      const obj = L.getAvatarObj(state.profile.avatarId);
      av.style.background = obj.bg;
      av.innerHTML = obj.svg;
    }

    const moodInfo = L.MOOD_MAP[state.profile.currentMood] || { emoji: '✨' };
    $('#hero-mood-badge').textContent = moodInfo.emoji;

    const streakEl = $('#hero-streak');
    if (state.settings.privacy.showStreak) {
      streakEl.classList.remove('hidden');
      streakEl.textContent = `🔥 ${computeStreak()} day streak`;
    } else {
      streakEl.classList.add('hidden');
    }

    updateClock();
    renderHeroStats();
    renderStickerStage();
  }

  function updateClock() {
    const now = new Date();
    const dateEl = $('#hero-date');
    const clockEl = $('#hero-clock');
    if (dateEl) dateEl.textContent = `📅 ${now.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}`;
    if (clockEl) clockEl.textContent = `🕒 ${now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  }

  function renderHeroStats() {
    const today = L.todayISO();
    const todayOpen = state.tasks.filter((t) => t.date === today && !t.done).length;
    $('#stat-tasks-today').textContent = todayOpen;
    $('#stat-journal-count').textContent = state.journal.length;
    const goalPct = computeOverallGoalPct();
    $('#stat-goals-pct').textContent = `${goalPct}%`;
  }

  function computeOverallGoalPct() {
    let total = 0, done = 0;
    state.goals.forEach((g) => {
      (g.milestones || []).forEach((m) => { total++; if (m.done) done++; });
    });
    return total ? Math.round((done / total) * 100) : 0;
  }

  function renderStickerStage() {
    const stage = $('#sticker-stage');
    if (!stage) return;
    const stickers = state.appearance.stickers || [];
    stage.innerHTML = stickers.map((stk) => `
      <div class="placed-sticker" data-stk-id="${esc(stk.id)}" style="left:${stk.x}%;top:${stk.y}%;width:${stk.size || 58}px;height:${stk.size || 58}px;--rot:${stk.rot || 0}deg" title="Drag to move">
        ${L.getStickerSvg(stk.type)}
        <button type="button" class="sticker-del-btn" data-del-stk="${esc(stk.id)}" title="Remove sticker">×</button>
      </div>
    `).join('');

    // Drag interactions via Pointer Events
    $$('.placed-sticker', stage).forEach((el) => {
      el.addEventListener('pointerdown', (e) => {
        if (e.target.closest('[data-del-stk]')) return;
        e.preventDefault();
        el.setPointerCapture(e.pointerId);
        el.classList.add('dragging');
        const id = el.getAttribute('data-stk-id');
        const rect = stage.getBoundingClientRect();

        const onMove = (ev) => {
          const x = Math.max(4, Math.min(96, ((ev.clientX - rect.left) / rect.width) * 100));
          const y = Math.max(10, Math.min(88, ((ev.clientY - rect.top) / rect.height) * 100));
          el.style.left = `${x}%`;
          el.style.top = `${y}%`;
        };
        const onUp = (ev) => {
          el.releasePointerCapture(ev.pointerId);
          el.classList.remove('dragging');
          el.removeEventListener('pointermove', onMove);
          el.removeEventListener('pointerup', onUp);
          const x = Math.max(4, Math.min(96, ((ev.clientX - rect.left) / rect.width) * 100));
          const y = Math.max(10, Math.min(88, ((ev.clientY - rect.top) / rect.height) * 100));
          const target = state.appearance.stickers.find((s) => s.id === id);
          if (target) {
            target.x = Math.round(x);
            target.y = Math.round(y);
            persist();
          }
        };
        el.addEventListener('pointermove', onMove);
        el.addEventListener('pointerup', onUp);
      });
    });

    $$('[data-del-stk]', stage).forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-del-stk');
        state.appearance.stickers = state.appearance.stickers.filter((s) => s.id !== id);
        persist();
        renderStickerStage();
      });
    });
  }

  /* ==================== NAVIGATION ==================== */
  function navigate(view) {
    activeView = view;
    $$('.view').forEach((v) => v.classList.toggle('active', v.id === `view-${view}`));
    $$('.tab-btn').forEach((b) => b.classList.toggle('active', b.getAttribute('data-nav') === view));

    if (view === 'home') renderHome();
    if (view === 'journal') renderJournal();
    if (view === 'planner') renderPlanner();
    if (view === 'future') renderFuture();
    if (view === 'ai') renderAI();
    if (view === 'progress') renderProgress();
    if (view === 'studio') openStudioDraft();
    if (view === 'settings') renderSettings();

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ==================== MODAL ==================== */
  let modalOnConfirm = null;
  function openModal({ title, bodyHtml, confirmLabel = 'Save', cancelLabel = 'Cancel', onConfirm = null, danger = false }) {
    $('#modal-title').textContent = title;
    $('#modal-body').innerHTML = bodyHtml;
    const foot = $('#modal-footer');
    if (onConfirm) {
      foot.innerHTML = `
        <button type="button" class="btn btn-ghost" id="modal-cancel-btn">${esc(cancelLabel)}</button>
        <button type="button" class="btn ${danger ? 'btn-danger-ghost' : 'btn-primary'}" id="modal-confirm-btn">${esc(confirmLabel)}</button>
      `;
      $('#modal-cancel-btn').addEventListener('click', closeModal);
      modalOnConfirm = onConfirm;
      $('#modal-confirm-btn').addEventListener('click', () => {
        if (modalOnConfirm && modalOnConfirm() !== false) closeModal();
      });
    } else {
      foot.innerHTML = `<button type="button" class="btn btn-primary" id="modal-cancel-btn">${esc(cancelLabel || 'Close')}</button>`;
      $('#modal-cancel-btn').addEventListener('click', closeModal);
    }
    $('#modal-overlay').classList.remove('hidden');
  }

  function closeModal() {
    $('#modal-overlay').classList.add('hidden');
    modalOnConfirm = null;
  }

  /* ==================== A. HOME VIEW ==================== */
  function renderHome() {
    renderHeroStats();
    const q = L.QUOTES[state.meta.quoteIndex % L.QUOTES.length];
    $('#daily-quote-text').textContent = q;

    const today = L.todayISO();
    const todayItems = state.tasks
      .filter((t) => t.date === today)
      .sort((a, b) => (a.time || '23:59').localeCompare(b.time || '23:59'));

    const schedEl = $('#home-schedule-list');
    if (!todayItems.length) {
      schedEl.innerHTML = `<div class="empty-state">No schedule blocks for today yet. Add one with <strong>+ Quick Add</strong>!</div>`;
    } else {
      schedEl.innerHTML = todayItems.map((t) => `
        <div class="schedule-item">
          <span class="schedule-time">${esc(t.time || 'Anytime')}</span>
          <span class="schedule-title ${t.done ? 'done' : ''}">${esc(t.title)}</span>
          <button type="button" class="task-check ${t.done ? 'checked' : ''}" data-toggle-task="${esc(t.id)}" title="Toggle done">${t.done ? '✓' : ''}</button>
        </div>
      `).join('');
    }

    // Important Tasks
    const imp = state.tasks
      .filter((t) => !t.done)
      .sort((a, b) => {
        const r = { high: 0, medium: 1, low: 2 };
        return (r[a.priority] ?? 2) - (r[b.priority] ?? 2) || (a.date || '').localeCompare(b.date || '');
      })
      .slice(0, 5);

    const impEl = $('#home-tasks-list');
    if (!imp.length) {
      impEl.innerHTML = `<div class="empty-state">All caught up! Enjoy a calm moment or add a new task.</div>`;
    } else {
      impEl.innerHTML = imp.map((t) => `
        <div class="task-row">
          <button type="button" class="task-check" data-toggle-task="${esc(t.id)}" aria-label="Complete task"></button>
          <div class="task-info">
            <div class="task-title">${esc(t.title)}</div>
            <div class="task-meta">
              <span class="prio-pill ${esc(t.priority)}">${esc(t.priority)}</span>
              <span class="tag-pill">${esc(t.category)}</span>
              <span class="tag-pill">${t.date === today ? 'Today' : esc(t.date)}</span>
            </div>
          </div>
        </div>
      `).join('');
    }

    // Bind check buttons
    $$('[data-toggle-task]', $('#view-home')).forEach((btn) => {
      btn.addEventListener('click', () => toggleTaskDone(btn.getAttribute('data-toggle-task')));
    });

    // AI mode pill
    const live = L.isLiveAIEnabled(state);
    const dot = $('#home-ai-mode-dot');
    dot.textContent = live ? 'Live AI' : 'Demo';
    dot.className = `status-pill ${live ? 'live' : 'demo'}`;

    // Progress overview
    const totalTasks = state.tasks.length;
    const doneTasks = state.tasks.filter((t) => t.done).length;
    const taskPct = totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0;
    const goalPct = computeOverallGoalPct();
    const habitDoneToday = state.habits.filter((h) => h.checks && h.checks[today]).length;
    const habitPct = state.habits.length ? Math.round((habitDoneToday / state.habits.length) * 100) : 0;

    $('#home-progress-overview').innerHTML = `
      <div class="bar-row">
        <div class="bar-label"><span>Tasks Completed</span><span>${doneTasks}/${totalTasks} (${taskPct}%)</span></div>
        <div class="bar-track"><div class="bar-fill" style="width:${taskPct}%"></div></div>
      </div>
      <div class="bar-row">
        <div class="bar-label"><span>Today’s Habits</span><span>${habitDoneToday}/${state.habits.length} (${habitPct}%)</span></div>
        <div class="bar-track"><div class="bar-fill" style="width:${habitPct}%"></div></div>
      </div>
      <div class="bar-row">
        <div class="bar-label"><span>Goal Milestones</span><span>${goalPct}%</span></div>
        <div class="bar-track"><div class="bar-fill" style="width:${goalPct}%"></div></div>
      </div>
    `;

    // Upcoming events
    const upcoming = state.tasks
      .filter((t) => t.date >= today && (t.type === 'event' || t.type === 'reminder'))
      .sort((a, b) => a.date.localeCompare(b.date) || (a.time || '').localeCompare(b.time || ''))
      .slice(0, 4);

    const evEl = $('#home-events-list');
    if (!upcoming.length) {
      evEl.innerHTML = `<div class="empty-state">No upcoming events or reminders scheduled.</div>`;
    } else {
      evEl.innerHTML = upcoming.map((ev) => {
        const dt = parseISODate(ev.date);
        const mon = dt.toLocaleDateString(undefined, { month: 'short' });
        return `
          <div class="event-card">
            <div class="event-date-box"><small>${esc(mon)}</small><strong>${dt.getDate()}</strong></div>
            <div class="task-info">
              <div class="task-title">${esc(ev.title)}</div>
              <div class="muted small">${esc(ev.time || 'All day')} · ${esc(ev.type)}</div>
            </div>
          </div>
        `;
      }).join('');
    }
  }

  /* ==================== B. JOURNAL VIEW ==================== */
  function renderJournal() {
    renderJournalCalendar();
    renderJournalList();
    if (!activeJournalId && state.journal.length) {
      loadJournalIntoEditor(state.journal[0].id);
    } else if (activeJournalId) {
      const exists = state.journal.find((e) => e.id === activeJournalId);
      if (exists) loadJournalIntoEditor(activeJournalId);
      else clearJournalEditor();
    } else {
      clearJournalEditor();
    }
  }

  function renderJournalCalendar() {
    const y = journalCalDate.getFullYear();
    const m = journalCalDate.getMonth();
    $('#jcal-label').textContent = journalCalDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    const first = new Date(y, m, 1);
    const startOffset = (first.getDay() + 6) % 7;
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const entryDates = new Set(state.journal.map((e) => e.date));

    let html = '';
    for (let i = 0; i < startOffset; i++) html += `<button type="button" class="cal-day-btn empty"></button>`;
    for (let day = 1; day <= daysInMonth; day++) {
      const iso = `${y}-${String(m + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const cls = ['cal-day-btn'];
      if (entryDates.has(iso)) cls.push('has-entry');
      if (journalDateFilter === iso) cls.push('active');
      html += `<button type="button" class="${cls.join(' ')}" data-jcal-date="${iso}">${day}</button>`;
    }
    const grid = $('#journal-calendar-grid');
    grid.innerHTML = html;
    $$('[data-jcal-date]', grid).forEach((btn) => {
      btn.addEventListener('click', () => {
        const iso = btn.getAttribute('data-jcal-date');
        journalDateFilter = journalDateFilter === iso ? '' : iso;
        $('#journal-clear-date').classList.toggle('hidden', !journalDateFilter);
        renderJournalCalendar();
        renderJournalList();
      });
    });
  }

  function renderJournalList() {
    const q = ($('#journal-search').value || '').toLowerCase().trim();
    const moodF = $('#journal-mood-filter').value;
    const memOnly = $('#journal-memory-only').checked;
    const blur = Boolean(state.settings.privacy.blurJournal);

    const filtered = [...state.journal]
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
      .filter((e) => {
        if (moodF !== 'all' && e.mood !== moodF) return false;
        if (memOnly && !e.memory) return false;
        if (journalDateFilter && e.date !== journalDateFilter) return false;
        if (q) {
          const hay = `${e.title} ${e.content} ${(e.tags || []).join(' ')}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

    const listEl = $('#journal-list');
    if (!filtered.length) {
      listEl.innerHTML = `<div class="empty-state">No journal entries match your filters. Write a new page!</div>`;
      return;
    }

    listEl.innerHTML = filtered.map((e) => {
      const m = L.MOOD_MAP[e.mood] || { emoji: '✨', label: '' };
      return `
        <div class="j-list-item ${e.id === activeJournalId ? 'active' : ''} ${blur ? 'blurred' : ''}" data-open-jrn="${esc(e.id)}">
          <div class="j-list-top"><span>${esc(e.date)}</span><span>${m.emoji} ${e.memory ? '⭐' : ''}</span></div>
          <strong>${esc(e.title || 'Untitled Entry')}</strong>
          <div class="j-preview">${esc(e.content)}</div>
        </div>
      `;
    }).join('');

    $$('[data-open-jrn]', listEl).forEach((el) => {
      el.addEventListener('click', () => loadJournalIntoEditor(el.getAttribute('data-open-jrn')));
    });
  }

  function loadJournalIntoEditor(id) {
    const entry = state.journal.find((e) => e.id === id);
    if (!entry) return;
    activeJournalId = entry.id;
    $('#je-date').value = entry.date || L.todayISO();
    $('#je-mood').value = entry.mood || 'happy';
    $('#je-memory').checked = Boolean(entry.memory);
    $('#je-title').value = entry.title || '';
    $('#je-content').value = entry.content || '';
    $('#je-tags').value = (entry.tags || []).join(', ');
    journalPhotoData = entry.photoDataUrl || '';
    updateJournalPhotoPreview();
    $('#je-delete-btn').classList.remove('hidden');

    if (entry.summary) {
      $('#je-summary-box').classList.remove('hidden');
      $('#je-summary-text').textContent = entry.summary;
    } else {
      $('#je-summary-box').classList.add('hidden');
    }
    renderJournalList();
  }

  function clearJournalEditor() {
    activeJournalId = null;
    $('#je-date').value = L.todayISO();
    $('#je-mood').value = 'inspired';
    $('#je-memory').checked = false;
    $('#je-title').value = '';
    $('#je-content').value = '';
    $('#je-tags').value = '';
    journalPhotoData = '';
    updateJournalPhotoPreview();
    $('#je-delete-btn').classList.add('hidden');
    $('#je-summary-box').classList.add('hidden');
    renderJournalList();
  }

  function updateJournalPhotoPreview() {
    const wrap = $('#je-photo-preview-wrap');
    if (journalPhotoData) {
      wrap.classList.remove('hidden');
      $('#je-photo-preview').src = journalPhotoData;
    } else {
      wrap.classList.add('hidden');
      $('#je-photo-preview').removeAttribute('src');
    }
  }

  function saveJournalEditor() {
    const title = $('#je-title').value.trim() || 'Untitled Entry';
    const content = $('#je-content').value.trim();
    if (!content && !journalPhotoData) {
      toast('Write a few words or attach a photo first.');
      return;
    }
    const tags = $('#je-tags').value.split(',').map((s) => s.trim()).filter(Boolean);
    const payload = {
      title,
      date: $('#je-date').value || L.todayISO(),
      mood: $('#je-mood').value,
      memory: $('#je-memory').checked,
      tags,
      content,
      photoDataUrl: journalPhotoData
    };
    if (activeJournalId) {
      const idx = state.journal.findIndex((e) => e.id === activeJournalId);
      if (idx >= 0) {
        state.journal[idx] = { ...state.journal[idx], ...payload };
      }
      toast('Journal entry updated.');
    } else {
      const created = { id: L.uid('jrn'), summary: '', ...payload };
      state.journal.unshift(created);
      activeJournalId = created.id;
      $('#je-delete-btn').classList.remove('hidden');
      toast('Journal entry saved!');
    }
    state.profile.currentMood = payload.mood;
    persist();
    renderHero();
    renderJournalCalendar();
    renderJournalList();
  }

  /* ==================== C. PLANNER VIEW ==================== */
  function toggleTaskDone(id) {
    const t = state.tasks.find((x) => x.id === id);
    if (!t) return;
    t.done = !t.done;
    persist();
    renderHeroStats();
    if (activeView === 'home') renderHome();
    if (activeView === 'planner') renderPlanner();
    toast(t.done ? 'Nice! Marked complete ✨' : 'Moved back to pending');
  }

  function filteredTasks() {
    const q = ($('#planner-search').value || '').toLowerCase().trim();
    const cat = $('#planner-cat-filter').value;
    const st = $('#planner-status-filter').value;
    return state.tasks.filter((t) => {
      if (cat !== 'all' && t.category !== cat) return false;
      if (st === 'open' && t.done) return false;
      if (st === 'done' && !t.done) return false;
      if (q && !t.title.toLowerCase().includes(q) && !t.category.toLowerCase().includes(q)) return false;
      return true;
    });
  }

  function openTaskModal(existing = null, defaultDate = null) {
    const isEdit = Boolean(existing);
    const t = existing || {
      title: '',
      type: 'task',
      date: defaultDate || formatDateISO(plannerCursor),
      time: '10:00',
      priority: 'medium',
      category: 'Personal',
      reminder: false
    };
    openModal({
      title: isEdit ? 'Edit Planner Item' : 'Add Task / Event / Reminder',
      confirmLabel: isEdit ? 'Update' : 'Add Item',
      bodyHtml: `
        <div class="form-stack">
          <label>Title <input id="m-tsk-title" type="text" class="field" value="${esc(t.title)}" placeholder="e.g. Finish design wireframe" /></label>
          <div class="two-col">
            <label>Type
              <select id="m-tsk-type" class="field">
                <option value="task" ${t.type === 'task' ? 'selected' : ''}>Task</option>
                <option value="event" ${t.type === 'event' ? 'selected' : ''}>Event</option>
                <option value="reminder" ${t.type === 'reminder' ? 'selected' : ''}>Reminder</option>
              </select>
            </label>
            <label>Priority
              <select id="m-tsk-prio" class="field">
                <option value="high" ${t.priority === 'high' ? 'selected' : ''}>High</option>
                <option value="medium" ${t.priority === 'medium' ? 'selected' : ''}>Medium</option>
                <option value="low" ${t.priority === 'low' ? 'selected' : ''}>Low</option>
              </select>
            </label>
          </div>
          <div class="two-col">
            <label>Date <input id="m-tsk-date" type="date" class="field" value="${esc(t.date)}" /></label>
            <label>Time <input id="m-tsk-time" type="time" class="field" value="${esc(t.time || '')}" /></label>
          </div>
          <label>Category
            <select id="m-tsk-cat" class="field">
              ${['Personal', 'Study', 'Work', 'Health', 'Creative', 'Finance'].map((c) => `<option value="${c}" ${t.category === c ? 'selected' : ''}>${c}</option>`).join('')}
            </select>
          </label>
          <label class="inline-check"><input id="m-tsk-rem" type="checkbox" ${t.reminder ? 'checked' : ''} /> 🔔 Flag as Reminder</label>
        </div>
      `,
      onConfirm: () => {
        const title = $('#m-tsk-title').value.trim();
        if (!title) { toast('Please enter a title.'); return false; }
        const data = {
          title,
          type: $('#m-tsk-type').value,
          priority: $('#m-tsk-prio').value,
          date: $('#m-tsk-date').value || L.todayISO(),
          time: $('#m-tsk-time').value,
          category: $('#m-tsk-cat').value,
          reminder: $('#m-tsk-rem').checked
        };
        if (isEdit) {
          Object.assign(existing, data);
          toast('Item updated.');
        } else {
          state.tasks.push({ id: L.uid('tsk'), done: false, ...data });
          toast('Added to planner!');
        }
        persist();
        renderHeroStats();
        if (activeView === 'home') renderHome();
        if (activeView === 'planner') renderPlanner();
      }
    });
  }

  function renderPlanner() {
    $$('[data-pview]').forEach((b) => b.classList.toggle('active', b.getAttribute('data-pview') === plannerView));
    $('#planner-daily-view').classList.toggle('active', plannerView === 'daily');
    $('#planner-weekly-view').classList.toggle('active', plannerView === 'weekly');
    $('#planner-monthly-view').classList.toggle('active', plannerView === 'monthly');

    const items = filteredTasks();
    if (plannerView === 'daily') renderPlannerDaily(items);
    if (plannerView === 'weekly') renderPlannerWeekly(items);
    if (plannerView === 'monthly') renderPlannerMonthly(items);
  }

  function renderPlannerDaily(items) {
    const iso = formatDateISO(plannerCursor);
    $('#planner-range-label').textContent = plannerCursor.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    const dayItems = items.filter((t) => t.date === iso).sort((a, b) => (a.time || '23:59').localeCompare(b.time || '23:59'));
    const el = $('#planner-daily-view');

    if (!dayItems.length) {
      el.innerHTML = `<div class="paper-card"><div class="empty-state">Nothing planned for ${esc(prettyDate(iso))}. Click <strong>+ Add Item</strong> to schedule your day.</div></div>`;
      return;
    }
    el.innerHTML = `<div class="paper-card"><div class="task-list">${dayItems.map((t) => `
      <div class="task-row">
        <button type="button" class="task-check ${t.done ? 'checked' : ''}" data-p-toggle="${esc(t.id)}">${t.done ? '✓' : ''}</button>
        <div class="task-info">
          <div class="task-title ${t.done ? 'done' : ''}">${t.reminder ? '🔔 ' : ''}${esc(t.title)}</div>
          <div class="task-meta">
            <span class="tag-pill">${esc(t.time || 'Anytime')}</span>
            <span class="prio-pill ${esc(t.priority)}">${esc(t.priority)}</span>
            <span class="tag-pill">${esc(t.category)}</span>
            <span class="tag-pill">${esc(t.type)}</span>
          </div>
        </div>
        <div class="row-actions">
          <button type="button" class="icon-sm" data-p-edit="${esc(t.id)}" title="Edit">✎</button>
          <button type="button" class="icon-sm del" data-p-del="${esc(t.id)}" title="Delete">×</button>
        </div>
      </div>
    `).join('')}</div></div>`;

    bindPlannerItemActions(el);
  }

  function renderPlannerWeekly(items) {
    const mon = getMonday(plannerCursor);
    const sun = new Date(mon); sun.setDate(mon.getDate() + 6);
    $('#planner-range-label').textContent = `${mon.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} – ${sun.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`;
    const today = L.todayISO();
    let html = '<div class="week-grid">';
    for (let i = 0; i < 7; i++) {
      const d = new Date(mon); d.setDate(mon.getDate() + i);
      const iso = formatDateISO(d);
      const dayItems = items.filter((t) => t.date === iso).sort((a, b) => (a.time || '23:59').localeCompare(b.time || '23:59'));
      html += `
        <div class="day-col ${iso === today ? 'today' : ''}">
          <div class="day-col-head">
            <span>${d.toLocaleDateString(undefined, { weekday: 'short' })} ${d.getDate()}</span>
            <button type="button" class="icon-sm" data-add-on-date="${iso}" title="Add item">+</button>
          </div>
          ${dayItems.length ? dayItems.map((t) => `
            <div class="week-task-chip ${t.done ? 'done' : ''} ${esc(t.priority)}" data-p-edit="${esc(t.id)}">
              <div><strong>${esc(t.time || '')}</strong> ${esc(t.title)}</div>
            </div>
          `).join('') : '<div class="muted small">Free day</div>'}
        </div>
      `;
    }
    html += '</div>';
    const el = $('#planner-weekly-view');
    el.innerHTML = html;
    $$('[data-add-on-date]', el).forEach((b) => b.addEventListener('click', () => openTaskModal(null, b.getAttribute('data-add-on-date'))));
    bindPlannerItemActions(el);
  }

  function renderPlannerMonthly(items) {
    const y = plannerCursor.getFullYear();
    const m = plannerCursor.getMonth();
    $('#planner-range-label').textContent = plannerCursor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    const first = new Date(y, m, 1);
    const startOffset = (first.getDay() + 6) % 7;
    const today = L.todayISO();

    let html = '<div class="paper-card"><div class="month-grid-wrap">';
    ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].forEach((d) => { html += `<div class="month-dow">${d}</div>`; });
    for (let i = 0; i < 42; i++) {
      const cellDate = new Date(y, m, 1 - startOffset + i);
      const iso = formatDateISO(cellDate);
      const inMonth = cellDate.getMonth() === m;
      const dayItems = items.filter((t) => t.date === iso);
      html += `
        <div class="month-cell ${inMonth ? '' : 'other-month'} ${iso === today ? 'today' : ''}" data-jump-date="${iso}">
          <span class="m-num">${cellDate.getDate()}</span>
          ${dayItems.slice(0, 3).map((t) => `<span class="m-dot-pill">${t.done ? '✓ ' : ''}${esc(t.title)}</span>`).join('')}
          ${dayItems.length > 3 ? `<span class="muted small">+${dayItems.length - 3} more</span>` : ''}
        </div>
      `;
    }
    html += '</div></div>';
    const el = $('#planner-monthly-view');
    el.innerHTML = html;
    $$('[data-jump-date]', el).forEach((c) => c.addEventListener('click', () => {
      plannerCursor = parseISODate(c.getAttribute('data-jump-date'));
      plannerView = 'daily';
      renderPlanner();
    }));
  }

  function bindPlannerItemActions(root) {
    $$('[data-p-toggle]', root).forEach((b) => b.addEventListener('click', () => toggleTaskDone(b.getAttribute('data-p-toggle'))));
    $$('[data-p-edit]', root).forEach((b) => b.addEventListener('click', () => {
      const found = state.tasks.find((t) => t.id === b.getAttribute('data-p-edit'));
      if (found) openTaskModal(found);
    }));
    $$('[data-p-del]', root).forEach((b) => b.addEventListener('click', () => {
      const id = b.getAttribute('data-p-del');
      state.tasks = state.tasks.filter((t) => t.id !== id);
      persist();
      renderHeroStats();
      renderPlanner();
      toast('Item deleted.');
    }));
  }

  /* ==================== D. FUTURE — GOALS & VISION BOARD ==================== */
  function renderFuture() {
    $$('[data-fview]').forEach((b) => b.classList.toggle('active', b.getAttribute('data-fview') === futureView));
    $('#future-add-btn').textContent = futureView === 'goals' ? '+ New Goal' : '+ Add Vision Card';
    $('#future-goals-controls').classList.toggle('hidden', futureView !== 'goals');
    $('#goals-grid').classList.toggle('hidden', futureView !== 'goals');
    $('#vision-board-grid').classList.toggle('hidden', futureView !== 'vision');

    if (futureView === 'goals') renderGoals();
    else renderVisionBoard();
  }

  function renderGoals() {
    $$('[data-gcat]').forEach((b) => b.classList.toggle('active', b.getAttribute('data-gcat') === goalCatFilter));
    const list = state.goals.filter((g) => goalCatFilter === 'all' || g.category === goalCatFilter);
    const grid = $('#goals-grid');
    if (!list.length) {
      grid.innerHTML = `<div class="paper-card empty-state" style="grid-column:1/-1">No goals in this category yet. Click <strong>+ New Goal</strong> to map your next dream!</div>`;
      return;
    }

    grid.innerHTML = list.map((g) => {
      const ms = g.milestones || [];
      const done = ms.filter((m) => m.done).length;
      const pct = ms.length ? Math.round((done / ms.length) * 100) : 0;
      const visual = g.imageUrl
        ? `<img src="${g.imageUrl}" alt="${esc(g.title)}" />`
        : L.getStickerSvg(g.sticker || (state.appearance.world === 'boy' ? 'compass' : 'sparkle'));
      return `
        <article class="paper-card goal-card">
          <div class="goal-banner">${visual}</div>
          <div class="card-head" style="margin-bottom:0">
            <div>
              <span class="tag-pill">${esc(g.category)}</span>
              <h3 style="margin-top:4px">${esc(g.title)}</h3>
            </div>
            <div class="row-actions">
              <button type="button" class="icon-sm" data-g-edit="${esc(g.id)}" title="Edit">✎</button>
              <button type="button" class="icon-sm del" data-g-del="${esc(g.id)}" title="Delete">×</button>
            </div>
          </div>
          <p class="muted small">${esc(g.description)}</p>
          <div class="bar-row">
            <div class="bar-label"><span>Target: ${esc(prettyDate(g.targetDate))}</span><span>${pct}% (${done}/${ms.length})</span></div>
            <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
          </div>
          <div class="goal-milestones">
            ${ms.map((m) => `
              <label class="ms-row ${m.done ? 'done' : ''}">
                <input type="checkbox" ${m.done ? 'checked' : ''} data-ms-toggle="${esc(g.id)}::${esc(m.id)}" />
                <span>${esc(m.text)}</span>
              </label>
            `).join('')}
          </div>
          <div class="card-foot">
            <button type="button" class="btn btn-soft btn-sm" data-g-ai="${esc(g.id)}">✨ AI Breakdown</button>
            <button type="button" class="mini-pill" data-g-addms="${esc(g.id)}">+ Milestone</button>
          </div>
        </article>
      `;
    }).join('');

    $$('[data-ms-toggle]', grid).forEach((cb) => {
      cb.addEventListener('change', () => {
        const [gid, mid] = cb.getAttribute('data-ms-toggle').split('::');
        const g = state.goals.find((x) => x.id === gid);
        const m = g?.milestones.find((x) => x.id === mid);
        if (m) { m.done = cb.checked; persist(); renderHeroStats(); renderGoals(); }
      });
    });

    $$('[data-g-addms]', grid).forEach((btn) => {
      btn.addEventListener('click', () => {
        const g = state.goals.find((x) => x.id === btn.getAttribute('data-g-addms'));
        if (!g) return;
        openModal({
          title: 'Add Milestone',
          confirmLabel: 'Add Step',
          bodyHtml: `<label>Step description <input id="m-ms-text" class="field" type="text" placeholder="e.g. Complete first draft" /></label>`,
          onConfirm: () => {
            const val = $('#m-ms-text').value.trim();
            if (!val) return false;
            g.milestones.push({ id: L.uid('ms'), text: val, done: false });
            persist(); renderHeroStats(); renderGoals();
          }
        });
      });
    });

    $$('[data-g-ai]', grid).forEach((btn) => {
      btn.addEventListener('click', () => {
        const g = state.goals.find((x) => x.id === btn.getAttribute('data-g-ai'));
        if (!g) return;
        const steps = L.breakdownGoalDemo(g);
        steps.forEach((s) => {
          if (!g.milestones.some((m) => m.text === s)) {
            g.milestones.push({ id: L.uid('ms'), text: s, done: false });
          }
        });
        persist(); renderHeroStats(); renderGoals();
        toast('Added actionable milestones (Demo AI Engine).');
      });
    });

    $$('[data-g-edit]', grid).forEach((b) => b.addEventListener('click', () => {
      const g = state.goals.find((x) => x.id === b.getAttribute('data-g-edit'));
      if (g) openGoalModal(g);
    }));
    $$('[data-g-del]', grid).forEach((b) => b.addEventListener('click', () => {
      const id = b.getAttribute('data-g-del');
      state.goals = state.goals.filter((x) => x.id !== id);
      persist(); renderHeroStats(); renderGoals();
      toast('Goal removed.');
    }));
  }

  function openGoalModal(existing = null) {
    const isEdit = Boolean(existing);
    let tempImg = existing?.imageUrl || '';
    const g = existing || {
      title: '', description: '', category: 'Life', targetDate: L.offsetDateISO(60),
      sticker: state.appearance.world === 'boy' ? 'compass' : 'sparkle'
    };
    const stkList = L.getStickersByWorld(state.appearance.world);
    openModal({
      title: isEdit ? 'Edit Goal' : 'Create New Goal',
      confirmLabel: isEdit ? 'Update Goal' : 'Create Goal',
      bodyHtml: `
        <div class="form-stack">
          <label>Goal Title <input id="m-g-title" class="field" value="${esc(g.title)}" placeholder="e.g. Launch my dream portfolio" /></label>
          <label>Description <textarea id="m-g-desc" class="field" rows="2" placeholder="Why this matters to you...">${esc(g.description)}</textarea></label>
          <div class="two-col">
            <label>Category
              <select id="m-g-cat" class="field">
                ${['Life', 'Career', 'Education', 'Personal Development', 'Travel', 'Financial', 'Health'].map((c) => `<option value="${c}" ${g.category === c ? 'selected' : ''}>${c}</option>`).join('')}
              </select>
            </label>
            <label>Target Date <input id="m-g-date" type="date" class="field" value="${esc(g.targetDate)}" /></label>
          </div>
          <label>Illustration Sticker
            <select id="m-g-stk" class="field">
              ${stkList.map((s) => `<option value="${s.key}" ${g.sticker === s.key ? 'selected' : ''}>${esc(s.label)}</option>`).join('')}
            </select>
          </label>
          <label class="btn btn-ghost btn-sm file-btn">📷 Upload Inspiration Image <input id="m-g-img" type="file" accept="image/*" hidden /></label>
          <span id="m-g-img-status" class="muted small">${tempImg ? 'Image attached' : 'Optional visual cover'}</span>
        </div>
      `,
      onConfirm: () => {
        const title = $('#m-g-title').value.trim();
        if (!title) { toast('Please enter a goal title.'); return false; }
        const data = {
          title,
          description: $('#m-g-desc').value.trim(),
          category: $('#m-g-cat').value,
          targetDate: $('#m-g-date').value || L.offsetDateISO(60),
          sticker: $('#m-g-stk').value,
          imageUrl: tempImg
        };
        if (isEdit) Object.assign(existing, data);
        else state.goals.unshift({ id: L.uid('gol'), milestones: [{ id: L.uid('ms'), text: 'Take the first small step this week', done: false }], ...data });
        persist(); renderHeroStats(); renderGoals();
        toast(isEdit ? 'Goal updated!' : 'Goal created!');
      }
    });
    const fileInput = $('#m-g-img');
    if (fileInput) {
      fileInput.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          tempImg = await L.compressImage(file, 700, 0.78);
          $('#m-g-img-status').textContent = '✓ Image ready';
        } catch (err) { toast(err.message); }
      });
    }
  }

  function renderVisionBoard() {
    const grid = $('#vision-board-grid');
    if (!state.visionBoard.length) {
      grid.innerHTML = `<div class="paper-card empty-state" style="grid-column:1/-1">Your vision board is empty. Pin your first dream card with <strong>+ Add Vision Card</strong>!</div>`;
      return;
    }
    grid.innerHTML = state.visionBoard.map((v, i) => {
      const rot = (i % 3 === 0 ? -1.8 : i % 3 === 1 ? 1.5 : -0.7);
      const img = v.imageUrl ? `<img src="${v.imageUrl}" alt="${esc(v.title)}" />` : L.getStickerSvg(v.sticker || 'sparkle');
      return `
        <article class="vision-card" style="--vrot:${rot}deg">
          <div class="vision-img">${img}</div>
          <div class="card-head" style="margin-bottom:4px">
            <span class="tag-pill">${esc(v.category)}</span>
            <button type="button" class="icon-sm del" data-v-del="${esc(v.id)}" title="Remove">×</button>
          </div>
          <h4>${esc(v.title)}</h4>
          <p>${esc(v.caption)}</p>
        </article>
      `;
    }).join('');
    $$('[data-v-del]', grid).forEach((b) => b.addEventListener('click', () => {
      const id = b.getAttribute('data-v-del');
      state.visionBoard = state.visionBoard.filter((x) => x.id !== id);
      persist(); renderVisionBoard();
    }));
  }

  function openVisionModal() {
    let tempImg = '';
    const stkList = L.getStickersByWorld(state.appearance.world);
    openModal({
      title: 'Add Vision Board Card',
      confirmLabel: 'Pin to Board',
      bodyHtml: `
        <div class="form-stack">
          <label>Title <input id="m-v-title" class="field" placeholder="e.g. Morning studio overlooking trees" /></label>
          <label>Affirmation / Caption <textarea id="m-v-cap" class="field" rows="2" placeholder="How does this future feel?"></textarea></label>
          <div class="two-col">
            <label>Category
              <select id="m-v-cat" class="field">
                ${['Life', 'Career', 'Education', 'Travel', 'Financial', 'Health'].map((c) => `<option value="${c}">${c}</option>`).join('')}
              </select>
            </label>
            <label>Sticker
              <select id="m-v-stk" class="field">
                ${stkList.map((s) => `<option value="${s.key}">${esc(s.label)}</option>`).join('')}
              </select>
            </label>
          </div>
          <label class="btn btn-ghost btn-sm file-btn">📷 Upload Photo <input id="m-v-img" type="file" accept="image/*" hidden /></label>
          <span id="m-v-img-status" class="muted small">Optional photo</span>
        </div>
      `,
      onConfirm: () => {
        const title = $('#m-v-title').value.trim();
        if (!title) { toast('Please enter a title.'); return false; }
        state.visionBoard.unshift({
          id: L.uid('vis'),
          title,
          caption: $('#m-v-cap').value.trim(),
          category: $('#m-v-cat').value,
          sticker: $('#m-v-stk').value,
          imageUrl: tempImg
        });
        persist(); renderVisionBoard();
        toast('Pinned to your Vision Board ✨');
      }
    });
    const fi = $('#m-v-img');
    if (fi) {
      fi.addEventListener('change', async (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        try { tempImg = await L.compressImage(f, 700, 0.78); $('#m-v-img-status').textContent = '✓ Photo attached'; }
        catch (err) { toast(err.message); }
      });
    }
  }

  /* ==================== E. AI COMPANION VIEW ==================== */
  function renderAI() {
    const live = L.isLiveAIEnabled(state);
    const badge = $('#ai-status-badge');
    badge.textContent = live ? 'Live Backend Connected' : 'Demo Mode · Local Engine';
    badge.className = `status-pill ${live ? 'live' : 'demo'}`;
    $('#ai-mode-banner').classList.toggle('hidden', live);
    $('#ai-personality').value = state.aiConfig.personality || 'warm';

    const ctx = L.buildContextSnapshot(state);
    $('#ai-context-summary').innerHTML = `
      <span class="tag-pill">${ctx.includePlanner ? '✓' : '✕'} ${ctx.openTasks.length} open tasks</span>
      <span class="tag-pill">${ctx.includePlanner ? '✓' : '✕'} ${ctx.activeGoals.length} goals</span>
      <span class="tag-pill">${ctx.includeJournal ? '✓' : '✕'} ${ctx.recentEntries.length} journal notes</span>
      <span class="tag-pill">🧠 ${ctx.memories.length} memories</span>
    `;

    const msgBox = $('#ai-messages');
    if (!state.chat.length) {
      msgBox.innerHTML = `<div class="empty-state">Ask anything about your day, priorities, journal, or goals!</div>`;
      return;
    }
    msgBox.innerHTML = state.chat.map((m) => `
      <div class="msg ${esc(m.role)}">
        <div class="msg-meta">
          <span>${m.role === 'user' ? esc(state.profile.name) : `AI Companion (${m.mode === 'live' ? 'Live' : 'Demo'})`}</span>
          <span>${esc(m.time || '')}</span>
        </div>
        <div>${renderSimpleMd(m.text)}</div>
        ${(m.actions || []).length ? `<div class="msg-actions">
          ${m.actions.map((a, idx) => `<button type="button" class="mini-pill" data-ai-act="${esc(m.id)}::${idx}">${esc(a.label)}</button>`).join('')}
        </div>` : ''}
      </div>
    `).join('');

    $$('[data-ai-act]', msgBox).forEach((btn) => {
      btn.addEventListener('click', () => {
        const [mid, idx] = btn.getAttribute('data-ai-act').split('::');
        const msg = state.chat.find((x) => x.id === mid);
        const act = msg?.actions?.[Number(idx)];
        if (!act) return;
        if (act.type === 'task') {
          state.tasks.push({
            id: L.uid('tsk'),
            done: false,
            type: 'task',
            date: L.todayISO(),
            reminder: false,
            ...act.payload
          });
          persist(); renderHeroStats();
          toast(`Added task: ${act.payload.title}`);
        } else if (act.type === 'memory') {
          state.memories.unshift({ id: L.uid('mem'), text: act.payload.text, date: L.todayISO() });
          persist(); renderAI();
          toast('Saved to approved AI memories!');
        }
      });
    });

    msgBox.scrollTop = msgBox.scrollHeight;
  }

  async function sendAIMessage(text) {
    const clean = text.trim();
    if (!clean) return;
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    state.chat.push({ id: L.uid('msg'), role: 'user', time: nowTime, text: clean });
    persist();
    renderAI();

    try {
      const reply = await L.askAI(clean, state);
      state.chat.push({
        id: L.uid('msg'),
        role: 'assistant',
        mode: reply.mode,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        text: reply.text,
        actions: reply.actions || []
      });
      persist();
      renderAI();
    } catch (err) {
      state.chat.push({
        id: L.uid('msg'),
        role: 'assistant',
        mode: 'demo',
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        text: `Could not reach your configured AI backend (${err.message}). Make sure your server proxy is running with CORS enabled — falling back safely without exposing any keys.`,
        actions: []
      });
      persist();
      renderAI();
    }
  }

  function openAIConfigModal() {
    openModal({
      title: 'Configure Backend AI Proxy',
      confirmLabel: 'Save Endpoint',
      bodyHtml: `
        <p class="muted small">For security, LIFEOS AI <strong>never asks for or stores API keys in frontend code</strong>. Leave the URL blank to keep using the built-in local <em>Demo Mode</em>, or connect your own backend proxy (see <code>backend-example/server.example.js</code> inside this ZIP).</p>
        <div class="form-stack mt-8">
          <label>Backend Proxy Endpoint URL
            <input id="m-ai-url" class="field" type="url" value="${esc(state.aiConfig.endpointUrl)}" placeholder="https://your-server.com/api/chat" />
          </label>
          <label>Optional Model Hint
            <input id="m-ai-model" class="field" type="text" value="${esc(state.aiConfig.modelHint)}" placeholder="e.g. gpt-4o-mini or gemini-2.5-flash" />
          </label>
          <button type="button" class="btn btn-ghost btn-sm" id="m-ai-demo-reset">Switch Back to Demo Mode</button>
        </div>
      `,
      onConfirm: () => {
        state.aiConfig.endpointUrl = $('#m-ai-url').value.trim();
        state.aiConfig.modelHint = $('#m-ai-model').value.trim();
        persist();
        renderAI();
        if (activeView === 'home') renderHome();
        toast(L.isLiveAIEnabled(state) ? 'Live AI backend endpoint saved!' : 'Running in Demo Mode.');
      }
    });
    const resetBtn = $('#m-ai-demo-reset');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        $('#m-ai-url').value = '';
        $('#m-ai-model').value = '';
      });
    }
  }

  /* ==================== F. PROGRESS VIEW ==================== */
  function renderProgress() {
    const totalTasks = state.tasks.length;
    const doneTasks = state.tasks.filter((t) => t.done).length;
    const goalPct = computeOverallGoalPct();
    const memories = state.journal.filter((j) => j.memory).length;

    $('#progress-kpi-row').innerHTML = `
      <div class="kpi-card"><small>Completed Tasks</small><strong>${doneTasks}/${totalTasks}</strong></div>
      <div class="kpi-card"><small>Journal Entries</small><strong>${state.journal.length}</strong></div>
      <div class="kpi-card"><small>Goal Progress</small><strong>${goalPct}%</strong></div>
      <div class="kpi-card"><small>Saved Memories</small><strong>${memories}</strong></div>
    `;

    // Weekly SVG Bar Chart
    const mon = getMonday(new Date());
    const days = [];
    let maxVal = 1;
    for (let i = 0; i < 7; i++) {
      const d = new Date(mon); d.setDate(mon.getDate() + i);
      const iso = formatDateISO(d);
      const count = state.tasks.filter((t) => t.date === iso && t.done).length;
      if (count > maxVal) maxVal = count;
      days.push({ label: d.toLocaleDateString(undefined, { weekday: 'short' }), count });
    }
    const barW = 42, gap = 22, chartH = 140;
    const svgW = days.length * (barW + gap) + 20;
    $('#chart-weekly').innerHTML = `
      <svg viewBox="0 0 ${svgW} 185" style="width:100%;max-width:480px;height:auto">
        ${days.map((d, i) => {
          const h = Math.max(8, Math.round((d.count / maxVal) * chartH));
          const x = 16 + i * (barW + gap);
          const y = chartH - h + 16;
          return `
            <rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="10" fill="var(--primary)" opacity="${d.count ? 0.92 : 0.22}"/>
            <text x="${x + barW / 2}" y="${y - 5}" text-anchor="middle" font-size="11" font-weight="700" fill="var(--text)">${d.count}</text>
            <text x="${x + barW / 2}" y="175" text-anchor="middle" font-size="11" fill="var(--text-muted)">${d.label}</text>
          `;
        }).join('')}
      </svg>
    `;

    // Category Donut Chart
    const counts = {};
    state.tasks.forEach((t) => { counts[t.category] = (counts[t.category] || 0) + 1; });
    const entries = Object.entries(counts);
    if (!entries.length) {
      $('#chart-categories').innerHTML = `<div class="empty-state">Add tasks to see category breakdown.</div>`;
    } else {
      const palette = ['var(--primary)', 'var(--secondary)', 'var(--accent)', 'var(--warn)', 'var(--danger)', '#7b8fa1'];
      const total = entries.reduce((s, [, v]) => s + v, 0);
      const r = 56, circ = 2 * Math.PI * r;
      let offset = 0;
      const rings = entries.map(([cat, val], i) => {
        const dash = (val / total) * circ;
        const seg = `<circle cx="70" cy="70" r="${r}" fill="none" stroke="${palette[i % palette.length]}" stroke-width="18" stroke-dasharray="${dash} ${circ - dash}" stroke-dashoffset="${-offset}" transform="rotate(-90 70 70)"/>`;
        offset += dash;
        return seg;
      }).join('');
      const legend = entries.map(([cat, val], i) => `
        <div style="display:flex;align-items:center;gap:6px;font-size:0.8rem">
          <span style="width:10px;height:10px;border-radius:3px;background:${palette[i % palette.length]}"></span>
          <span>${esc(cat)}</span><strong>${val}</strong>
        </div>
      `).join('');
      $('#chart-categories').innerHTML = `
        <div style="display:flex;align-items:center;gap:18px;flex-wrap:wrap;justify-content:center">
          <svg viewBox="0 0 140 140" width="140" height="140">${rings}
            <text x="70" y="75" text-anchor="middle" font-size="18" font-weight="800" fill="var(--text)">${total}</text>
          </svg>
          <div style="display:flex;flex-direction:column;gap:6px">${legend}</div>
        </div>
      `;
    }

    // 7-day Habit Tracker
    const last7 = [];
    for (let i = 6; i >= 0; i--) {
      const iso = L.offsetDateISO(-i);
      const dt = parseISODate(iso);
      last7.push({ iso, lbl: dt.toLocaleDateString(undefined, { weekday: 'narrow' }) });
    }
    const hw = $('#habit-tracker-wrap');
    if (!state.habits.length) {
      hw.innerHTML = `<div class="empty-state">No habits yet. Add one daily habit to start your streak!</div>`;
    } else {
      hw.innerHTML = `
        <table class="habit-table">
          <thead><tr><th>Habit</th>${last7.map((d) => `<th>${d.lbl}</th>`).join('')}<th></th></tr></thead>
          <tbody>
            ${state.habits.map((h) => `
              <tr>
                <td><strong>${esc(h.emoji || '✨')} ${esc(h.name)}</strong></td>
                ${last7.map((d) => {
                  const done = Boolean(h.checks && h.checks[d.iso]);
                  return `<td><button type="button" class="habit-dot ${done ? 'done' : ''}" data-hab="${esc(h.id)}::${d.iso}">${done ? '✓' : ''}</button></td>`;
                }).join('')}
                <td><button type="button" class="icon-sm del" data-hab-del="${esc(h.id)}" title="Delete habit">×</button></td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      `;
      $$('[data-hab]', hw).forEach((b) => b.addEventListener('click', () => {
        const [hid, iso] = b.getAttribute('data-hab').split('::');
        const h = state.habits.find((x) => x.id === hid);
        if (!h) return;
        h.checks = h.checks || {};
        h.checks[iso] = !h.checks[iso];
        persist(); renderHero(); renderProgress();
      }));
      $$('[data-hab-del]', hw).forEach((b) => b.addEventListener('click', () => {
        const hid = b.getAttribute('data-hab-del');
        state.habits = state.habits.filter((x) => x.id !== hid);
        persist(); renderProgress();
      }));
    }

    // Goal Progress bars
    $('#progress-goals-list').innerHTML = state.goals.length ? state.goals.map((g) => {
      const total = g.milestones?.length || 0;
      const done = g.milestones?.filter((m) => m.done).length || 0;
      const pct = total ? Math.round((done / total) * 100) : 0;
      return `
        <div class="bar-row">
          <div class="bar-label"><span>${esc(g.title)}</span><span>${pct}%</span></div>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
        </div>
      `;
    }).join('') : `<div class="empty-state">Create goals in My Future to track them here.</div>`;

    // Personal Milestones Feed
    const milestones = [];
    state.goals.forEach((g) => {
      (g.milestones || []).filter((m) => m.done).forEach((m) => {
        milestones.push({ icon: '🎯', title: m.text, sub: g.title });
      });
    });
    state.journal.filter((j) => j.memory).forEach((j) => {
      milestones.push({ icon: '⭐', title: j.title, sub: `Memory · ${j.date}` });
    });
    $('#progress-milestones').innerHTML = milestones.length ? milestones.map((x) => `
      <div class="ms-feed-item"><span>${x.icon}</span><div><strong>${esc(x.title)}</strong><div class="muted small">${esc(x.sub)}</div></div></div>
    `).join('') : `<div class="empty-state">Complete milestones or star journal memories to build your highlight reel.</div>`;

    // Monthly Reflection
    const mKey = L.currentMonthKey();
    $('#reflection-month-label').textContent = new Date().toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    const ref = state.reflections[mKey] || {};
    $('#ref-wins').value = ref.wins || '';
    $('#ref-lessons').value = ref.lessons || '';
    $('#ref-grateful').value = ref.grateful || '';
    $('#ref-focus').value = ref.focus || '';
    $('#ref-saved-hint').textContent = ref.updatedAt ? `Saved ${ref.updatedAt}` : '';
  }

  /* ==================== G. PERSONALIZATION STUDIO ==================== */
  function openStudioDraft() {
    studioDraft = JSON.parse(JSON.stringify({
      appearance: state.appearance,
      avatarId: state.profile.avatarId,
      avatarDataUrl: state.profile.avatarDataUrl,
      coverPreset: state.profile.coverPreset,
      coverDataUrl: state.profile.coverDataUrl
    }));
    studioDirty = false;
    renderStudio();
  }

  function renderStudio() {
    if (!studioDraft) openStudioDraft();
    const ap = studioDraft.appearance;
    $$('[data-st-world]').forEach((b) => b.classList.toggle('active', b.getAttribute('data-st-world') === ap.world));
    $$('[data-st-mode]').forEach((b) => b.classList.toggle('active', b.getAttribute('data-st-mode') === ap.mode));

    // Collections for selected world
    const cols = L.getThemesByWorld(ap.world);
    const colBox = $('#studio-collections');
    colBox.innerHTML = cols.map((c) => `
      <button type="button" class="col-card ${ap.themeId === c.id ? 'selected' : ''}" data-st-theme="${c.id}">
        <div class="col-swatches">${c.swatch.map((hex) => `<span style="background:${hex}"></span>`).join('')}</div>
        <strong>${c.emoji} ${esc(c.name)}</strong>
        <small>${esc(c.tagline)}</small>
      </button>
    `).join('');
    $$('[data-st-theme]', colBox).forEach((btn) => btn.addEventListener('click', () => {
      const tid = btn.getAttribute('data-st-theme');
      const theme = L.getTheme(tid);
      ap.themeId = tid;
      ap.customBg = '';
      ap.customAccent = '';
      ap.stickers = theme.defaultStickers.map((s) => ({ id: L.uid('stk'), ...s }));
      studioDraft.coverPreset = 'collection';
      studioDraft.coverDataUrl = '';
      studioDirty = true;
      renderStudio();
    }));

    const theme = L.getTheme(ap.themeId);
    $('#st-bg-color').value = ap.customBg || theme.swatch[0];
    $('#st-accent-color').value = ap.customAccent || theme.swatch[1];
    $('#st-card-style').value = ap.cardStyle || 'scrapbook';
    $('#st-font').value = ap.font || 'cozy';
    $('#st-decor-toggle').checked = ap.showDecor !== false;

    // Avatar gallery (show both worlds with current world first)
    const avatars = [...L.AVATARS.filter((a) => a.world === ap.world), ...L.AVATARS.filter((a) => a.world !== ap.world)];
    const avBox = $('#studio-avatar-gallery');
    avBox.innerHTML = avatars.map((a) => `
      <button type="button" class="avatar-opt ${!studioDraft.avatarDataUrl && studioDraft.avatarId === a.id ? 'selected' : ''}" data-st-avatar="${a.id}" style="background:${a.bg}" title="${esc(a.label)}">${a.svg}</button>
    `).join('');
    $$('[data-st-avatar]', avBox).forEach((b) => b.addEventListener('click', () => {
      studioDraft.avatarId = b.getAttribute('data-st-avatar');
      studioDraft.avatarDataUrl = '';
      studioDirty = true;
      renderStudio();
    }));

    // Banner presets
    const bp = $('#studio-banner-presets');
    const presets = L.BANNER_PRESETS[ap.world] || [];
    bp.innerHTML = presets.map((p) => `
      <button type="button" class="banner-opt ${!studioDraft.coverDataUrl && studioDraft.coverPreset === p.id ? 'selected' : ''}" data-st-banner="${p.id}" style="background:${p.css || theme.bannerStyle}">
        <span>${esc(p.label)}</span>
      </button>
    `).join('');
    $$('[data-st-banner]', bp).forEach((b) => b.addEventListener('click', () => {
      studioDraft.coverPreset = b.getAttribute('data-st-banner');
      studioDraft.coverDataUrl = '';
      studioDirty = true;
      renderStudio();
    }));
    $('#st-clear-banner-img').classList.toggle('hidden', !studioDraft.coverDataUrl);

    // Sticker Library
    const stkBox = $('#studio-sticker-library');
    const stkList = L.getStickersByWorld(ap.world);
    stkBox.innerHTML = stkList.map((s) => `
      <button type="button" class="sticker-tile" data-add-stk="${s.key}" title="Add ${esc(s.label)} to cover">
        ${s.svg}<span>${esc(s.label)}</span>
      </button>
    `).join('');
    $$('[data-add-stk]', stkBox).forEach((b) => b.addEventListener('click', () => {
      const key = b.getAttribute('data-add-stk');
      ap.stickers.push({
        id: L.uid('stk'),
        type: key,
        x: 20 + Math.round(Math.random() * 60),
        y: 25 + Math.round(Math.random() * 48),
        size: 56,
        rot: Math.round((Math.random() - 0.5) * 24)
      });
      studioDirty = true;
      renderStudioPreview();
      toast('Sticker added! Click Apply Changes to update header.');
    }));

    renderStudioPreview();
  }

  function renderStudioPreview() {
    const ap = studioDraft.appearance;
    const theme = L.getTheme(ap.themeId);
    const frame = $('#studio-live-preview');
    const isDark = ap.mode === 'dark';

    const bgColor = ap.customBg || (isDark ? (ap.world === 'boy' ? theme.swatch[0] : '#231820') : (ap.world === 'girl' ? theme.swatch[0] : '#eef2f6'));
    const surfaceColor = isDark ? 'rgba(255,255,255,0.08)' : '#ffffff';
    const textColor = isDark ? '#f3f1f5' : '#2c222a';
    const primaryColor = ap.customAccent || theme.swatch[1];

    frame.style.setProperty('--p-bg', bgColor);
    frame.style.setProperty('--p-surface', surfaceColor);
    frame.style.setProperty('--p-text', textColor);
    frame.style.setProperty('--p-primary', primaryColor);
    frame.style.setProperty('--p-primary-ink', '#ffffff');

    const presets = L.BANNER_PRESETS[ap.world] || [];
    const match = presets.find((p) => p.id === studioDraft.coverPreset);
    const coverCss = studioDraft.coverDataUrl
      ? `url("${studioDraft.coverDataUrl}") center/cover`
      : (match && match.css ? match.css : theme.bannerStyle);
    $('#sp-cover').style.background = coverCss;

    $('#sp-stickers').innerHTML = (ap.stickers || []).slice(0, 6).map((s) => `
      <div class="mini-stk" style="left:${s.x}%;top:${s.y}%">${L.getStickerSvg(s.type)}</div>
    `).join('');

    const avEl = $('#sp-avatar');
    if (studioDraft.avatarDataUrl) {
      avEl.innerHTML = `<img src="${studioDraft.avatarDataUrl}" alt="Preview" />`;
    } else {
      const avObj = L.getAvatarObj(studioDraft.avatarId);
      avEl.style.background = avObj.bg;
      avEl.innerHTML = avObj.svg;
    }

    $('#sp-title').textContent = state.profile.name;
    $('#sp-sub').textContent = `${theme.name} · ${isDark ? 'Dark' : 'Light'} · ${ap.cardStyle}`;
    const badge = $('#studio-preview-badge');
    badge.textContent = studioDirty ? 'Unapplied preview' : 'Matches active theme';
    badge.className = `status-pill ${studioDirty ? 'live' : 'demo'}`;
  }

  /* ==================== H. SETTINGS VIEW ==================== */
  function renderSettings() {
    $('#set-name').value = state.profile.name;
    $('#set-handle').value = state.profile.handle;
    $('#set-bio').value = state.profile.bio;
    $$('[data-set-world]').forEach((b) => b.classList.toggle('active', b.getAttribute('data-set-world') === state.appearance.world));
    $$('[data-set-mode]').forEach((b) => b.classList.toggle('active', b.getAttribute('data-set-mode') === state.appearance.mode));
    $('#set-language').value = state.settings.language || 'en';
    $('#priv-blur-journal').checked = Boolean(state.settings.privacy.blurJournal);
    $('#priv-ai-planner').checked = state.settings.privacy.aiReadPlanner !== false;
    $('#priv-ai-journal').checked = state.settings.privacy.aiReadJournal !== false;
    $('#priv-show-streak').checked = state.settings.privacy.showStreak !== false;

    const ml = $('#memories-list');
    if (!state.memories.length) {
      ml.innerHTML = `<div class="empty-state">No saved AI memories yet.</div>`;
    } else {
      ml.innerHTML = state.memories.map((m) => `
        <div class="memory-item">
          <span>${esc(m.text)}</span>
          <button type="button" class="icon-sm del" data-mem-del="${esc(m.id)}" title="Delete memory">×</button>
        </div>
      `).join('');
      $$('[data-mem-del]', ml).forEach((b) => b.addEventListener('click', () => {
        const id = b.getAttribute('data-mem-del');
        state.memories = state.memories.filter((x) => x.id !== id);
        persist(); renderSettings();
      }));
    }
  }

  /* ==================== ONBOARDING ==================== */
  function showOnboarding() {
    obState = {
      step: 1,
      world: state?.appearance?.world || 'girl',
      themeId: state?.appearance?.themeId || 'pink-scrapbook',
      mode: state?.appearance?.mode || 'light',
      name: state?.profile?.name !== 'Friend' ? (state?.profile?.name || '') : '',
      bio: ''
    };
    $('#ob-name').value = obState.name;
    $('#ob-motto').value = obState.bio;
    renderOnboardingStep();
    $('#onboarding-overlay').classList.remove('hidden');
  }

  function renderOnboardingStep() {
    $$('.ob-step').forEach((s) => s.classList.toggle('active', Number(s.getAttribute('data-step')) === obState.step));
    $$('.ob-dot').forEach((d) => d.classList.toggle('active', Number(d.getAttribute('data-step')) === obState.step));
    $$('[data-pick-world]').forEach((b) => b.classList.toggle('selected', b.getAttribute('data-pick-world') === obState.world));
    $$('[data-ob-mode]').forEach((b) => b.classList.toggle('active', b.getAttribute('data-ob-mode') === obState.mode));

    if (obState.step === 3) {
      const list = L.getThemesByWorld(obState.world);
      if (!list.some((t) => t.id === obState.themeId)) obState.themeId = list[0].id;
      const box = $('#ob-collections');
      box.innerHTML = list.map((c) => `
        <button type="button" class="col-card ${obState.themeId === c.id ? 'selected' : ''}" data-ob-col="${c.id}">
          <div class="col-swatches">${c.swatch.map((h) => `<span style="background:${h}"></span>`).join('')}</div>
          <strong>${c.emoji} ${esc(c.name)}</strong>
          <small>${esc(c.tagline)}</small>
        </button>
      `).join('');
      $$('[data-ob-col]', box).forEach((b) => b.addEventListener('click', () => {
        obState.themeId = b.getAttribute('data-ob-col');
        renderOnboardingStep();
      }));
    }
  }

  /* ==================== GLOBAL EVENT BINDINGS ==================== */
  function bindEvents() {
    // Navigation buttons
    $$('[data-nav]').forEach((el) => {
      el.addEventListener('click', () => navigate(el.getAttribute('data-nav')));
    });
    $('#quick-add-btn').addEventListener('click', () => openTaskModal());
    $('#home-new-task-btn').addEventListener('click', () => openTaskModal());
    $('#open-studio-btn').addEventListener('click', () => navigate('studio'));
    $('#hero-edit-btn').addEventListener('click', () => navigate('studio'));
    $('#hero-sticker-btn').addEventListener('click', () => {
      navigate('studio');
      setTimeout(() => $('#studio-sticker-library')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 180);
    });
    $('#hero-avatar').addEventListener('click', () => navigate('studio'));

    // Mode toggle (independent of collection!)
    $('#mode-toggle-btn').addEventListener('click', () => {
      state.appearance.mode = state.appearance.mode === 'dark' ? 'light' : 'dark';
      persist();
      applyAppearance();
      if (activeView === 'studio') openStudioDraft();
      if (activeView === 'settings') renderSettings();
    });

    // Home quote refresh
    $('#refresh-quote-btn').addEventListener('click', () => {
      state.meta.quoteIndex = (state.meta.quoteIndex + 1) % L.QUOTES.length;
      persist();
      $('#daily-quote-text').textContent = L.QUOTES[state.meta.quoteIndex];
    });

    // Quick AI shortcuts from Home
    $$('[data-quick-ai]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const prompt = btn.getAttribute('data-quick-ai');
        navigate('ai');
        setTimeout(() => sendAIMessage(prompt), 120);
      });
    });

    // Quick Journal from Home
    $$('#quick-journal-mood .mood-dot').forEach((btn) => {
      btn.addEventListener('click', () => {
        quickMood = btn.getAttribute('data-mood');
        $$('#quick-journal-mood .mood-dot').forEach((b) => b.classList.toggle('active', b === btn));
      });
    });
    $('#qj-save-btn').addEventListener('click', () => {
      const content = $('#qj-content').value.trim();
      if (!content) { toast('Write a quick thought first!'); return; }
      const title = $('#qj-title').value.trim() || 'Daily Note';
      state.journal.unshift({
        id: L.uid('jrn'),
        title,
        date: L.todayISO(),
        mood: quickMood,
        tags: ['quick-note'],
        memory: $('#qj-memory').checked,
        photoDataUrl: '',
        summary: '',
        content
      });
      state.profile.currentMood = quickMood;
      $('#qj-title').value = '';
      $('#qj-content').value = '';
      $('#qj-memory').checked = false;
      persist();
      renderHero();
      renderHome();
      toast('Saved to My Journal 📓');
    });

    // Journal events
    $('#journal-new-btn').addEventListener('click', clearJournalEditor);
    $('#je-save-btn').addEventListener('click', saveJournalEditor);
    $('#je-delete-btn').addEventListener('click', () => {
      if (!activeJournalId) return;
      state.journal = state.journal.filter((e) => e.id !== activeJournalId);
      persist();
      clearJournalEditor();
      renderJournalCalendar();
      renderHeroStats();
      toast('Entry deleted.');
    });
    $('#je-ai-summary-btn').addEventListener('click', () => {
      const content = $('#je-content').value.trim();
      if (!content) { toast('Write something in your journal first.'); return; }
      const tags = $('#je-tags').value.split(',').map((s) => s.trim()).filter(Boolean);
      const summary = L.summarizeEntryDemo({ content, mood: $('#je-mood').value, tags });
      $('#je-summary-text').textContent = summary;
      $('#je-summary-badge').textContent = L.isLiveAIEnabled(state) ? 'Local Quick Summary' : 'Demo Mode';
      $('#je-summary-box').classList.remove('hidden');
      if (activeJournalId) {
        const e = state.journal.find((x) => x.id === activeJournalId);
        if (e) { e.summary = summary; persist(); }
      }
    });
    $('#je-photo-input').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        journalPhotoData = await L.compressImage(file, 850, 0.78);
        updateJournalPhotoPreview();
        toast('Photo attached!');
      } catch (err) { toast(err.message); }
      e.target.value = '';
    });
    $('#je-remove-photo').addEventListener('click', () => { journalPhotoData = ''; updateJournalPhotoPreview(); });
    $('#journal-search').addEventListener('input', renderJournalList);
    $('#journal-mood-filter').addEventListener('change', renderJournalList);
    $('#journal-memory-only').addEventListener('change', renderJournalList);
    $('#journal-clear-date').addEventListener('click', () => {
      journalDateFilter = '';
      $('#journal-clear-date').classList.add('hidden');
      renderJournalCalendar();
      renderJournalList();
    });
    $('#jcal-prev').addEventListener('click', () => { journalCalDate.setMonth(journalCalDate.getMonth() - 1); renderJournalCalendar(); });
    $('#jcal-next').addEventListener('click', () => { journalCalDate.setMonth(journalCalDate.getMonth() + 1); renderJournalCalendar(); });

    // Planner events
    $$('[data-pview]').forEach((b) => b.addEventListener('click', () => { plannerView = b.getAttribute('data-pview'); renderPlanner(); }));
    $('#planner-add-btn').addEventListener('click', () => openTaskModal());
    $('#planner-prev').addEventListener('click', () => {
      if (plannerView === 'daily') plannerCursor.setDate(plannerCursor.getDate() - 1);
      else if (plannerView === 'weekly') plannerCursor.setDate(plannerCursor.getDate() - 7);
      else plannerCursor.setMonth(plannerCursor.getMonth() - 1);
      renderPlanner();
    });
    $('#planner-next').addEventListener('click', () => {
      if (plannerView === 'daily') plannerCursor.setDate(plannerCursor.getDate() + 1);
      else if (plannerView === 'weekly') plannerCursor.setDate(plannerCursor.getDate() + 7);
      else plannerCursor.setMonth(plannerCursor.getMonth() + 1);
      renderPlanner();
    });
    $('#planner-today-btn').addEventListener('click', () => { plannerCursor = new Date(); renderPlanner(); });
    $('#planner-search').addEventListener('input', renderPlanner);
    $('#planner-cat-filter').addEventListener('change', renderPlanner);
    $('#planner-status-filter').addEventListener('change', renderPlanner);

    // Future events
    $$('[data-fview]').forEach((b) => b.addEventListener('click', () => { futureView = b.getAttribute('data-fview'); renderFuture(); }));
    $('#future-add-btn').addEventListener('click', () => futureView === 'goals' ? openGoalModal() : openVisionModal());
    $$('[data-gcat]').forEach((b) => b.addEventListener('click', () => { goalCatFilter = b.getAttribute('data-gcat'); renderGoals(); }));

    // AI events
    $('#ai-personality').addEventListener('change', (e) => {
      state.aiConfig.personality = e.target.value;
      persist();
      toast(`Personality set to ${L.PERSONALITIES[e.target.value]?.name || e.target.value}`);
    });
    $$('[data-ai-prompt]').forEach((b) => b.addEventListener('click', () => sendAIMessage(b.getAttribute('data-ai-prompt'))));
    $('#ai-chat-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const inp = $('#ai-input');
      const val = inp.value;
      inp.value = '';
      sendAIMessage(val);
    });
    $('#ai-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        $('#ai-chat-form').requestSubmit();
      }
    });
    $('#ai-clear-chat').addEventListener('click', () => {
      state.chat = [];
      persist(); renderAI();
    });
    $('#ai-config-btn').addEventListener('click', openAIConfigModal);
    $('#ai-banner-setup').addEventListener('click', openAIConfigModal);

    // Progress events
    $('#add-habit-btn').addEventListener('click', () => {
      openModal({
        title: 'Add Daily Habit',
        confirmLabel: 'Add Habit',
        bodyHtml: `
          <div class="form-stack">
            <label>Habit Name <input id="m-hab-name" class="field" placeholder="e.g. Evening stretch" /></label>
            <label>Emoji <input id="m-hab-emoji" class="field" value="✨" maxlength="4" /></label>
          </div>
        `,
        onConfirm: () => {
          const name = $('#m-hab-name').value.trim();
          if (!name) return false;
          state.habits.push({ id: L.uid('hab'), name, emoji: $('#m-hab-emoji').value.trim() || '✨', checks: {} });
          persist(); renderProgress();
        }
      });
    });
    $('#ref-save-btn').addEventListener('click', () => {
      const mKey = L.currentMonthKey();
      state.reflections[mKey] = {
        wins: $('#ref-wins').value.trim(),
        lessons: $('#ref-lessons').value.trim(),
        grateful: $('#ref-grateful').value.trim(),
        focus: $('#ref-focus').value.trim(),
        updatedAt: new Date().toLocaleDateString()
      };
      persist();
      $('#ref-saved-hint').textContent = `Saved ${state.reflections[mKey].updatedAt}`;
      toast('Monthly reflection saved!');
    });

    // Studio events
    $$('[data-st-world]').forEach((b) => b.addEventListener('click', () => {
      const w = b.getAttribute('data-st-world');
      if (studioDraft.appearance.world === w) return;
      const defTheme = L.getThemesByWorld(w)[0];
      studioDraft.appearance.world = w;
      studioDraft.appearance.themeId = defTheme.id;
      studioDraft.appearance.mode = w === 'boy' ? 'dark' : 'light';
      studioDraft.appearance.customBg = '';
      studioDraft.appearance.customAccent = '';
      studioDraft.appearance.stickers = defTheme.defaultStickers.map((s) => ({ id: L.uid('stk'), ...s }));
      studioDraft.avatarId = w === 'boy' ? 'boy-astro' : 'girl-bunny';
      studioDraft.coverPreset = 'collection';
      studioDraft.coverDataUrl = '';
      studioDirty = true;
      renderStudio();
    }));
    $$('[data-st-mode]').forEach((b) => b.addEventListener('click', () => {
      studioDraft.appearance.mode = b.getAttribute('data-st-mode');
      studioDirty = true;
      renderStudio();
    }));
    $('#st-bg-color').addEventListener('input', (e) => { studioDraft.appearance.customBg = e.target.value; studioDirty = true; renderStudioPreview(); });
    $('#st-accent-color').addEventListener('input', (e) => { studioDraft.appearance.customAccent = e.target.value; studioDirty = true; renderStudioPreview(); });
    $('#st-clear-custom-colors').addEventListener('click', () => {
      studioDraft.appearance.customBg = '';
      studioDraft.appearance.customAccent = '';
      studioDirty = true;
      renderStudio();
    });
    $('#st-card-style').addEventListener('change', (e) => { studioDraft.appearance.cardStyle = e.target.value; studioDirty = true; renderStudioPreview(); });
    $('#st-font').addEventListener('change', (e) => { studioDraft.appearance.font = e.target.value; studioDirty = true; renderStudioPreview(); });
    $('#st-decor-toggle').addEventListener('change', (e) => { studioDraft.appearance.showDecor = e.target.checked; studioDirty = true; renderStudioPreview(); });

    $('#st-avatar-upload').addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      try { studioDraft.avatarDataUrl = await L.compressImage(f, 360, 0.82); studioDirty = true; renderStudioPreview(); toast('Avatar ready — click Apply!'); }
      catch (err) { toast(err.message); }
      e.target.value = '';
    });
    $('#st-banner-upload').addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      try { studioDraft.coverDataUrl = await L.compressImage(f, 1100, 0.78); studioDirty = true; renderStudio(); toast('Cover ready — click Apply!'); }
      catch (err) { toast(err.message); }
      e.target.value = '';
    });
    $('#st-clear-banner-img').addEventListener('click', () => { studioDraft.coverDataUrl = ''; studioDirty = true; renderStudio(); });
    $('#st-reset-stickers').addEventListener('click', () => {
      const theme = L.getTheme(studioDraft.appearance.themeId);
      studioDraft.appearance.stickers = theme.defaultStickers.map((s) => ({ id: L.uid('stk'), ...s }));
      studioDirty = true;
      renderStudioPreview();
    });
    $('#st-clear-stickers').addEventListener('click', () => { studioDraft.appearance.stickers = []; studioDirty = true; renderStudioPreview(); });
    $('#studio-reset-btn').addEventListener('click', () => {
      studioDraft.appearance.customBg = '';
      studioDraft.appearance.customAccent = '';
      studioDirty = true;
      renderStudio();
    });
    $('#studio-discard-btn').addEventListener('click', () => { openStudioDraft(); toast('Preview reset to active theme.'); });
    $('#studio-apply-btn').addEventListener('click', () => {
      state.appearance = JSON.parse(JSON.stringify(studioDraft.appearance));
      state.profile.avatarId = studioDraft.avatarId;
      state.profile.avatarDataUrl = studioDraft.avatarDataUrl;
      state.profile.coverPreset = studioDraft.coverPreset;
      state.profile.coverDataUrl = studioDraft.coverDataUrl;
      studioDirty = false;
      persist();
      applyAppearance();
      renderStudioPreview();
      toast('Theme & personalization applied across LIFEOS AI ✨');
    });

    // Settings events
    $('#set-save-profile').addEventListener('click', () => {
      state.profile.name = $('#set-name').value.trim() || 'Friend';
      state.profile.handle = $('#set-handle').value.trim() || '@lifeos';
      state.profile.bio = $('#set-bio').value.trim();
      persist();
      renderHero();
      toast('Profile updated!');
    });
    $$('[data-set-world]').forEach((b) => b.addEventListener('click', () => {
      const w = b.getAttribute('data-set-world');
      if (state.appearance.world === w) return;
      const theme = L.getThemesByWorld(w)[0];
      state.appearance.world = w;
      state.appearance.themeId = theme.id;
      state.appearance.mode = w === 'boy' ? 'dark' : 'light';
      state.appearance.customBg = '';
      state.appearance.customAccent = '';
      state.appearance.stickers = theme.defaultStickers.map((s) => ({ id: L.uid('stk'), ...s }));
      state.profile.avatarId = w === 'boy' ? 'boy-astro' : 'girl-bunny';
      state.profile.coverPreset = 'collection';
      persist();
      applyAppearance();
      renderSettings();
      toast(`Switched to ${w === 'boy' ? 'For Boy' : 'For Girl'} aesthetic!`);
    }));
    $$('[data-set-mode]').forEach((b) => b.addEventListener('click', () => {
      state.appearance.mode = b.getAttribute('data-set-mode');
      persist();
      applyAppearance();
      renderSettings();
    }));
    $('#set-language').addEventListener('change', (e) => {
      state.settings.language = e.target.value;
      persist();
      applyAppearance();
      toast('Language updated.');
    });
    $('#priv-blur-journal').addEventListener('change', (e) => { state.settings.privacy.blurJournal = e.target.checked; persist(); });
    $('#priv-ai-planner').addEventListener('change', (e) => { state.settings.privacy.aiReadPlanner = e.target.checked; persist(); });
    $('#priv-ai-journal').addEventListener('change', (e) => { state.settings.privacy.aiReadJournal = e.target.checked; persist(); });
    $('#priv-show-streak').addEventListener('change', (e) => { state.settings.privacy.showStreak = e.target.checked; persist(); renderHero(); });

    $('#mem-add-btn').addEventListener('click', () => {
      const txt = $('#mem-input').value.trim();
      if (!txt) return;
      state.memories.unshift({ id: L.uid('mem'), text: txt, date: L.todayISO() });
      $('#mem-input').value = '';
      persist(); renderSettings();
      toast('Memory saved.');
    });

    $('#export-data-btn').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `lifeos-ai-backup-${L.todayISO()}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast('JSON backup downloaded!');
    });
    $('#import-data-input').addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (!parsed || !parsed.profile || !parsed.appearance) throw new Error('Invalid LIFEOS backup file.');
          state = parsed;
          persist();
          applyAppearance();
          navigate(activeView);
          toast('Backup imported successfully!');
        } catch (err) { toast(err.message); }
      };
      reader.readAsText(f);
      e.target.value = '';
    });
    $('#replay-onboarding-btn').addEventListener('click', showOnboarding);
    $('#delete-all-btn').addEventListener('click', () => {
      openModal({
        title: 'Delete All Local Data?',
        danger: true,
        confirmLabel: 'Yes, Delete Everything',
        bodyHtml: `<p>This permanently clears your journal, tasks, goals, habits, vision board, memories, and custom theme from this browser. Export a backup first if you want to keep a copy.</p>`,
        onConfirm: () => {
          localStorage.removeItem(L.STORAGE_KEY);
          state = L.createEmptyState({ onboarded: false });
          activeJournalId = null;
          applyAppearance();
          showOnboarding();
          toast('All local data cleared.');
        }
      });
    });

    // Modal close
    $('#modal-close-btn').addEventListener('click', closeModal);
    $('#modal-overlay').addEventListener('click', (e) => { if (e.target.id === 'modal-overlay') closeModal(); });

    // Onboarding events
    $$('[data-ob-next]').forEach((b) => b.addEventListener('click', () => {
      if (obState.step === 1) {
        obState.name = $('#ob-name').value.trim() || 'Friend';
        obState.bio = $('#ob-motto').value.trim();
      }
      obState.step = Number(b.getAttribute('data-ob-next'));
      renderOnboardingStep();
    }));
    $$('[data-ob-back]').forEach((b) => b.addEventListener('click', () => {
      obState.step = Number(b.getAttribute('data-ob-back'));
      renderOnboardingStep();
    }));
    $$('[data-pick-world]').forEach((b) => b.addEventListener('click', () => {
      obState.world = b.getAttribute('data-pick-world');
      obState.mode = obState.world === 'boy' ? 'dark' : 'light';
      obState.themeId = L.getThemesByWorld(obState.world)[0].id;
      renderOnboardingStep();
    }));
    $$('[data-ob-mode]').forEach((b) => b.addEventListener('click', () => {
      obState.mode = b.getAttribute('data-ob-mode');
      renderOnboardingStep();
    }));
    $$('input[name="ob-seed"]').forEach((r) => r.addEventListener('change', () => {
      $$('.starter-card').forEach((c) => c.classList.toggle('selected', c.querySelector('input').checked));
    }));
    $('#ob-finish-btn').addEventListener('click', () => {
      const seedMode = $('input[name="ob-seed"]:checked')?.value || 'sample';
      const opts = {
        onboarded: true,
        world: obState.world,
        themeId: obState.themeId,
        mode: obState.mode,
        name: obState.name || 'Friend',
        bio: obState.bio || undefined
      };
      state = seedMode === 'sample' ? L.createSampleState(opts) : L.createEmptyState(opts);
      persist();
      $('#onboarding-overlay').classList.add('hidden');
      activeJournalId = null;
      applyAppearance();
      navigate('home');
      toast(`Welcome to LIFEOS AI, ${state.profile.name}!`);
    });
  }

  /* ==================== INIT ==================== */
  function init() {
    state = L.loadState();
    if (!state) {
      state = L.createSampleState({ onboarded: false, world: 'girl', themeId: 'pink-scrapbook', mode: 'light', name: 'Friend' });
    }
    bindEvents();
    applyAppearance();
    renderHome();
    if (!state.onboarded) {
      showOnboarding();
    }
    setInterval(updateClock, 30000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
