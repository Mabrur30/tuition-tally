const bcrypt = require('bcrypt')
const mongoose = require('mongoose')
const connectToDatabase = require('./db')
const Attendance = require('./models/Attendance')
const Payment = require('./models/Payment')
const Student = require('./models/Student')
const User = require('./models/User')

const DEMO_TUTOR_NAME = 'Demo Tutor'
const DEMO_TUTOR_EMAIL = 'demo@tuitiontally.test'
const DEMO_TUTOR_PASSWORD = 'demo1234'
const BCRYPT_ROUNDS = 12
const STUDENT_NAMES = [
  'Ayesha Rahman',
  'Fahim Ahmed',
  'Nusrat Jahan',
  'Tanvir Hossain',
  'Sadia Islam',
  'Rafiul Karim',
  'Muntasir Chowdhury',
  'Tasnim Akter',
  'Arian Hasan',
  'Farzana Yasmin',
  'Imran Kabir',
  'Jannatul Ferdous',
  'Mahmudul Hasan',
  'Sharmin Sultana',
  'Zubair Ahmed',
  'Mehedi Hasan',
  'Rukaiya Tabassum',
  'Mohammad Abdullah Al-Mahmud Chowdhury',
  'Samiha Noor',
  'Arif Mahmud',
]
const NO_ATTENDANCE_INDEX = 19
const ZERO_FEE_INDEX = 18
const LESSONS = [
  {
    topic: 'Math: Quadratic equations, Ch 4',
    homework: 'Math: Exercise 4.2, Q1 to 6',
  },
  {
    topic: "Physics: Newton's laws, Ch 3",
    homework: 'Physics: Solve problems 3 and 4 from Ch 3',
  },
  {
    topic: 'Chemistry: Acids and bases, Ch 5',
    homework: 'Chemistry: Write 5 examples of acids and bases',
  },
  {
    topic: 'English: Reading comprehension, Unit 6',
    homework: 'English: Answer questions 1 to 5 from Unit 6',
  },
  {
    topic: 'ICT: Number systems, Ch 2',
    homework: 'ICT: Convert the binary numbers from class notes',
  },
]

function startOfLocalDay(date) {
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
}

function dateDaysAgo(today, daysAgo) {
  const date = new Date(today)
  date.setUTCDate(date.getUTCDate() - daysAgo)
  return date
}

