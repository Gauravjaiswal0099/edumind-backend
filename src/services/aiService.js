// ─────────────────────────────────────────────
//  EduMind AI Service — Uses GROQ (FREE, no card)
//  Fallback: Google Gemini Flash-Lite (also free)
//
//  Setup:
//  1. Get free Groq key → console.groq.com  (no credit card)
//  2. Get free Gemini key → aistudio.google.com (no credit card)
//  3. Add to .env:
//     GROQ_API_KEY=gsk_xxxx
//     GEMINI_API_KEY=AIzaxxx
// ─────────────────────────────────────────────

const OpenAI = require('openai'); // Groq uses OpenAI-compatible API

// Groq client (primary - fast, free)
const groq = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: 'https://api.groq.com/openai/v1'
});

// Gemini client (fallback - also free)
const gemini = new OpenAI({
  apiKey: process.env.GEMINI_API_KEY,
  baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/'
});

// Best free Groq model — Llama 3.3 70B (very capable, 1000 req/day free)
const GROQ_MODEL   = 'llama-3.3-70b-versatile';
// Gemini fallback — Flash-Lite has 1000 req/day free
const GEMINI_MODEL = 'gemini-2.5-flash-lite';

/**
 * Call AI with a system prompt + single user message.
 * Tries Groq first, falls back to Gemini if rate-limited.
 */
const callAI = async (systemPrompt, userMessage, maxTokens = 1024) => {
  try {
    const res = await groq.chat.completions.create({
      model: GROQ_MODEL,
      max_tokens: maxTokens,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user',   content: userMessage  }
      ]
    });
    return res.choices[0].message.content;
  } catch (err) {
    // If Groq rate-limited, fall back to Gemini
    if (err.status === 429 || err.code === 'rate_limit_exceeded') {
      console.warn('⚠️  Groq rate-limited, falling back to Gemini...');
      const res = await gemini.chat.completions.create({
        model: GEMINI_MODEL,
        max_tokens: maxTokens,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user',   content: userMessage  }
        ]
      });
      return res.choices[0].message.content;
    }
    throw err;
  }
};

/**
 * Multi-turn conversation (for AI Coach chat).
 * messages = [{ role: 'user'|'assistant', content: '...' }]
 */
const callAIWithHistory = async (systemPrompt, messages, maxTokens = 1024) => {
  const fullMessages = [
    { role: 'system', content: systemPrompt },
    ...messages
  ];
  try {
    const res = await groq.chat.completions.create({
      model: GROQ_MODEL,
      max_tokens: maxTokens,
      messages: fullMessages
    });
    return res.choices[0].message.content;
  } catch (err) {
    if (err.status === 429 || err.code === 'rate_limit_exceeded') {
      console.warn('⚠️  Groq rate-limited, falling back to Gemini...');
      const res = await gemini.chat.completions.create({
        model: GEMINI_MODEL,
        max_tokens: maxTokens,
        messages: fullMessages
      });
      return res.choices[0].message.content;
    }
    throw err;
  }
};

// Keep backward-compatible exports (old routes used callClaude)
module.exports = {
  callAI,
  callAIWithHistory,
  callClaude: callAI,               // alias for old routes
  callClaudeWithHistory: callAIWithHistory  // alias for old routes
};
