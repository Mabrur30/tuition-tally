function calculateMonthlyDue(students, payments) {
  const paidByStudent = new Map()

  for (const payment of payments) {
    const student = payment.student?._id ?? payment.student
    const studentId = String(student)
    const paidCents = Math.round(payment.amount * 100)
    paidByStudent.set(
      studentId,
      (paidByStudent.get(studentId) ?? 0) + paidCents,
    )
  }

  let totalFeesCents = 0
  let totalCollectedCents = 0
  let totalDueCents = 0
  const studentDues = students.map((student) => {
    const monthlyFeeCents = Math.round(student.monthlyFee * 100)
    const paidCents = paidByStudent.get(String(student._id)) ?? 0
    const dueCents = Math.max(monthlyFeeCents - paidCents, 0)

    totalFeesCents += monthlyFeeCents
    totalCollectedCents += paidCents
    totalDueCents += dueCents

    return {
      id: String(student._id),
      name: student.name,
      class: student.class,
      monthlyFee: monthlyFeeCents / 100,
      paid: paidCents / 100,
      due: dueCents / 100,
      status: dueCents === 0 ? 'paid' : paidCents > 0 ? 'partial' : 'unpaid',
    }
  })

  studentDues.sort((left, right) => right.due - left.due)

  return {
    students: studentDues,
    totalFees: totalFeesCents / 100,
    totalCollected: totalCollectedCents / 100,
    totalDue: totalDueCents / 100,
  }
}

module.exports = { calculateMonthlyDue }
