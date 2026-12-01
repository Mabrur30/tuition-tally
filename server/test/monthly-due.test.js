const assert = require('node:assert/strict')
const { test } = require('node:test')
const { calculateMonthlyDue } = require('../src/services/monthlyDue')

function makeStudent(id, monthlyFee) {
  return {
    _id: id,
    name: `Student ${id}`,
    class: 'Grade 8',
    monthlyFee,
  }
}

function makePayment(student, amount) {
  return { student, amount }
}

test('calculates unpaid students', () => {
  const result = calculateMonthlyDue([makeStudent('s1', 500)], [])

  assert.deepEqual(result.students[0], {
    id: 's1',
    name: 'Student s1',
    class: 'Grade 8',
    monthlyFee: 500,
    paid: 0,
    due: 500,
    status: 'unpaid',
  })
  assert.equal(result.totalFees, 500)
  assert.equal(result.totalCollected, 0)
  assert.equal(result.totalDue, 500)
})

test('calculates partial payments and sums multiple payments', () => {
  const result = calculateMonthlyDue(
    [makeStudent('s1', 1000)],
    [makePayment('s1', 250.25), makePayment('s1', 149.75)],
  )

  assert.equal(result.students[0].paid, 400)
  assert.equal(result.students[0].due, 600)
  assert.equal(result.students[0].status, 'partial')
  assert.equal(result.totalCollected, 400)
})

test('marks fully paid students as paid', () => {
  const result = calculateMonthlyDue(
    [makeStudent('s1', 1000)],
    [makePayment('s1', 1000)],
  )

  assert.equal(result.students[0].paid, 1000)
  assert.equal(result.students[0].due, 0)
  assert.equal(result.students[0].status, 'paid')
})

test('caps overpayment due at zero and includes the full collection', () => {
  const result = calculateMonthlyDue(
    [makeStudent('s1', 1000)],
    [makePayment('s1', 1250)],
  )

  assert.equal(result.students[0].paid, 1250)
  assert.equal(result.students[0].due, 0)
  assert.equal(result.students[0].status, 'paid')
  assert.equal(result.totalCollected, 1250)
  assert.equal(result.totalDue, 0)
})

test('marks a zero-fee student as paid when no payment exists', () => {
  const result = calculateMonthlyDue([makeStudent('s1', 0)], [])

  assert.equal(result.students[0].paid, 0)
  assert.equal(result.students[0].due, 0)
  assert.equal(result.students[0].status, 'paid')
})

test('calculates all dues when there are no payments', () => {
  const result = calculateMonthlyDue(
    [makeStudent('s1', 300), makeStudent('s2', 700)],
    [],
  )

  assert.deepEqual(
    result.students.map(({ id, due, status }) => ({ id, due, status })),
    [
      { id: 's2', due: 700, status: 'unpaid' },
      { id: 's1', due: 300, status: 'unpaid' },
    ],
  )
  assert.equal(result.totalFees, 1000)
  assert.equal(result.totalCollected, 0)
  assert.equal(result.totalDue, 1000)
})

test('returns zero totals when there are no students', () => {
  const result = calculateMonthlyDue([], [makePayment('orphan', 100)])

  assert.deepEqual(result, {
    students: [],
    totalFees: 0,
    totalCollected: 0,
    totalDue: 0,
  })
})
