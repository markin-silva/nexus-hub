FactoryBot.define do
  factory :account do
    user
    sequence(:name) { |n| "Conta #{n}" }
    kind { "checking" }
    currency { "BRL" }
    opening_balance_minor { 0 }

    trait :pocket do
      kind { "pocket" }
    end
  end
end
