# For records that hold money: a `currency` column with a supported ISO 4217 code. The amounts
# themselves are validated by each model, because their rules differ (a balance may be
# negative, a transaction amount may not).
module HasCurrency
  extend ActiveSupport::Concern

  included do
    normalizes :currency, with: ->(code) { code.strip.upcase }

    validates :currency, presence: true, inclusion: { in: Currency::CODES }
  end

  # Digits after the decimal point of this record's currency.
  def currency_exponent
    Currency.exponent(currency)
  end
end
