/* LIFEOS AI — Context-Aware AI Engine (Honest Demo Mode + Safe Backend Proxy Hook) */
window.LifeOS = window.LifeOS || {};

window.LifeOS.PERSONALITIES = {
  warm: { name: 'Warm Coach', tone: 'gentle, encouraging, cozy' },
  strategist: { name: 'Focused Strategist', tone: 'crisp, structured, direct' },
  bestie: { name: 'Creative Bestie', tone: 'upbeat, playful, imaginative' },
  mentor: { name: 'Calm Mentor', tone: 'thoughtful, grounded, reflective' }
};

window.LifeOS.buildContextSnapshot = function (state) {
  const priv = state.settings.privacy || {};
  const today = window.LifeOS.todayISO();
  const includePlanner = priv.aiReadPlanner !== false;
  const includeJournal = priv.aiReadJournal !== false;

  const openTasks = includePlanner
    ? state.tasks.filter((t) => !t.done).sort((a, b) => {
        const rank = { high: 0, medium: 1, low: 2 };
        return (rank[a.priority] ?? 2) - (rank[b.priority] ?? 2) || (a.date || '').localeCompare(b.date || '');
      })
    : [];

  const todayTasks = includePlanner ? state.tasks.filter((t) => t.date === today) : [];
  const completedCount = includePlanner ? state.tasks.filter((t) => t.done).length : 0;

  const recentEntries = includeJournal
    ? [...state.journal].sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 5)
    : [];

  const activeGoals = includePlanner
    ? state.goals.map((g) => {
        const total = g.milestones?.length || 0;
        const done = g.milestones?.filter((m) => m.done).length || 0;
        return {
          title: g.title,
          category: g.category,
          targetDate: g.targetDate,
          pct: total ? Math.round((done / total) * 100) : 0,
          nextStep: g.milestones?.find((m) => !m.done)?.text || 'All milestones complete!'
        };
      })
    : [];

  return {
    name: state.profile.name,
    today,
    language: state.settings.language || 'en',
    personality: state.aiConfig.personality || 'warm',
    includePlanner,
    includeJournal,
    todayTasks,
    openTasks,
    completedCount,
    totalTasks: state.tasks.length,
    recentEntries,
    activeGoals,
    habits: state.habits,
    memories: state.memories
  };
};

