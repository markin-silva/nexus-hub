require "rails_helper"

RSpec.describe AccountBalancesQuery do
  it "starts every account from its opening balance, both current and projected" do
    in_debt = create(:account, opening_balance_minor: -2_500)
    saved = create(:account, :pocket, opening_balance_minor: 150_000)

    balances = described_class.new([ in_debt, saved ], projected_until: Date.new(2026, 12, 31)).call

    expect(balances).to eq(
      in_debt.id => { balance_minor: -2_500, projected_balance_minor: -2_500 },
      saved.id => { balance_minor: 150_000, projected_balance_minor: 150_000 }
    )
  end
end
