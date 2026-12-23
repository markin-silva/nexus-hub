class CreateAccounts < ActiveRecord::Migration[8.1]
  def change
    create_table :accounts do |t|
      t.references :user, null: false, foreign_key: true
      t.string :name, null: false
      t.string :kind, null: false
      t.string :currency, null: false, limit: 3
      t.bigint :opening_balance_minor, null: false, default: 0
      t.datetime :discarded_at

      t.timestamps
    end

    add_check_constraint :accounts, "kind IN ('checking', 'pocket')", name: "accounts_kind_check"
    add_check_constraint :accounts, "currency ~ '^[A-Z]{3}$'", name: "accounts_currency_check"
    add_check_constraint :accounts, "char_length(name) BETWEEN 1 AND 80", name: "accounts_name_length_check"

    # A name is unique per user among the accounts still in use.
    add_index :accounts, "user_id, lower(name)",
              unique: true, where: "discarded_at IS NULL", name: "index_accounts_on_user_and_lower_name"
  end
end
