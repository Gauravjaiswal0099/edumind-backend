const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { callAI } = require('../services/aiService');

router.post('/check', protect, async (req, res) => {
  try {
    const { content, type = 'essay' } = req.body;
    if (!content) return res.status(400).json({ error: 'Content is required.' });

    const prompt = `Analyze this ${type} for academic integrity.
Content: """${content.slice(0, 3000)}"""
Return ONLY valid JSON:
{"originalityScore":<0-100>,"aiGeneratedProbability":<0-100>,"verdict":"Likely Original|Possibly AI-Assisted|Likely AI-Generated|Needs Review","flags":[{"text":"","reason":"","severity":"low|medium|high"}],"citationSuggestions":[{"claim":"","suggestedSearch":""}],"summary":"","recommendation":"Pass|Review|Reject"}`;

    const raw = await callAI('You are an academic integrity AI. Return only valid JSON.', prompt, 1200);
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) return res.status(500).json({ error: 'AI returned invalid format.' });
    res.json(JSON.parse(match[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/cite', protect, async (req, res) => {
  try {
    const { text, style = 'APA' } = req.body;
    if (!text) return res.status(400).json({ error: 'Source text required.' });

    const prompt = `Generate a ${style} citation for: "${text}". Return ONLY valid JSON:
{"citation":"","style":"${style}","inTextCitation":"","notes":""}`;

    const raw = await callAI('You are a citation expert. Return only valid JSON.', prompt, 400);
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) return res.status(500).json({ error: 'AI returned invalid format.' });
    res.json(JSON.parse(match[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
