import mongoose from 'mongoose'

const { Schema, model, models } = mongoose
const userSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 90 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['student', 'admin'], default: 'student' },
  educationLevel: { type: String, enum: ['Class 10', 'Class 12', 'Undergraduate'], default: 'Class 12' },
  language: { type: String, enum: ['English', 'Hindi'], default: 'English' },
}, { timestamps: true })
const todoSchema = new Schema({ user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true }, title: { type: String, required: true, trim: true, maxlength: 120 }, category: { type: String, trim: true, maxlength: 40, default: 'Personal goal' }, priority: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' }, dueDate: Date, done: { type: Boolean, default: false } }, { timestamps: true })
const bookmarkSchema = new Schema({ user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true }, title: { type: String, required: true, trim: true, maxlength: 120 }, type: { type: String, required: true, enum: ['Career', 'Course', 'College', 'Study material', 'Roadmap'] }, description: { type: String, trim: true, maxlength: 500, default: '' } }, { timestamps: true })
bookmarkSchema.index({ user: 1, title: 1 }, { unique: true })
const contentSchema = new Schema({ title: { type: String, required: true, trim: true }, category: { type: String, required: true, index: true }, description: { type: String, required: true }, details: { type: Schema.Types.Mixed, default: {} }, verified: { type: Boolean, default: false }, sourceUrl: { type: String, default: '' } }, { timestamps: true })
contentSchema.index({ title: 'text', category: 'text', description: 'text' })
const quizSchema = new Schema({ user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true }, answers: { type: Schema.Types.Mixed, required: true }, results: { type: [Schema.Types.Mixed], default: [] } }, { timestamps: true })
const chatSchema = new Schema({ user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true }, messages: { type: [{ role: { type: String, enum: ['user', 'assistant'], required: true }, content: { type: String, required: true, maxlength: 4000 } }], default: [] } }, { timestamps: true })
const createModel = (name, schema, collection) => models[name] || model(name, schema, collection)
export const User = createModel('User', userSchema)
export const Todo = createModel('Todo', todoSchema)
export const Bookmark = createModel('Bookmark', bookmarkSchema)
export const Course = createModel('Course', contentSchema, 'courses')
export const College = createModel('College', contentSchema, 'colleges')
export const Career = createModel('Career', contentSchema, 'careers')
export const StudyMaterial = createModel('StudyMaterial', contentSchema, 'studymaterials')
export const QuizResult = createModel('QuizResult', quizSchema)
export const ChatConversation = createModel('ChatConversation', chatSchema)
