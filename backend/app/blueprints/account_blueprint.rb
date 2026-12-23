# Pass `balances:` (from AccountBalancesQuery) when rendering, so balances are computed once for
# the whole list instead of once per account.
class AccountBlueprint < Blueprinter::Base
  identifier :id

  fields :name, :kind, :currency, :opening_balance_minor

  field :balance_minor do |account, options|
    options.fetch(:balances).fetch(account.id).fetch(:balance_minor)
  end

  field :projected_balance_minor do |account, options|
    options.fetch(:balances).fetch(account.id).fetch(:projected_balance_minor)
  end
end
