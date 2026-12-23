class Account < ApplicationRecord
  include Discardable
  include HasCurrency

  belongs_to :user

  # `checking` is a bank account; `pocket` is a savings pocket ("caixinha") whose value is set by
  # hand and whose balance is still the sum of its transactions (finance-spec, Accounts).
  # `validate: true` turns an unknown value into a validation error instead of an ArgumentError.
  enum :kind, { checking: "checking", pocket: "pocket" }, validate: true

  scope :ordered, -> { order(:id) }

  normalizes :name, with: ->(name) { name.strip }

  validates :name, presence: true, length: { maximum: 80 },
                   uniqueness: { scope: :user_id, case_sensitive: false, conditions: -> { kept } }
  # A balance may be negative (an overdrawn account), so only its size is bounded.
  validates :opening_balance_minor,
            numericality: { only_integer: true,
                            greater_than_or_equal_to: -Currency::MAX_MINOR,
                            less_than_or_equal_to: Currency::MAX_MINOR }
end
