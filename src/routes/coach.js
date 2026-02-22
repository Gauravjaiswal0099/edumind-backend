const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { callAIWithHistory, callAI } = require('../services/aiService');
const { db } = require('../config/db');

const getLangName = (code) => ({
  hi:'Hindi', ta:'Tamil', bn:'Bengali', te:'Telugu',
  kn:'Kannada', mr:'Marathi', pa:'Punjabi', gu:'Gujarati'
}[code] || 'English');

// POST /api/coach/chat
router.post('/chat', protect, async (req, res) => {
  try {
    const { topic, subject, messages = [], hintLevel = 1, language = 'en' } = req.body;
    if (!topic || !messages.length)
      return res.status(400).json({ error: 'topic and messages are required.' });

    const langInstruction = language !== 'en'
      ? `IMPORTANT: Respond in ${getLangName(language)} language.` : '';

    const systemPrompt = `You are EduMind, a world-class Socratic AI tutor for Indian students.
Subject: "${subject || 'General'}". Topic: "${topic}".
RULES:
1. NEVER give direct answers. Guide with questions.
2. Hint level ${hintLevel}: ${hintLevel===1?'Ask a guiding question':hintLevel===2?'Give a relatable Indian analogy (cricket, festivals, food)':'Give a partial example and ask them to complete it'}
3. Keep responses to 3-5 sentences max.
4. Be warm and encouraging.
${langInstruction}`;

    const reply = await callAIWithHistory(systemPrompt, messages);

    // Update session count
    await db.execute({
      sql: 'UPDATE progress SET total_sessions = total_sessions + 1 WHERE user_id = ?',
      args: [req.user.id]
    });

    res.json({ reply, hintLevel });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/coach/mastery-check
router.post('/mastery-check', protect, async (req, res) => {
  try {
    const { topic, subject, studentAnswer, question } = req.body;

    const prompt = `Assess this student's understanding.
Question: "${question}"
Student's answer: "${studentAnswer}"
Topic: "${topic}", Subject: "${subject}"

Return ONLY valid JSON (no markdown):
{"masteryScore":<0-100>,"correct":<true/false>,"feedback":"<one encouraging sentence>","gaps":["<gap1>"],"nextTopic":"<suggested next topic>"}`;

    const raw = await callAI('You are an expert educational evaluator. Return only valid JSON.', prompt, 512);
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) return res.status(500).json({ error: 'AI returned invalid format.' });
    const result = JSON.parse(match[0]);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
