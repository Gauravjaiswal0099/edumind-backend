const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { db } = require('../config/db');
const { protect } = require('../middleware/auth');

// GET /api/progress
router.get('/', protect, async (req, res) => {
  try {
    const prog = await db.execute({
      sql: 'SELECT * FROM progress WHERE user_id = ?',
      args: [req.user.id]
    });
    const topics = await db.execute({
      sql: 'SELECT * FROM topics WHERE user_id = ?',
      args: [req.user.id]
    });

    if (prog.rows.length === 0) {
      await db.execute({
        sql: 'INSERT INTO progress (id, user_id) VALUES (?, ?)',
        args: [uuidv4(), req.user.id]
      });
      return res.json({ total_sessions: 0, study_streak: 0, exam_readiness: 0, topics: [] });
    }

    res.json({ ...prog.rows[0], topics: topics.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/progress/topic
router.post('/topic', protect, async (req, res) => {
  try {
    const { topic, subject, score } = req.body;
    if (!topic || !subject || score === undefined)
      return res.status(400).json({ error: 'topic, subject, and score are required.' });

    const nextReview = new Date();
    if (score >= 80) nextReview.setDate(nextReview.getDate() + 7);
    else if (score >= 60) nextReview.setDate(nextReview.getDate() + 3);
    else nextReview.setDate(nextReview.getDate() + 1);

    // Check if topic exists
    const existing = await db.execute({
      sql: 'SELECT id FROM topics WHERE user_id = ? AND topic = ? AND subject = ?',
      args: [req.user.id, topic, subject]
    });

    if (existing.rows.length > 0) {
      await db.execute({
        sql: 'UPDATE topics SET score = ?, next_review = ?, last_studied = datetime("now"), attempts = attempts + 1 WHERE user_id = ? AND topic = ? AND subject = ?',
        args: [score, nextReview.toISOString(), req.user.id, topic, subject]
      });
    } else {
      await db.execute({
        sql: 'INSERT INTO topics (id, user_id, topic, subject, score, next_review) VALUES (?, ?, ?, ?, ?, ?)',
        args: [uuidv4(), req.user.id, topic, subject, score, nextReview.toISOString()]
      });
    }

    // Update progress
    await db.execute({
      sql: 'UPDATE progress SET total_sessions = total_sessions + 1, last_active = datetime("now") WHERE user_id = ?',
      args: [req.user.id]
    });

    res.json({ message: 'Progress updated!', nextReview });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
