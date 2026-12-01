function formatMoney(amount) {
  const value = Number(amount)
  return `BDT ${value.toLocaleString('en-US', { maximumFractionDigits: 2 })}`
}

export default formatMoney
