const mongoose = require('mongoose');

const topicMasterySchema = new mongoose.Schema({
  topic:       { type: String, required: true },
  subject:     { type: String, required: true },
  score:       { type: Number, default: 0, min: 0, max: 100 }, // mastery %
  attempts:    { type: Number, default: 0 },
  lastStudied: { type: Date, default: Date.now },
  nextReview:  { type: Date }   // for spaced repetition
});

const progressSchema = new mongoose.Schema({
  user:         { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  topics:       [topicMasterySchema],
  totalSessions:{ type: Number, default: 0 },
  studyStreak:  { type: Number, default: 0 },  // days
  lastActive:   { type: Date, default: Date.now },
  examReadiness:{ type: Number, default: 0 }   // 0-100 overall score
}, { timestamps: true });

module.exports = mongoose.model('Progress', progressSchema);
