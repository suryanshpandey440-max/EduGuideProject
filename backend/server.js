import 'dotenv/config'
import express from 'express'
import mongoose from 'mongoose'
import cookieParser from 'cookie-parser'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { body, validationResult } from 'express-validator'
import { Bookmark, Career, ChatConversation, College, Course, QuizResult, StudyMaterial, Todo, User } from './models/index.js'

const app = express()
app.set('trust proxy', 1)
const port = Number(process.env.PORT || 4000)
const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173').split(',').map((origin) => origin.trim())
app.disable('x-powered-by')
app.use(helmet())
app.use(cors({ origin(origin, callback) { if (!origin || allowedOrigins.includes(origin)) return callback(null, true); return callback(new Error('Origin is not allowed by CORS.')) }, credentials: true }))
app.use(express.json({ limit: '24kb' }))
app.use(cookieParser())
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: 'draft-7', legacyHeaders: false }))
app.use('/api/chat', rateLimit({ windowMs: 60 * 1000, limit: 8, standardHeaders: 'draft-7', legacyHeaders: false }))

function validate(req, res, next) { const errors = validationResult(req); if (!errors.isEmpty()) return res.status(400).json({ message: 'Please check the submitted fields.', errors: errors.array().map(({ path, msg }) => ({ field: path, message: msg })) }); next() }
function tokenFor(user) { return jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d', issuer: 'eduguide-api', audience: 'eduguide-web' }) }
function setSession(res, user) { res.cookie('eduguide_session', tokenFor(user), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax', maxAge: 7 * 24 * 60 * 60 * 1000, path: '/' }) }
function publicUser(user) { return { id: user.id, name: user.name, email: user.email, role: user.role, educationLevel: user.educationLevel, language: user.language } }
async function auth(req, res, next) { try { const token = req.cookies.eduguide_session; if (!token) return res.status(401).json({ message: 'Please sign in to continue.' }); const payload = jwt.verify(token, process.env.JWT_SECRET, { issuer: 'eduguide-api', audience: 'eduguide-web' }); const user = await User.findById(payload.sub).select('name email role educationLevel language'); if (!user) return res.status(401).json({ message: 'Please sign in to continue.' }); req.user = user; next() } catch { return res.status(401).json({ message: 'Your session has expired. Please sign in again.' }) } }
function admin(req, res, next) { if (req.user.role !== 'admin') return res.status(403).json({ message: 'Administrator access is required.' }); next() }
function ownQuery(req) { return { user: req.user._id } }
app.get('/api/health', (_req, res) => res.json({ status: 'ok', database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected' }))
app.post('/api/auth/register', [body('name').trim().isLength({ min: 2, max: 90 }), body('email').isEmail().normalizeEmail(), body('password').isLength({ min: 8, max: 100 }), body('educationLevel').optional().isIn(['Class 10', 'Class 12', 'Undergraduate']), body('language').optional().isIn(['English', 'Hindi'])], validate, async (req, res, next) => { try { const { name, email, password, educationLevel, language } = req.body; if (await User.exists({ email })) return res.status(409).json({ message: 'An account with this email already exists.' }); const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12), educationLevel, language }); setSession(res, user); return res.status(201).json({ user: publicUser(user) }) } catch (error) { next(error) } })
app.post('/api/auth/login', [body('email').isEmail().normalizeEmail(), body('password').isString().isLength({ min: 1, max: 100 })], validate, async (req, res, next) => { try { const user = await User.findOne({ email: req.body.email }).select('+passwordHash name email role educationLevel language'); if (!user || !(await bcrypt.compare(req.body.password, user.passwordHash))) return res.status(401).json({ message: 'Email or password is incorrect.' }); setSession(res, user); return res.json({ user: publicUser(user) }) } catch (error) { next(error) } })
app.post('/api/auth/logout', (_req, res) => res.clearCookie('eduguide_session', { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax', path: '/' }).json({ message: 'Signed out.' }))
app.get('/api/auth/me', auth, (req, res) => res.json({ user: publicUser(req.user) }))
app.post('/api/auth/forgot-password', (_req, res) => res.status(503).json({ message: 'Password reset email is not configured yet. Please contact your administrator.' }))

for (const [path, Model] of [['courses', Course], ['colleges', College], ['careers', Career], ['materials', StudyMaterial]]) {
  app.get(`/api/${path}`, async (req, res, next) => { try { const query = {}; if (req.query.category) query.category = req.query.category; if (req.query.search) query.$text = { $search: String(req.query.search).slice(0, 80) }; const items = await Model.find(query).sort({ title: 1 }).limit(60).lean(); res.json({ [path]: items }) } catch (error) { next(error) } })
  app.get(`/api/${path}/:id`, async (req, res, next) => { try { if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid record id.' }); const item = await Model.findById(req.params.id); if (!item) return res.status(404).json({ message: 'Record not found.' }); res.json({ item }) } catch (error) { next(error) } })
  app.post(`/api/${path}`, auth, admin, [body('title').trim().isLength({ min: 2, max: 150 }), body('category').trim().isLength({ min: 2, max: 80 }), body('description').trim().isLength({ min: 2, max: 2000 }), body('sourceUrl').optional().isURL({ require_protocol: true })], validate, async (req, res, next) => { try { const item = await Model.create(req.body); res.status(201).json({ item }) } catch (error) { next(error) } })
  app.put(`/api/${path}/:id`, auth, admin, async (req, res, next) => { try { if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid record id.' }); const item = await Model.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }); if (!item) return res.status(404).json({ message: 'Record not found.' }); res.json({ item }) } catch (error) { next(error) } })
  app.delete(`/api/${path}/:id`, auth, admin, async (req, res, next) => { try { if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid record id.' }); const item = await Model.findByIdAndDelete(req.params.id); if (!item) return res.status(404).json({ message: 'Record not found.' }); res.json({ message: 'Record deleted.' }) } catch (error) { next(error) } })
}
app.get('/api/todos', auth, async (req, res, next) => { try { res.json({ todos: await Todo.find(ownQuery(req)).sort({ done: 1, dueDate: 1, createdAt: -1 }).lean() }) } catch (error) { next(error) } })
app.post('/api/todos', auth, [body('title').trim().isLength({ min: 1, max: 120 }), body('priority').optional().isIn(['Low', 'Medium', 'High']), body('category').optional().trim().isLength({ max: 40 }), body('dueDate').optional({ values: 'falsy' }).isISO8601()], validate, async (req, res, next) => { try { const todo = await Todo.create({ ...req.body, user: req.user._id }); res.status(201).json({ todo }) } catch (error) { next(error) } })
app.put('/api/todos/:id', auth, async (req, res, next) => { try { if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid task id.' }); const updates = {}; for (const key of ['title', 'category', 'priority', 'dueDate', 'done']) if (req.body[key] !== undefined) updates[key] = req.body[key]; if (updates.title !== undefined && (typeof updates.title !== 'string' || !updates.title.trim() || updates.title.length > 120)) return res.status(400).json({ message: 'Task title must be 1–120 characters.' }); if (updates.done !== undefined && typeof updates.done !== 'boolean') return res.status(400).json({ message: 'Task status must be true or false.' }); if (updates.priority && !['Low', 'Medium', 'High'].includes(updates.priority)) return res.status(400).json({ message: 'Invalid task priority.' }); const todo = await Todo.findOneAndUpdate({ _id: req.params.id, ...ownQuery(req) }, updates, { new: true, runValidators: true }); if (!todo) return res.status(404).json({ message: 'Task not found.' }); res.json({ todo }) } catch (error) { next(error) } })
app.delete('/api/todos/:id', auth, async (req, res, next) => { try { if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid task id.' }); const todo = await Todo.findOneAndDelete({ _id: req.params.id, ...ownQuery(req) }); if (!todo) return res.status(404).json({ message: 'Task not found.' }); res.json({ message: 'Task deleted.' }) } catch (error) { next(error) } })
app.get('/api/bookmarks', auth, async (req, res, next) => { try { res.json({ bookmarks: await Bookmark.find(ownQuery(req)).sort({ createdAt: -1 }).lean() }) } catch (error) { next(error) } })
app.post('/api/bookmarks', auth, [body('title').trim().isLength({ min: 1, max: 120 }), body('type').isIn(['Career', 'Course', 'College', 'Study material', 'Roadmap']), body('description').optional().trim().isLength({ max: 500 })], validate, async (req, res, next) => { try { const bookmark = await Bookmark.findOneAndUpdate({ user: req.user._id, title: req.body.title }, { $setOnInsert: { ...req.body, user: req.user._id } }, { new: true, upsert: true, runValidators: true }); res.status(201).json({ bookmark }) } catch (error) { next(error) } })
app.delete('/api/bookmarks/:title', auth, async (req, res, next) => { try { const title = decodeURIComponent(req.params.title).slice(0, 120); await Bookmark.findOneAndDelete({ user: req.user._id, title }); res.json({ message: 'Bookmark removed.' }) } catch (error) { next(error) } })
app.get('/api/quiz/questions', (_req, res) => res.json({ questions: [{ id: 'interest-1', category: 'Interests', question: 'Which activities do you enjoy?', choices: ['Solving problems', 'Helping people', 'Creating things'] }] }))
app.post('/api/quiz/submit', auth, [body('answers').isObject({ strict: true })], validate, async (req, res, next) => { try { const entries = Object.entries(req.body.answers).slice(0, 30); if (entries.some(([key, value]) => !/^\d{1,2}$/.test(key) || !Number.isInteger(value) || value < 0 || value > 3)) return res.status(400).json({ message: 'Assessment answers are invalid.' }); const counts = [0, 1, 2, 3].map((choice) => entries.filter(([, answer]) => answer === choice).length); const results = counts.map((score, index) => ({ category: ['Technology', 'Health sciences', 'Design & media', 'Business'][index], score, match: entries.length ? Math.round(score / entries.length * 100) : 0 })); const result = await QuizResult.create({ user: req.user._id, answers: Object.fromEntries(entries), results }); res.status(201).json({ result, message: 'Your assessment is saved.' }) } catch (error) { next(error) } })
app.get('/api/quiz/results', auth, async (req, res, next) => { try { res.json({ results: await QuizResult.find(ownQuery(req)).sort({ createdAt: -1 }).limit(20).lean() }) } catch (error) { next(error) } })


app.post(
  '/api/chat',
  auth,
  [
    body('messages').isArray({ min: 1, max: 8 }),
    body('messages.*.role').isIn(['user', 'assistant']),
    body('messages.*.content')
      .isString()
      .trim()
      .isLength({ min: 1, max: 2000 })
  ],
  validate,
  async (req, res, next) => {
    try {
      if (!process.env.GROQ_API_KEY) {
        console.error('Groq Error: GROQ_API_KEY is missing');
        return res.status(503).json({
          message: 'EduGuide Assistant is not configured yet.'
        });
      }

      const messages = req.body.messages
        .filter((message) => message.content.trim())
        .slice(-8);

      if (messages.at(-1)?.role !== 'user') {
        return res.status(400).json({
          message: 'Please send a message to continue.'
        });
      }

      const response = await fetch(
        'https://api.groq.com/openai/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            model: process.env.GROQ_MODEL || 'openai/gpt-oss-20b',
            temperature: 0.5,
            max_completion_tokens: 450,
            messages: [
              {
                role: 'system',
                content: 'You are EduGuide Assistant, a supportive education and career exploration guide for students in India. Encourage the student to investigate options and consider their own interests. Do not present invented institution fees, admission rules, exam dates, rankings or job guarantees as facts. Remind users to check official sources for current eligibility and admissions. Answer in the language the student uses, English or Hindi.'
              },
              ...messages
            ]
          }),
          signal: AbortSignal.timeout(30000)
        }
      );

      if (!response.ok) {
        const errorDetails = await response.text();

        console.error(
          'Groq API Error:',
          response.status,
          errorDetails.slice(0, 1000)
        );

        if (response.status === 429) {
          return res.status(503).json({
            message: 'The assistant is busy right now. Please try again shortly.'
          });
        }

        return res.status(502).json({
          message: 'The assistant could not answer right now. Please try again later.'
        });
      }

      const payload = await response.json();
      const reply = payload.choices?.[0]?.message?.content?.trim();

      console.log('Groq response:', JSON.stringify(payload, null, 2));

      if (!reply) {
        console.error('Groq Error: Empty response received');
        return res.status(502).json({
          message: 'The assistant returned an empty response.'
        });
      }

      await ChatConversation.findOneAndUpdate(
        { user: req.user._id },
        {
          $push: {
            messages: {
              $each: [
                ...messages,
                { role: 'assistant', content: reply }
              ].slice(-30)
            }
          }
        },
        { upsert: true, new: true }
      );

      return res.json({ reply });

    } catch (error) {
      console.error('Groq Chat Route Error:', error.message);
      next(error);
    }
  }
);


app.get('/api/admin/stats', auth, admin, async (_req, res, next) => { try { const [students, careers, courses, colleges, todos] = await Promise.all([User.countDocuments({ role: 'student' }), Career.countDocuments(), Course.countDocuments(), College.countDocuments(), Todo.countDocuments()]); res.json({ students, careers, courses, colleges, todos }) } catch (error) { next(error) } })
app.post('/api/admin/initialize', rateLimit({ windowMs: 60 * 60 * 1000, limit: 5 }), [body('setupKey').isString().isLength({ min: 20, max: 200 }), body('email').isEmail().normalizeEmail()], validate, async (req, res, next) => { try { if (!process.env.ADMIN_SETUP_KEY || !process.env.ADMIN_EMAIL || req.body.setupKey !== process.env.ADMIN_SETUP_KEY || req.body.email !== process.env.ADMIN_EMAIL.toLowerCase()) return res.status(403).json({ message: 'Administrator setup is not authorized.' }); const user = await User.findOneAndUpdate({ email: process.env.ADMIN_EMAIL.toLowerCase() }, { $set: { role: 'admin' } }, { new: true }); if (!user) return res.status(404).json({ message: 'Create an account for the configured admin email first.' }); res.json({ message: 'Administrator role initialized.' }) } catch (error) { next(error) } })
app.use((_req, res) => res.status(404).json({ message: 'API route not found.' }))
app.use((error, _req, res, _next) => { if (error.code === 11000) return res.status(409).json({ message: 'That record already exists.' }); const status = error.status || 500; if (status >= 500) console.error('EduGuide API error:', error.message); return res.status(status).json({ message: status >= 500 ? 'Something went wrong. Please try again later.' : error.message }) })

if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required.')
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET must contain at least 32 characters.')
await mongoose.connect(process.env.MONGODB_URI)
app.listen(port, '0.0.0.0', () => console.log(`EduGuide API listening on ${port}`))