window.LifeOS.isLiveAIEnabled = function (state) {
  return Boolean(state.aiConfig && state.aiConfig.endpointUrl && /^https?:\/\//i.test(state.aiConfig.endpointUrl.trim()));
};

window.LifeOS.summarizeEntryDemo = function (entry) {
  const raw = (entry.content || '').trim();
  if (!raw) return 'Write a few sentences first so I can summarize your entry.';
  const sentences = raw.split(/(?<=[.!?])\s+/).filter(Boolean);
  const moodInfo = window.LifeOS.MOOD_MAP[entry.mood] || { emoji: '✨', label: 'Reflective' };
  const lead = sentences[0] || raw.slice(0, 140);
  const closing = sentences.length > 1 ? sentences[sentences.length - 1] : '';
  const tags = (entry.tags || []).length ? ` Themes: ${(entry.tags || []).join(', ')}.` : '';
  return `${moodInfo.emoji} Mood: ${moodInfo.label}. Core reflection: ${lead}${closing && closing !== lead ? ' Takeaway: ' + closing : ''}${tags}`;
};

window.LifeOS.breakdownGoalDemo = function (goal) {
  const cat = (goal.category || 'Life').toLowerCase();
  const title = goal.title || 'this goal';
  if (cat.includes('education') || cat.includes('study')) {
    return [
      `Outline the core chapters or skills needed for "${title}"`,
      'Block 4 focused 30-minute study sessions on the weekly planner',
      'Create summary notes or flashcards after each session',
      'Complete a realistic practice check or mock test'
    ];
  }
  if (cat.includes('financial') || cat.includes('money')) {
    return [
      `Set the exact target number and deadline for "${title}"`,
      'Audit recurring expenses and identify 1–2 easy savings wins',
      'Schedule an automatic weekly savings transfer',
      'Review progress on the 1st of every month'
    ];
  }
  if (cat.includes('health')) {
    return [
      `Pick one realistic baseline habit for "${title}"`,
      'Prepare your environment (gear, schedule, reminders)',
      'Track completion 4+ days per week inside the Habit Tracker',
      'Reflect after 3 weeks and gently increase difficulty'
    ];
  }
  if (cat.includes('travel')) {
    return [
      `Research best timing, documents, and budget for "${title}"`,
      'Save 3 inspiring places and activities on your Vision Board',
      'Set a monthly savings milestone and track key booking dates',
      'Draft a flexible day-by-day route and packing checklist'
    ];
  }
  return [
    `Clarify what "done" looks like for "${title}" in 2 sentences`,
    'Schedule a 45-minute kickoff block this week',
    'Complete the first small visible milestone before Friday',
    'Review progress, remove friction, and lock in next week’s step'
  ];
};

window.LifeOS.generateDemoReply = function (userText, state) {
  const q = userText.toLowerCase();
  const ctx = window.LifeOS.buildContextSnapshot(state);
  const p = ctx.personality;

  const opener = {
    warm: `I'm glad you checked in, ${ctx.name}! `,
    strategist: `Here is your focused readout, ${ctx.name}: `,
    bestie: `Ooh, let's organize this together, ${ctx.name}! ✨ `,
    mentor: `Take a steady breath, ${ctx.name}. Let's look at the signal in your data. `
  }[p] || `Hi ${ctx.name}! `;

  if (q.startsWith('remember ') || q.includes('remember that ')) {
    const fact = userText.replace(/^(please\s+)?remember(\s+that)?\s*/i, '').trim().replace(/[.]+$/, '');
    if (fact.length >= 3) {
      return {
        text: `${opener}Got it — click below to approve saving this to your long-term memory:\n\n• "${fact}"`,
        actions: [{ type: 'memory', label: '🧠 Save to Memory', payload: { text: fact } }]
      };
    }
  }

  if (q.includes('plan') || q.includes('schedule') || q.includes('today')) {
    if (!ctx.includePlanner) {
      return {
        text: `${opener}Planner access is currently turned off in Settings → Privacy. Turn on "Allow AI Companion to read tasks & goals" if you want me to arrange your actual schedule.`,
        actions: []
      };
    }
    const items = ctx.openTasks.slice(0, 4);
    if (!items.length) {
      return {
        text: `${opener}Your pending list looks super clear! Want to add one small meaningful focus block for today?`,
        actions: [{ type: 'task', label: '+ Add 45m Focus Session', payload: { title: 'Deep focus session on top dream', time: '10:00', priority: 'high', category: 'Work' } }]
      };
    }
    const slots = ['09:30 – 10:30', '11:00 – 11:45', '15:00 – 15:45', '19:30 – 20:00'];
    const planLines = items.map((t, i) => `• **${slots[i] || 'Flexible'}** — ${t.title} _(${t.priority} · ${t.category})_`);
    return {
      text: `${opener}Here is a calm, realistic flow for today built from your open tasks:\n\n${planLines.join('\n')}\n\nBuffer tip: leave 15 minutes between blocks to stretch, hydrate, and reset.`,
      actions: [{ type: 'task', label: '+ Add 15m Midday Reset', payload: { title: 'Midday reset: water & short walk', time: '13:30', priority: 'low', category: 'Health' } }]
    };
  }

  if (q.includes('priorit') || q.includes('first') || q.includes('focus')) {
    if (!ctx.openTasks.length) {
      return { text: `${opener}You have zero open tasks right now — awesome time to dream up your next goal or enjoy a rest day!`, actions: [] };
    }
    const top3 = ctx.openTasks.slice(0, 3);
    const list = top3.map((t, i) => `${i + 1}. **${t.title}** (${t.priority} priority · due ${t.date})`).join('\n');
    return {
      text: `${opener}Based on priority level and due dates, tackle these top ${top3.length} first:\n\n${list}\n\nEverything else can wait until item #1 is crossed off.`,
      actions: []
    };
  }

  if (q.includes('journal') || q.includes('diary') || q.includes('mood') || q.includes('summar')) {
    if (!ctx.includeJournal) {
      return {
        text: `${opener}Journal access is turned off in Settings → Privacy. I respect that completely — enable it anytime if you'd like summaries and mood trends.`,
        actions: []
      };
    }
    if (!ctx.recentEntries.length) {
      return { text: `${opener}You don't have any journal entries yet. Try writing a 2-line note on the Home page or in My Journal!`, actions: [] };
    }
    const moods = {};
    ctx.recentEntries.forEach((e) => { moods[e.mood] = (moods[e.mood] || 0) + 1; });
    const topMood = Object.entries(moods).sort((a, b) => b[1] - a[1])[0]?.[0] || 'calm';
    const latest = ctx.recentEntries[0];
    const moodInfo = window.LifeOS.MOOD_MAP[topMood] || { emoji: '✨', label: topMood };
    return {
      text: `${opener}Looking across your last ${ctx.recentEntries.length} journal entries:\n\n• **Dominant mood:** ${moodInfo.emoji} ${moodInfo.label}\n• **Latest entry (${latest.date}):** "${latest.title}"\n• **Quick summary:** ${window.LifeOS.summarizeEntryDemo(latest)}`,
      actions: [{ type: 'memory', label: '🧠 Save mood insight', payload: { text: `Recent dominant journal mood was ${moodInfo.label} (as of ${ctx.today}).` } }]
    };
  }

  if (q.includes('goal') || q.includes('break down') || q.includes('milestone') || q.includes('step')) {
    const active = ctx.activeGoals[0];
    if (!active) {
      return {
        text: `${opener}Add a goal inside **My Future** and I'll happily split it into small, realistic milestones.`,
        actions: []
      };
    }
    const steps = window.LifeOS.breakdownGoalDemo({ title: active.title, category: active.category });
    return {
      text: `${opener}Let's break down **"${active.title}"** (currently ${active.pct}% complete):\n\n${steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}\n\nNext existing milestone: _${active.nextStep}_`,
      actions: [{ type: 'task', label: `+ Schedule: ${steps[0].slice(0, 26)}...`, payload: { title: steps[1] || steps[0], time: '16:00', priority: 'medium', category: 'Study' } }]
    };
  }

  if (q.includes('reflect') || q.includes('progress') || q.includes('week') || q.includes('done')) {
    const pct = ctx.totalTasks ? Math.round((ctx.completedCount / ctx.totalTasks) * 100) : 0;
    const memNote = ctx.memories.length ? `\n• **Remembered context:** ${ctx.memories[0].text}` : '';
    return {
      text: `${opener}Here is your gentle progress snapshot:\n\n• **Completed tasks:** ${ctx.completedCount}/${ctx.totalTasks} (${pct}%)\n• **Active goals:** ${ctx.activeGoals.length}\n• **Tracked habits:** ${ctx.habits.length}${memNote}\n\nWhat's one small win from the last 24 hours you want to keep repeating?`,
      actions: [{ type: 'task', label: '+ Add 5m gratitude check-in', payload: { title: 'Write 3 things I am grateful for today', time: '21:30', priority: 'low', category: 'Personal' } }]
    };
  }

  const memBit = ctx.memories.length ? ` Keeping in mind: _"${ctx.memories[0].text}"_.` : '';
  return {
    text: `${opener}I hear you! You currently have **${ctx.openTasks.length} pending tasks** and **${ctx.activeGoals.length} active goals**.${memBit}\n\nTry asking me to:\n• "Plan my day realistically"\n• "Prioritize my pending tasks"\n• "Summarize my journal"\n• "Break down my active goal"\n• "Remember that I prefer studying at night"`,
    actions: []
  };
};

// Lightweight client-side throttle (min 800ms between live requests)
let lastLiveCall = 0;

window.LifeOS.askAI = async function (userText, state) {
  const ctx = window.LifeOS.buildContextSnapshot(state);
  if (window.LifeOS.isLiveAIEnabled(state)) {
    const now = Date.now();
    if (now - lastLiveCall < 800) {
      throw new Error('Please wait a moment before sending another message.');
    }
    lastLiveCall = now;

    const url = state.aiConfig.endpointUrl.trim();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25000);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: userText,
          personality: ctx.personality,
          language: ctx.language,
          model: state.aiConfig.modelHint || undefined,
          context: {
            name: ctx.name,
            today: ctx.today,
            openTasks: ctx.openTasks.slice(0, 12).map((t) => ({ title: t.title, date: t.date, priority: t.priority, category: t.category })),
            goals: ctx.activeGoals.slice(0, 8),
            recentJournal: ctx.recentEntries.map((e) => ({ date: e.date, title: e.title, mood: e.mood, summary: e.content.slice(0, 260) })),
            memories: ctx.memories.slice(0, 12).map((m) => m.text)
          }
        })
      });
      clearTimeout(timer);
      if (!res.ok) {
        let detail = `HTTP ${res.status}`;
        try {
          const errJson = await res.json();
          if (errJson.error) detail = errJson.error;
        } catch (_) {}
        throw new Error(detail);
      }
      const data = await res.json();
      return {
        mode: 'live',
        text: data.reply || data.text || 'Received empty reply from backend endpoint.',
        actions: Array.isArray(data.actions) ? data.actions : []
      };
    } catch (err) {
      clearTimeout(timer);
      if (err.name === 'AbortError') {
        throw new Error('Request timed out. Check your backend proxy and try again.');
      }
      throw err;
    }
  }
  const demo = window.LifeOS.generateDemoReply(userText, state);
  return { mode: 'demo', ...demo };
};
