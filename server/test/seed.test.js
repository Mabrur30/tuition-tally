const assert = require('node:assert/strict')
const { test } = require('node:test')
const { calculateMonthlyDue } = require('../src/services/monthlyDue')
const {
  assertSeedAllowed,
  buildSeedData,
  clearDemoTutorData,
} = require('../src/seed')

const dayMilliseconds = 24 * 60 * 60 * 1000

function getLocalMonth(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

test('builds synthetic students and recent attendance with lesson notes', () => {
  const now = new Date(2026, 11, 1, 12)
  const { tutorId, students, attendance } = buildSeedData(now)

  assert.equal(students.length, 20)
  assert.ok(
    students.every((student) => String(student.tutor) === String(tutorId)),
  )
  assert.ok(
    students.every((student) => {
      const grade = Number(student.class)
      return grade >= 6 && grade <= 12
    }),
  )
  assert.ok(
    students.every((student) => /^01700-\d{6}$/.test(student.guardianPhone)),
  )
  assert.ok(students.some((student) => student.monthlyFee === 0))
  assert.ok(
    students
      .filter((student) => student.monthlyFee > 0)
      .every(
        (student) => student.monthlyFee >= 1500 && student.monthlyFee <= 4000,
      ),
  )
  assert.ok(students.some((student) => student.name.length > 35))
  assert.equal(attendance.length, 190)
  assert.ok(
    attendance.every((entry) => String(entry.tutor) === String(tutorId)),
  )

  const noAttendanceStudent = students.find((student) =>
    student.name.includes('Arif Mahmud'),
  )
  assert.equal(
    attendance.filter(
      (entry) => String(entry.student) === String(noAttendanceStudent._id),
    ).length,
    0,
  )
  assert.ok(attendance.some((entry) => entry.present))
  assert.ok(attendance.some((entry) => !entry.present))

  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  for (const entry of attendance) {
    const age = today - entry.date.getTime()
    assert.ok(age >= 0 && age < 10 * dayMilliseconds)
    assert.equal(entry.date.getUTCHours(), 0)
    if (entry.present) {
      assert.match(entry.topic, /^(Math|Physics|Chemistry|English|ICT):/)
      assert.ok(entry.homework)
    } else {
      assert.equal(entry.topic, '')
      assert.equal(entry.homework, '')
    }
  }
})

test('builds current and previous month payments for all due statuses', () => {
  const now = new Date(2026, 11, 1, 12)
  const { tutorId, students, payments } = buildSeedData(now)
  const currentMonth = getLocalMonth(now)
  const currentPayments = payments.filter(
    (payment) => payment.month === currentMonth,
  )
  const previousMonth = new Date(
    Date.UTC(now.getFullYear(), now.getMonth() - 1, 15),
  )

  assert.ok(payments.some((payment) => payment.month !== currentMonth))
  assert.equal(currentPayments.length, 9)
  assert.ok(
    payments.every((payment) => String(payment.tutor) === String(tutorId)),
  )

  const due = calculateMonthlyDue(students, currentPayments)
  const statuses = new Set(due.students.map((student) => student.status))
  assert.ok(statuses.has('paid'))
  assert.ok(statuses.has('partial'))
  assert.ok(statuses.has('unpaid'))
  assert.ok(due.students.some((student) => student.paid > student.monthlyFee))
  assert.ok(
    payments.some(
      (payment) =>
        payment.month !== currentMonth &&
        payment.date.getUTCMonth() === previousMonth.getUTCMonth(),
    ),
  )
})

test('refuses production seed runs before database access', () => {
  assert.throws(
    () => assertSeedAllowed('production'),
    (error) => error.code === 'PRODUCTION_SEED_DISABLED',
  )
  assert.doesNotThrow(() => assertSeedAllowed('development'))
})

test('clears only demo tutor records from app data collections', async () => {
  const tutorId = '507f1f77bcf86cd799439021'
  const calls = []
  const mockModel = (collection) => ({
    deleteMany: async (filter) => calls.push({ collection, filter }),
  })

  await clearDemoTutorData(tutorId, {
    StudentModel: mockModel('students'),
    AttendanceModel: mockModel('attendances'),
    PaymentModel: mockModel('payments'),
  })

  assert.deepEqual(calls, [
    { collection: 'students', filter: { tutor: tutorId } },
    { collection: 'attendances', filter: { tutor: tutorId } },
    { collection: 'payments', filter: { tutor: tutorId } },
  ])
})
