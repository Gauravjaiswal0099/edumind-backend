# EduMind AI — Backend API

Complete Node.js backend for the EduMind AI platform.

---

## 📁 Project Structure

```
edumind-backend/
├── src/
│   ├── index.js              ← App entry point
│   ├── config/
│   │   └── db.js             ← MongoDB connection
│   ├── middleware/
│   │   └── auth.js           ← JWT auth guard
│   ├── models/
│   │   ├── User.js           ← User schema
│   │   └── Progress.js       ← Mastery & progress schema
│   ├── routes/
│   │   ├── auth.js           ← Register / Login / Me
│   │   ├── coach.js          ← AI Tutor (Socratic + mastery check)
│   │   ├── feedback.js       ← Rubric-aware grading
│   │   ├── planner.js        ← Study planner + spaced repetition
│   │   ├── skillGap.js       ← Skill gap analyzer + roadmap
│   │   ├── integrity.js      ← Plagiarism + citation helper
│   │   └── progress.js       ← Progress tracking
│   └── services/
│       └── aiService.js      ← Claude API wrapper
├── .env.example              ← Copy to .env and fill in
├── package.json
└── README.md
```

---

## ⚡ Quick Setup (5 steps)

### 1. Install Node.js
Download from https://nodejs.org (v18 or higher)

### 2. Install dependencies
```bash
cd edumind-backend
npm install
```

### 3. Set up environment variables
```bash
cp .env.example .env
```
Then open `.env` and fill in:
- `MONGODB_URI` — get a free DB at https://mongodb.com/atlas (free tier, no credit card)
- `ANTHROPIC_API_KEY` — get at https://console.anthropic.com
- `JWT_SECRET` — any long random string (e.g. run: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`)

### 4. Start the server
```bash
npm run dev    # development (auto-restart on changes)
# or
npm start      # production
```

### 5. Test it's working
Open: http://localhost:5000/health
You should see: `{ "status": "EduMind API is running 🚀" }`

---

## 🔌 API Reference

All protected routes require: `Authorization: Bearer <token>`
(Get token from /api/auth/login or /api/auth/register)

### Auth
| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | `{name, email, password, role?, language?}` | Create account |
| POST | `/api/auth/login` | `{email, password}` | Login, get token |
| GET | `/api/auth/me` | — | Get current user |

### AI Coach (Tutor)
| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| POST | `/api/coach/chat` | `{topic, subject, messages[], hintLevel, language}` | Socratic tutoring |
| POST | `/api/coach/mastery-check` | `{topic, subject, question, studentAnswer}` | Grade understanding |

**Example coach chat body:**
```json
{
  "topic": "recursion",
  "subject": "Computer Science",
  "language": "hi",
  "hintLevel": 2,
  "messages": [
    { "role": "user", "content": "I don't understand recursion" }
  ]
}
```

### Feedback (Rubric Grading)
| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| POST | `/api/feedback/grade` | `{type, content, rubric?, subject}` | Grade submission |

**type options:** `essay` | `code` | `presentation` | `lab`

### Study Planner
| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| POST | `/api/planner/generate` | `{subjects[], examDate, hoursPerDay}` | Generate full study plan |
| GET | `/api/planner/today` | — | Today's spaced repetition tasks |

### Skill Gap Analyzer
| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| POST | `/api/skill-gap/analyze` | `{targetRole, currentSkills[], experience}` | Full skill gap + roadmap |

**Example body:**
```json
{
  "targetRole": "Data Engineer",
  "experience": "fresher",
  "currentSkills": [
    { "skill": "Python", "level": 4 },
    { "skill": "SQL", "level": 2 }
  ]
}
```

### Academic Integrity
| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| POST | `/api/integrity/check` | `{content, type, subject}` | Check originality |
| POST | `/api/integrity/cite` | `{text, style, sourceType}` | Generate citation |

### Progress
| Method | Endpoint | Body | Description |
|--------|----------|------|-------------|
| GET | `/api/progress` | — | Full progress dashboard |
| POST | `/api/progress/topic` | `{topic, subject, score}` | Update topic mastery |

---

## 🔗 Connecting Frontend to Backend

In your frontend HTML file, replace static content with API calls:

```javascript
// 1. Login and store token
const login = async (email, password) => {
  const res = await fetch('http://localhost:5000/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  });
  const data = await res.json();
  localStorage.setItem('token', data.token); // save for future requests
};

// 2. Call any protected API
const getCoachReply = async (message) => {
  const token = localStorage.getItem('token');
  const res = await fetch('http://localhost:5000/api/coach/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({
      topic: 'recursion',
      subject: 'Computer Science',
      hintLevel: 1,
      messages: [{ role: 'user', content: message }]
    })
  });
  const data = await res.json();
  return data.reply;
};
```

---

## 🚀 Deployment (for Hackathon Demo)

**Fastest free option: Railway**
1. Go to https://railway.app
2. Connect your GitHub repo
3. Add environment variables from your `.env`
4. Deploy — you get a public URL in 2 minutes

**Other options:** Render.com, Vercel (serverless), Heroku

---

## 🛠 Tech Stack
- **Runtime:** Node.js 18+
- **Framework:** Express.js
- **Database:** MongoDB (via Mongoose)
- **Auth:** JWT (JSON Web Tokens)
- **AI:** Anthropic Claude API
- **Security:** Helmet, CORS, Rate limiting
