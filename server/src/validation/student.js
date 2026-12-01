function validateStudentInput(input) {
  const data =
    input && typeof input === 'object' && !Array.isArray(input) ? input : {}
  const errors = {}
  const name = typeof data.name === 'string' ? data.name.trim() : ''
  const studentClass = typeof data.class === 'string' ? data.class.trim() : ''
  const guardianPhone =
    typeof data.guardianPhone === 'string' ? data.guardianPhone.trim() : ''
  const phoneDigits = guardianPhone.replace(/\D/g, '')

  if (!name || name.length > 100) {
    errors.name = 'Name is required and must be 100 characters or fewer.'
  }
  if (!studentClass || studentClass.length > 50) {
    errors.class = 'Class is required and must be 50 characters or fewer.'
  }
  if (
    typeof data.monthlyFee !== 'number' ||
    !Number.isFinite(data.monthlyFee) ||
    data.monthlyFee < 0
  ) {
    errors.monthlyFee = 'Monthly fee must be a non-negative number.'
  }
  if (
    guardianPhone.length > 25 ||
    !/^\+?[\d\s().-]+$/.test(guardianPhone) ||
    phoneDigits.length < 7 ||
    phoneDigits.length > 15
  ) {
    errors.guardianPhone = 'Enter a valid phone number with 7 to 15 digits.'
  }

  return {
    errors,
    value: {
      name,
      class: studentClass,
      monthlyFee: data.monthlyFee,
      guardianPhone,
    },
  }
}

module.exports = { validateStudentInput }
