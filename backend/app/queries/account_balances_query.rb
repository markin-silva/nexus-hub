# Current and projected balance of a set of accounts, computed in SQL and never stored
# (ADR-0016). Returns `{ account_id => { balance_minor:, projected_balance_minor: } }`.
#
# Today an account only has its opening balance. Paid transactions and transfers (steps that
# add those tables) are summed here, and pending ones up to `projected_until` for the projection.
class AccountBalancesQuery
  def initialize(accounts, projected_until:)
    @accounts = accounts
    @projected_until = projected_until
  end

  def call
    @accounts.to_h do |account|
      [ account.id, { balance_minor: account.opening_balance_minor,
                      projected_balance_minor: account.opening_balance_minor } ]
    end
  end
end
