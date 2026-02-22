const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { callAI } = require('../services/aiService');
const { db } = require('../config/db');

router.post('/generate', protect, async (req, res) => {
  try {
    const { subjects = [], examDate, hoursPerDay = 3 } = req.body;
    if (!examDate || !subjects.length)
      return res.status(400).json({ error: 'examDate and subjects are required.' });

    const weakTopics = await db.execute({
      sql: 'SELECT topic, subject, score FROM topics WHERE user_id = ? AND score < 60',
      args: [req.user.id]
    });

    const daysLeft = Math.ceil((new Date(examDate) - new Date()) / (1000*60*60*24));
    const weak = weakTopics.rows.map(t => `${t.topic} (${t.subject}, mastery: ${t.score}%)`).join('; ') || 'None';

    const prompt = `Create a study plan. Today: ${new Date().toISOString().split('T')[0]}, Exam: ${examDate} (${daysLeft} days), Subjects: ${subjects.join(', ')}, Hours/day: ${hoursPerDay}, Weak topics: ${weak}.
Apply spaced repetition. Return ONLY valid JSON:
{"totalDays":${daysLeft},"examReadinessScore":<0-100>,"dailyPlans":[{"day":1,"date":"YYYY-MM-DD","sessions":[{"subject":"","topic":"","duration":<mins>,"type":"learn|revise|practice|mock-test","priority":"high|medium|low"}],"dailyGoal":""}],"tips":["tip1"]}
Only include first 7 days max.`;

    const raw = await callAI('You are an expert study planner. Return only valid JSON.', prompt, 3000);
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) return res.status(500).json({ error: 'AI returned invalid format.' });
    const plan = JSON.parse(match[0]);

    await db.execute({
      sql: 'UPDATE progress SET exam_readiness = ? WHERE user_id = ?',
      args: [plan.examReadinessScore || 0, req.user.id]
    });

    res.json(plan);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.get('/today', protect, async (req, res) => {
  try {
    const prog = await db.execute({
      sql: 'SELECT * FROM progress WHERE user_id = ?',
      args: [req.user.id]
    });
    const topics = await db.execute({
      sql: 'SELECT * FROM topics WHERE user_id = ? AND (next_review IS NULL OR next_review <= datetime("now")) ORDER BY score ASC LIMIT 5',
      args: [req.user.id]
    });

    res.json({
      date: new Date().toISOString().split('T')[0],
      studyStreak: prog.rows[0]?.study_streak || 0,
      examReadiness: prog.rows[0]?.exam_readiness || 0,
      dueTopics: topics.rows.map(t => ({
        topic: t.topic, subject: t.subject, masteryScore: t.score,
        suggestedMinutes: t.score < 40 ? 45 : t.score < 70 ? 30 : 15
      }))
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
