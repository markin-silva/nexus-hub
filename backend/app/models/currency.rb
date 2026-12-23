# Currencies the app accepts, with the exponent of their minor unit (ISO 4217). Amounts are
# stored as integers in that unit, so BRL 218,90 is 21890 and JPY 500 is 500 (ADR-0016).
#
# The frontend mirrors this list in `frontend/src/finance/money.ts`. Add a currency in both.
module Currency
  EXPONENTS = { "BRL" => 2, "USD" => 2, "EUR" => 2, "JPY" => 0 }.freeze

  CODES = EXPONENTS.keys.freeze

  def self.supported?(code)
    EXPONENTS.key?(code)
  end

  def self.exponent(code)
    EXPONENTS.fetch(code)
  end
end
