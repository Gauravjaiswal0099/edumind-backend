const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { callAI } = require('../services/aiService');

router.post('/analyze', protect, async (req, res) => {
  try {
    const { targetRole, currentSkills = [], experience = 'fresher' } = req.body;
    if (!targetRole) return res.status(400).json({ error: 'targetRole is required.' });

    const skillsText = currentSkills.map(s => `${s.skill}: ${s.level}/5`).join(', ') || 'None';

    const prompt = `Analyze skill gap for: Role: "${targetRole}", Experience: ${experience}, Skills: ${skillsText}.
Return ONLY valid JSON:
{"targetRole":"${targetRole}","employabilityScore":<0-100>,"marketDemandLevel":"high|medium|low","skillAnalysis":[{"skill":"","currentLevel":<0-100>,"requiredLevel":<0-100>,"gap":<0-100>,"priority":"critical|important|nice-to-have","timeToClose":""}],"missingSkills":[{"skill":"","priority":"critical|important","reason":""}],"roadmap":[{"week":1,"focus":"","actions":[""],"milestone":""}],"salaryImpact":{"current":"","afterRoadmap":""},"topCompaniesHiring":[""]}`;

    const raw = await callAI('You are a career intelligence AI for India job market. Return only valid JSON.', prompt, 2000);
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) return res.status(500).json({ error: 'AI returned invalid format.' });
    res.json(JSON.parse(match[0]));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
