import 'dotenv/config'
import mongoose from 'mongoose'
import { Career, Course, StudyMaterial } from '../models/index.js'

if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is required.')
await mongoose.connect(process.env.MONGODB_URI)
const sampleCareers = [
  { title: 'Software developer', category: 'Technology', description: 'Illustrative career overview. Developers design, build and maintain software.', verified: false },
  { title: 'Product designer', category: 'Design & media', description: 'Illustrative career overview. Product designers work on clear and useful digital experiences.', verified: false },
  { title: 'Healthcare professional', category: 'Health sciences', description: 'Illustrative career overview. Healthcare roles span many different qualifications and settings.', verified: false },
]
const sampleCourses = [
  { title: 'Computer science', category: 'Technology', description: 'Illustrative area of study. Specific course eligibility depends on the institution and program.', verified: false },
  { title: 'Design and communication', category: 'Design & media', description: 'Illustrative area of study. Check current admission requirements with each institution.', verified: false },
]
const sampleMaterials = [{ title: 'A career exploration reflection', category: 'Career preparation', description: 'Original starter prompts to help compare your interests with a field.', verified: false }]
for (const [Model, records] of [[Career, sampleCareers], [Course, sampleCourses], [StudyMaterial, sampleMaterials]]) for (const record of records) await Model.updateOne({ title: record.title }, { $setOnInsert: record }, { upsert: true })
console.log('EduGuide sample records seeded. All sample records are explicitly unverified.')
await mongoose.disconnect()
