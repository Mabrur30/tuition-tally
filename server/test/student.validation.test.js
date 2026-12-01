const test = require('node:test')
const assert = require('node:assert/strict')
const { validateStudentInput } = require('../src/validation/student')

test('accepts valid student details and trims text fields', () => {
  const result = validateStudentInput({
    name: '  Amina Rahman  ',
    class: '  Grade 8 ',
    monthlyFee: 2500,
    guardianPhone: '+880 1712-345678',
  })

  assert.deepEqual(result.errors, {})
  assert.deepEqual(result.value, {
    name: 'Amina Rahman',
    class: 'Grade 8',
    monthlyFee: 2500,
    guardianPhone: '+880 1712-345678',
  })
})

test('rejects missing fields, negative fees, and malformed phone numbers', () => {
  const result = validateStudentInput({
    name: ' ',
    class: '',
    monthlyFee: -1,
    guardianPhone: 'call me',
  })

  assert.deepEqual(Object.keys(result.errors).sort(), [
    'class',
    'guardianPhone',
    'monthlyFee',
    'name',
  ])
})

test('rejects non-object input and numeric strings for monthly fees', () => {
  assert.equal(Object.keys(validateStudentInput(null).errors).length, 4)

  const result = validateStudentInput({
    name: 'Amina',
    class: 'Grade 8',
    monthlyFee: '2500',
    guardianPhone: '01712345678',
  })
  assert.deepEqual(Object.keys(result.errors), ['monthlyFee'])
})
