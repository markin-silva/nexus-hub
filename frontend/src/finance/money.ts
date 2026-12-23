// Minor units per currency (ISO 4217 exponent). The real list of supported currencies
// lives in the backend (ADR-0016); this mirrors it for formatting and parsing.
export const CURRENCY_EXPONENT: Record<string, number> = { BRL: 2, USD: 2, EUR: 2, JPY: 0 }

export const CURRENCIES = Object.keys(CURRENCY_EXPONENT)

function exponentOf(currency: string): number {
  return CURRENCY_EXPONENT[currency] ?? 2
}

export function formatMoney(minor: number, currency: string): string {
  const exponent = exponentOf(currency)
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency,
    minimumFractionDigits: exponent,
    maximumFractionDigits: exponent,
  }).format(minor / 10 ** exponent)
}

// "1.234,56" and "1234.56" both mean 123456 minor units in BRL. Returns null when the text is
// not a number or has more decimal places than the currency allows. `allowNegative` is for
// balances; transaction amounts are always positive (the kind defines the sign).
export function parseAmount(text: string, currency: string, allowNegative = false): number | null {
  const exponent = exponentOf(currency)
  let normalized = text.trim()
  if (normalized.includes(',')) normalized = normalized.replaceAll('.', '').replace(',', '.')

  const match = /^(-)?(\d+)(?:\.(\d+))?$/.exec(normalized)
  if (!match) return null

  const [, sign, integer, fraction = ''] = match
  if (sign && !allowNegative) return null
  if (fraction.length > exponent) return null

  const minor = Number(integer) * 10 ** exponent + Number(fraction.padEnd(exponent, '0') || 0)
  return sign ? -minor : minor
}

// Inverse of `parseAmount`, to prefill an input: 21890 BRL becomes "218,90".
export function amountToInput(minor: number, currency: string): string {
  const exponent = exponentOf(currency)
  return (minor / 10 ** exponent).toFixed(exponent).replace('.', ',')
}

// "R$" for BRL, "US$" for USD (as written in Brazilian Portuguese).
export function currencySymbol(currency: string): string {
  const parts = new Intl.NumberFormat('pt-BR', { style: 'currency', currency }).formatToParts(0)
  return parts.find((part) => part.type === 'currency')?.value ?? currency
}