function formatMonth(date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`
}

function createStudents(tutorId) {
  return STUDENT_NAMES.map((name, index) => ({
    _id: new mongoose.Types.ObjectId(),
    tutor: tutorId,
    name,
    class: String(6 + (index % 7)),
    monthlyFee: index === ZERO_FEE_INDEX ? 0 : 1500 + ((index * 137) % 2501),
    guardianPhone: `01700-${String(index + 1).padStart(6, '0')}`,
  }))
}

function createAttendance(students, today, tutorId) {
  return students.flatMap((student, studentIndex) => {
    if (studentIndex === NO_ATTENDANCE_INDEX) {
      return []
    }

    return Array.from({ length: 10 }, (_, daysAgo) => {
      const present = (studentIndex + daysAgo) % 4 !== 0
      const lesson = present
        ? LESSONS[(studentIndex + daysAgo) % LESSONS.length]
        : { topic: '', homework: '' }

      return {
        tutor: tutorId,
        student: student._id,
        date: dateDaysAgo(today, daysAgo),
        present,
        topic: lesson.topic,
        homework: lesson.homework,
      }
    })
  })
}

function createPayments(students, today, tutorId) {
  const month = formatMonth(today)
  const lastMonthDate = new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 1, 15),
  )
  const lastMonth = formatMonth(lastMonthDate)
  const payments = []

  for (const index of [0, 4, 8, 12]) {
    payments.push({
      tutor: tutorId,
      student: students[index]._id,
      amount: students[index].monthlyFee,
      date: new Date(today),
      month,
      note: 'Full tuition payment',
    })
  }

  for (const index of [1, 5, 9, 13]) {
    payments.push({
      tutor: tutorId,
      student: students[index]._id,
      amount: Math.round(students[index].monthlyFee / 2),
      date: new Date(today),
      month,
      note: 'Partial tuition payment',
    })
  }

  const overpaidStudent = students[2]
  payments.push({
    tutor: tutorId,
    student: overpaidStudent._id,
    amount: overpaidStudent.monthlyFee + 500,
    date: new Date(today),
    month,
    note: 'Tuition payment with an advance',
  })

  for (const [index, amount] of [
    [0, 500],
    [1, 700],
    [2, 400],
  ]) {
    payments.push({
      tutor: tutorId,
      student: students[index]._id,
      amount,
      date: new Date(lastMonthDate),
      month: lastMonth,
      note: 'Previous month tuition',
    })
  }

  return payments
}

function buildSeedData(
  now = new Date(),
  tutorId = new mongoose.Types.ObjectId(),
) {
  const today = startOfLocalDay(now)
  const students = createStudents(tutorId)
  return {
    tutorId,
    students,
    attendance: createAttendance(students, today, tutorId),
    payments: createPayments(students, today, tutorId),
  }
}

function assertSeedAllowed(nodeEnv = process.env.NODE_ENV) {
  if (nodeEnv === 'production') {
    const error = new Error('Seeding is disabled in production.')
    error.code = 'PRODUCTION_SEED_DISABLED'
    throw error
  }
}

function assertSeedTargets() {
  const databaseName = mongoose.connection.db?.databaseName
  if (!databaseName || ['admin', 'local', 'config'].includes(databaseName)) {
    const error = new Error('Refusing to seed a MongoDB system database.')
    error.code = 'UNSAFE_DATABASE'
    throw error
  }

  const expectedCollections = [
    [Student, 'students'],
    [Attendance, 'attendances'],
    [Payment, 'payments'],
    [User, 'users'],
  ]
  for (const [model, collectionName] of expectedCollections) {
    if (model.collection.name !== collectionName) {
      const error = new Error('Refusing to seed an unexpected collection.')
      error.code = 'UNEXPECTED_COLLECTION'
      throw error
    }
  }
}

async function upsertDemoTutor() {
  const passwordHash = await bcrypt.hash(DEMO_TUTOR_PASSWORD, BCRYPT_ROUNDS)
  return User.findOneAndUpdate(
    { email: DEMO_TUTOR_EMAIL },
    {
      $set: {
        name: DEMO_TUTOR_NAME,
        email: DEMO_TUTOR_EMAIL,
        passwordHash,
      },
    },
    { upsert: true, new: true, runValidators: true },
  )
}

function clearDemoTutorData(
  tutorId,
  {
    StudentModel = Student,
    AttendanceModel = Attendance,
    PaymentModel = Payment,
  } = {},
) {
  return Promise.all([
    StudentModel.deleteMany({ tutor: tutorId }),
    AttendanceModel.deleteMany({ tutor: tutorId }),
    PaymentModel.deleteMany({ tutor: tutorId }),
  ])
}

async function seedCollections() {
  assertSeedAllowed()
  await connectToDatabase()
  assertSeedTargets()

  const tutor = await upsertDemoTutor()
  const seedData = buildSeedData(new Date(), tutor._id)
  await clearDemoTutorData(tutor._id)

  const students = await Student.insertMany(seedData.students)
  const [attendance, payments] = await Promise.all([
    Attendance.insertMany(seedData.attendance),
    Payment.insertMany(seedData.payments),
  ])

  return {
    tutors: 1,
    students: students.length,
    attendance: attendance.length,
    payments: payments.length,
  }
}

function safeErrorLabel(error) {
  const name =
    typeof error?.name === 'string' && /^[A-Za-z][A-Za-z\d]*$/.test(error.name)
      ? error.name
      : 'Error'
  const codeValue = error?.code == null ? 'UNKNOWN' : String(error.code)
  const code = /^[A-Za-z\d_.-]+$/.test(codeValue) ? codeValue : 'UNKNOWN'
  return `${name} (${code})`
}

async function main() {
  let counts
  let failed = false

  try {
    require('dotenv').config({ quiet: true })
    counts = await seedCollections()
  } catch (error) {
    if (error?.code === 'PRODUCTION_SEED_DISABLED') {
      console.error('Seed refused: NODE_ENV is production.')
    } else {
      console.error(`Seed failed: ${safeErrorLabel(error)}.`)
    }
    failed = true
  } finally {
    try {
      if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect()
      }
    } catch (error) {
      console.error(`Seed cleanup failed: ${safeErrorLabel(error)}.`)
      failed = true
    }
  }

  if (failed) {
    process.exitCode = 1
  } else {
    console.log(
      `tutors=${counts.tutors} students=${counts.students} attendance=${counts.attendance} payments=${counts.payments}`,
    )
  }
}

if (require.main === module) {
  main()
}

module.exports = { assertSeedAllowed, buildSeedData, clearDemoTutorData }
