class CreateCategories < ActiveRecord::Migration[8.1]
  def change
    create_table :categories do |t|
      t.references :user, null: false, foreign_key: true
      t.string :name, null: false
      t.string :kind, null: false
      t.string :system_key
      t.integer :position, null: false, default: 0
      t.datetime :discarded_at

      t.timestamps
    end

    add_check_constraint :categories, "kind IN ('income', 'expense')", name: "categories_kind_check"
    add_check_constraint :categories, "char_length(name) BETWEEN 1 AND 60", name: "categories_name_length_check"

    # A name is unique per user and kind among the categories still in use.
    add_index :categories, "user_id, kind, lower(name)",
              unique: true, where: "discarded_at IS NULL", name: "index_categories_on_user_kind_and_lower_name"
    add_index :categories, [ :user_id, :system_key ],
              unique: true, where: "system_key IS NOT NULL", name: "index_categories_on_user_and_system_key"
  end
end
