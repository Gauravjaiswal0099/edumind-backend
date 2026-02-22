const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { callAI } = require('../services/aiService');

router.post('/grade', protect, async (req, res) => {
  try {
    const { type = 'essay', content, subject = 'General' } = req.body;
    if (!content) return res.status(400).json({ error: 'Content is required.' });

    const prompt = `Evaluate this student ${type} for subject: ${subject}.
Content: """${content.slice(0, 3000)}"""
Return ONLY valid JSON:
{"overallScore":<0-100>,"grade":"A|B|C|D|F","rubricScores":{"c1":{"name":"","score":<0-10>,"max":10,"comment":""},"c2":{"name":"","score":<0-10>,"max":10,"comment":""},"c3":{"name":"","score":<0-10>,"max":10,"comment":""}},"strengths":[""],"improvements":[""],"lineComments":[{"excerpt":"","comment":""}],"summary":""}`;

    const raw = await callAI('You are an expert academic evaluator. Return only valid JSON.', prompt, 1500);
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) return res.status(500).json({ error: 'AI returned invalid format.' });
    res.json(JSON.parse(match[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
