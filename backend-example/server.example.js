/*
 * LIFEOS AI — Secure Backend Proxy Server
 * Keeps your LLM API key strictly server-side (NEVER in frontend JS!).
 *
 * Setup:
 *   1. npm install
 *   2. Copy .env.example to .env and add your OPENAI_API_KEY
 *   3. npm start
 *   4. In LIFEOS AI -> AI Companion -> Configure AI -> enter http://localhost:3001/api/chat
 */

require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3001;
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || '*';
const RATE_LIMIT_MAX = parseInt(process.env.RATE_LIMIT_MAX || '20', 10);

app.use(cors({ origin: ALLOWED_ORIGIN }));
app.use(express.json({ limit: '512kb' }));

// Simple in-memory rate limiter (requests per IP per minute)
const rateBuckets = new Map();
function checkRateLimit(ip) {
  const now = Date.now();
  const windowMs = 60 * 1000;
  const entry = rateBuckets.get(ip) || { count: 0, resetAt: now + windowMs };
  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + windowMs;
  }
  entry.count += 1;
  rateBuckets.set(ip, entry);
  return entry.count <= RATE_LIMIT_MAX;
}

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    service: 'LIFEOS AI Backend Proxy',
    aiConfigured: Boolean(process.env.OPENAI_API_KEY),
    model: process.env.OPENAI_MODEL || 'gpt-4o-mini'
  });
});

// Chat completion endpoint
app.post('/api/chat', async (req, res) => {
  const clientIp = req.ip || req.connection.remoteAddress || 'unknown';
  if (!checkRateLimit(clientIp)) {
    return res.status(429).json({
      error: 'Too many requests. Please wait a minute before sending another message.'
    });
  }

  const { message, personality, context, model, language } = req.body || {};
  const cleanMessage = String(message || '').trim();
  if (!cleanMessage) {
    return res.status(400).json({ error: 'Message cannot be empty.' });
  }
  if (cleanMessage.length > 2000) {
    return res.status(400).json({ error: 'Message is too long (max 2000 characters).' });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: 'OPENAI_API_KEY is not configured on the server. Keep using Demo Mode or add your key to .env.'
    });
  }

  try {
    const langNames = { en: 'English', uz: 'Uzbek', ru: 'Russian', es: 'Spanish', ko: 'Korean' };
    const targetLang = langNames[language] || 'English';

    const systemPrompt = [
      'You are LIFEOS AI, a thoughtful personal life-planning companion.',
      `Reply in ${targetLang} unless the user clearly writes in another language.`,
      `Tone/personality: ${personality || 'warm'}.`,
      `User context snapshot (JSON): ${JSON.stringify(context || {})}`,
      'Help with daily planning, task prioritization, realistic schedules, goal breakdowns, and productivity summaries.',
      'Give practical, grounded advice. Never invent facts not present in the user context.'
    ].join('\n');

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25000);

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: model || process.env.OPENAI_MODEL || 'gpt-4o-mini',
        temperature: 0.7,
        max_tokens: 700,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: cleanMessage }
        ]
      })
    });

    clearTimeout(timeout);

    if (!response.ok) {
      const errText = await response.text();
      return res.status(response.status).json({ error: `Upstream AI error (${response.status}): ${errText.slice(0, 200)}` });
    }

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content || 'No response generated.';
    res.json({ reply, actions: [] });
  } catch (err) {
    if (err.name === 'AbortError') {
      return res.status(504).json({ error: 'AI request timed out. Please try again.' });
    }
    res.status(500).json({ error: err.message || 'Internal server error.' });
  }
});

app.listen(PORT, () => {
  console.log(`LIFEOS AI proxy listening on http://localhost:${PORT}/api/chat`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
  console.log(`API key configured: ${Boolean(process.env.OPENAI_API_KEY)}`);
});
