/* LIFEOS AI — Data Models, Persistence & Sample Seed Content */
window.LifeOS = window.LifeOS || {};

window.LifeOS.STORAGE_KEY = 'lifeos_ai_state_v1';

window.LifeOS.QUOTES = [
  'Small gentle steps build extraordinary chapters.',
  'Design your days like a story you love rereading.',
  'Consistency beats intensity on every ordinary Tuesday.',
  'Quiet progress is still progress — keep writing your page.',
  'Your future self is cheering for the habits you start today.',
  'Clarity comes from planning, peace comes from letting go.',
  'Collect meaningful moments, not endless pressure.',
  'Focus on what moves the needle and enjoy the view along the way.'
];

window.LifeOS.MOOD_MAP = {
  happy: { emoji: '😊', label: 'Happy' },
  calm: { emoji: '😌', label: 'Calm' },
  inspired: { emoji: '✨', label: 'Inspired' },
  focused: { emoji: '🎯', label: 'Focused' },
  tired: { emoji: '😴', label: 'Tired' },
  grateful: { emoji: '🌸', label: 'Grateful' },
  stressed: { emoji: '💭', label: 'Reflective' }
};

window.LifeOS.uid = function (prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
};

window.LifeOS.todayISO = function () {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

window.LifeOS.offsetDateISO = function (days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

window.LifeOS.currentMonthKey = function () {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

window.LifeOS.escapeHtml = function (str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
};

window.LifeOS.createEmptyState = function (options = {}) {
  const world = options.world === 'boy' ? 'boy' : 'girl';
  const themeId = options.themeId || (world === 'boy' ? 'midnight' : 'pink-scrapbook');
  const theme = window.LifeOS.getTheme(themeId);
  const mode = options.mode || (world === 'boy' ? 'dark' : 'light');
  const name = (options.name || 'Friend').trim();
  const handle = '@' + (name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 14) || 'lifeos');

  return {
    onboarded: Boolean(options.onboarded),
    profile: {
      name,
      handle,
      bio: options.bio || (world === 'boy'
        ? 'Tracking focused days, ideas, projects, and long-term milestones.'
        : 'Crafting a calm, cozy, creative life one scrapbook page at a time.'),
      avatarId: world === 'boy' ? 'boy-astro' : 'girl-bunny',
      avatarDataUrl: '',
      coverPreset: 'collection',
      coverDataUrl: '',
      currentMood: 'inspired'
    },
    appearance: {
      world,
      themeId: theme.id,
      mode,
      customBg: '',
      customAccent: '',
      cardStyle: world === 'boy' ? 'minimal' : 'scrapbook',
      font: world === 'boy' ? 'modern' : 'cozy',
      showDecor: true,
      stickers: theme.defaultStickers.map((s) => ({ id: window.LifeOS.uid('stk'), ...s }))
    },
    settings: {
      language: 'en',
      privacy: {
        blurJournal: false,
        aiReadPlanner: true,
        aiReadJournal: true,
        showStreak: true
      }
    },
    aiConfig: {
      endpointUrl: '',
      modelHint: '',
      personality: world === 'boy' ? 'strategist' : 'warm'
    },
    tasks: [],
    journal: [],
    goals: [],
    visionBoard: [],
    habits: [],
    memories: [],
    reflections: {},
    chat: [],
    meta: {
      quoteIndex: 0
    }
  };
};

window.LifeOS.createSampleState = function (options = {}) {
  const s = window.LifeOS.createEmptyState(options);
  const t = window.LifeOS.todayISO();
  const d = window.LifeOS.offsetDateISO;
  const isBoy = s.appearance.world === 'boy';

  s.tasks = [
    {
      id: window.LifeOS.uid('tsk'),
      title: isBoy ? 'Deep work block — plan weekly sprint' : 'Morning tea & review top 3 priorities',
      type: 'event',
      date: t,
      time: '09:00',
      priority: 'high',
      category: 'Work',
      done: true,
      reminder: true
    },
    {
      id: window.LifeOS.uid('tsk'),
      title: isBoy ? 'Finish study notes & practice session' : 'Complete language study chapter & flashcards',
      type: 'task',
      date: t,
      time: '11:30',
      priority: 'high',
      category: 'Study',
      done: false,
      reminder: true
    },
    {
      id: window.LifeOS.uid('tsk'),
      title: isBoy ? 'Strength training & mobility walk' : 'Evening stretch & 25-min walk outside',
      type: 'task',
      date: t,
      time: '17:30',
      priority: 'medium',
      category: 'Health',
      done: false,
      reminder: false
    },
    {
      id: window.LifeOS.uid('tsk'),
      title: 'Sketch ideas for creative side project',
      type: 'task',
      date: t,
      time: '20:00',
      priority: 'low',
      category: 'Creative',
      done: false,
      reminder: false
    },
    {
      id: window.LifeOS.uid('tsk'),
      title: 'Monthly budget check-in',
      type: 'reminder',
      date: d(1),
      time: '18:00',
      priority: 'medium',
      category: 'Finance',
      done: false,
      reminder: true
    },
    {
      id: window.LifeOS.uid('tsk'),
      title: 'Coffee catch-up & brainstorm session',
      type: 'event',
      date: d(2),
      time: '15:00',
      priority: 'low',
      category: 'Personal',
      done: false,
      reminder: true
    },
    {
      id: window.LifeOS.uid('tsk'),
      title: 'Read 20 pages before sleep',
      type: 'task',
      date: d(-1),
      time: '22:00',
      priority: 'low',
      category: 'Personal',
      done: true,
      reminder: false
    },
    {
      id: window.LifeOS.uid('tsk'),
      title: 'Organize desk & digital bookmarks',
      type: 'task',
      date: d(-2),
      time: '16:00',
      priority: 'medium',
      category: 'Work',
      done: true,
      reminder: false
    },
    {
      id: window.LifeOS.uid('tsk'),
      title: 'Weekly grocery reset & meal prep',
      type: 'task',
      date: d(-3),
      time: '14:00',
      priority: 'medium',
      category: 'Health',
      done: true,
      reminder: false
    },
    {
      id: window.LifeOS.uid('tsk'),
      title: 'Review goal milestones for this quarter',
      type: 'event',
      date: d(4),
      time: '10:30',
      priority: 'high',
      category: 'Personal',
      done: false,
      reminder: true
    }
  ];

  s.journal = [
    {
      id: window.LifeOS.uid('jrn'),
      title: 'Fresh start & calm focus',
      date: t,
      mood: 'inspired',
      tags: ['fresh-start', 'focus', 'gratitude'],
      memory: true,
      photoDataUrl: '',
      summary: '',
      content: 'Opened LIFEOS AI today to map out the week with a clearer head. I realized how much calmer everything feels when tasks live on paper instead of circling in my mind. Small steady steps feel way better than rushing everything at once.'
    },
    {
      id: window.LifeOS.uid('jrn'),
      title: 'Quiet evening & small wins',
      date: d(-1),
      mood: 'calm',
      tags: ['evening', 'reading', 'wins'],
      memory: false,
      photoDataUrl: '',
      summary: '',
      content: 'Finished two tricky tasks I kept putting off, made a warm drink, and read twenty pages without checking my phone. Keeping tomorrow simple: one main goal, one study session, and a short walk.'
    },
    {
      id: window.LifeOS.uid('jrn'),
      title: 'Planning the next big milestone',
      date: d(-3),
      mood: 'focused',
      tags: ['goals', 'future', 'planning'],
      memory: true,
      photoDataUrl: '',
      summary: '',
      content: 'Sketched a realistic roadmap for the next six months. Breaking big dreams into tiny weekly habits makes them feel achievable instead of intimidating.'
    }
  ];

  s.goals = [
    {
      id: window.LifeOS.uid('gol'),
      title: isBoy ? 'Build & ship a standout portfolio project' : 'Launch a creative personal project',
      description: 'Plan, build, polish, and share a meaningful project I am proud to show.',
      category: 'Career',
      targetDate: d(90),
      imageUrl: '',
      sticker: isBoy ? 'code' : 'sparkle',
      milestones: [
        { id: window.LifeOS.uid('ms'), text: 'Define core concept and visual moodboard', done: true },
        { id: window.LifeOS.uid('ms'), text: 'Create working first prototype', done: true },
        { id: window.LifeOS.uid('ms'), text: 'Polish UI details & gather feedback', done: false },
        { id: window.LifeOS.uid('ms'), text: 'Publish and write short case study', done: false }
      ]
    },
    {
      id: window.LifeOS.uid('gol'),
      title: 'Reach next language milestone',
      description: 'Build a daily listening, reading, and speaking habit without burnout.',
      category: 'Education',
      targetDate: d(120),
      imageUrl: '',
      sticker: isBoy ? 'compass' : 'diary',
      milestones: [
        { id: window.LifeOS.uid('ms'), text: 'Set up 25-minute daily review ritual', done: true },
        { id: window.LifeOS.uid('ms'), text: 'Complete 300 contextual flashcards', done: false },
        { id: window.LifeOS.uid('ms'), text: 'Pass a full timed practice test', done: false }
      ]
    },
    {
      id: window.LifeOS.uid('gol'),
      title: 'Save a 3-month adventure & study fund',
      description: 'Automate small weekly transfers and track monthly spending thoughtfully.',
      category: 'Financial',
      targetDate: d(180),
      imageUrl: '',
      sticker: isBoy ? 'mountain' : 'milk',
      milestones: [
        { id: window.LifeOS.uid('ms'), text: 'Calculate realistic monthly target', done: true },
        { id: window.LifeOS.uid('ms'), text: 'Reach 50% savings milestone', done: false },
        { id: window.LifeOS.uid('ms'), text: 'Hit full fund target', done: false }
      ]
    }
  ];

  s.visionBoard = [
    {
      id: window.LifeOS.uid('vis'),
      title: 'Slow, Intentional Mornings',
      caption: 'Wake up calmly, journal for 5 minutes, and step into the day focused.',
      category: 'Life',
      sticker: isBoy ? 'compass' : 'coffee',
      imageUrl: ''
    },
    {
      id: window.LifeOS.uid('vis'),
      title: 'Explore New Horizons',
      caption: 'Travel to a city on my wishlist with a notebook full of stories.',
      category: 'Travel',
      sticker: isBoy ? 'planet' : 'cloud',
      imageUrl: ''
    },
    {
      id: window.LifeOS.uid('vis'),
      title: 'Creative Mastery',
      caption: 'Build things that blend sharp thinking with memorable visual craft.',
      category: 'Career',
      sticker: isBoy ? 'cube' : 'butterfly',
      imageUrl: ''
    },
    {
      id: window.LifeOS.uid('vis'),
      title: 'Strong Body & Clear Mind',
      caption: 'Consistent movement, restful sleep, and screen-free evenings.',
      category: 'Health',
      sticker: isBoy ? 'mountain' : 'daisy',
      imageUrl: ''
    }
  ];

  s.habits = [
    {
      id: window.LifeOS.uid('hab'),
      name: isBoy ? 'Focus block (60m)' : 'Morning journaling',
      emoji: isBoy ? '🎯' : '📓',
      checks: { [t]: true, [d(-1)]: true, [d(-2)]: true, [d(-3)]: false, [d(-4)]: true }
    },
    {
      id: window.LifeOS.uid('hab'),
      name: 'Read 15+ minutes',
      emoji: '📖',
      checks: { [t]: false, [d(-1)]: true, [d(-2)]: true, [d(-3)]: true, [d(-4)]: true }
    },
    {
      id: window.LifeOS.uid('hab'),
      name: 'Move & hydrate',
      emoji: '💧',
      checks: { [t]: true, [d(-1)]: true, [d(-2)]: false, [d(-3)]: true, [d(-4)]: true }
    },
    {
      id: window.LifeOS.uid('hab'),
      name: 'Language practice',
      emoji: '🎧',
      checks: { [t]: false, [d(-1)]: true, [d(-2)]: true, [d(-3)]: true, [d(-4)]: false }
    }
  ];

  s.memories = [
    { id: window.LifeOS.uid('mem'), text: 'Works best with one high-priority deep focus block before noon.', date: t },
    { id: window.LifeOS.uid('mem'), text: 'Values calm evenings with reading and minimal screen clutter.', date: d(-2) }
  ];

  s.reflections[window.LifeOS.currentMonthKey()] = {
    wins: 'Built a clearer weekly routine and stayed consistent with evening reflections.',
    lessons: 'Fewer high-impact goals beat juggling ten half-finished lists.',
    grateful: 'Quiet mornings, inspiring projects, and time with favorite people.',
    focus: 'Protect deep focus time and celebrate small milestones every Friday.'
  };

  s.chat = [
    {
      id: window.LifeOS.uid('msg'),
      role: 'assistant',
      mode: 'demo',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      text: `Hey ${s.profile.name}! I'm your LIFEOS AI Companion. I can see your tasks, goals, habits, and journal entries (respecting your privacy toggles in Settings).\n\nRight now I'm running in **Demo Mode** — a smart local engine with zero API keys stored in your browser. Try asking me to **plan your day**, **prioritize your tasks**, or **summarize your recent journal**!`,
      actions: [
        { type: 'task', label: '+ Add 15m evening wind-down', payload: { title: '15-minute screen-free wind-down', time: '22:15', priority: 'low', category: 'Health' } }
      ]
    }
  ];

  return s;
};

window.LifeOS.loadState = function () {
  try {
    const raw = localStorage.getItem(window.LifeOS.STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    // Defensive defaults for backward compatibility
    const base = window.LifeOS.createEmptyState({
      world: parsed.appearance?.world || 'girl',
      themeId: parsed.appearance?.themeId
    });
    return {
      ...base,
      ...parsed,
      profile: { ...base.profile, ...(parsed.profile || {}) },
      appearance: { ...base.appearance, ...(parsed.appearance || {}) },
      settings: {
        ...base.settings,
        ...(parsed.settings || {}),
        privacy: { ...base.settings.privacy, ...(parsed.settings?.privacy || {}) }
      },
      aiConfig: { ...base.aiConfig, ...(parsed.aiConfig || {}) },
      meta: { ...base.meta, ...(parsed.meta || {}) }
    };
  } catch (err) {
    console.warn('Could not load LIFEOS state:', err);
    return null;
  }
};

window.LifeOS.saveState = function (state) {
  try {
    localStorage.setItem(window.LifeOS.STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (err) {
    console.error('Could not save state (storage full?):', err);
    return false;
  }
};

window.LifeOS.compressImage = function (file, maxW = 900, quality = 0.78) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Please choose a valid image file.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxW / img.width);
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.onerror = () => reject(new Error('Could not process that image.'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
};
