# This file is auto-generated from the current state of the database. Instead
# of editing this file, please use the migrations feature of Active Record to
# incrementally modify your database, and then regenerate this schema definition.
#
# This file is the source Rails uses to define your schema when running `bin/rails
# db:schema:load`. When creating a new database, `bin/rails db:schema:load` tends to
# be faster and is potentially less error prone than running all of your
# migrations from scratch. Old migrations may fail to apply correctly if those
# migrations use external dependencies or application code.
#
# It's strongly recommended that you check this file into your version control system.

ActiveRecord::Schema[8.1].define(version: 2026_12_23_140000) do
  # These are extensions that must be enabled in order to support this database
  enable_extension "pg_catalog.plpgsql"

  create_table "accounts", force: :cascade do |t|
    t.bigint "user_id", null: false
    t.string "name", null: false
    t.string "kind", null: false
    t.string "currency", limit: 3, null: false
    t.bigint "opening_balance_minor", default: 0, null: false
    t.datetime "discarded_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index "user_id, lower((name)::text)", name: "index_accounts_on_user_and_lower_name", unique: true, where: "(discarded_at IS NULL)"
    t.index ["user_id"], name: "index_accounts_on_user_id"
    t.check_constraint "char_length(name::text) >= 1 AND char_length(name::text) <= 80", name: "accounts_name_length_check"
    t.check_constraint "currency::text ~ '^[A-Z]{3}$'::text", name: "accounts_currency_check"
    t.check_constraint "kind::text = ANY (ARRAY['checking'::character varying, 'pocket'::character varying]::text[])", name: "accounts_kind_check"
  end

  create_table "categories", force: :cascade do |t|
    t.bigint "user_id", null: false
    t.string "name", null: false
    t.string "kind", null: false
    t.string "system_key"
    t.integer "position", default: 0, null: false
    t.datetime "discarded_at"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.index "user_id, kind, lower((name)::text)", name: "index_categories_on_user_kind_and_lower_name", unique: true, where: "(discarded_at IS NULL)"
    t.index ["user_id", "system_key"], name: "index_categories_on_user_and_system_key", unique: true, where: "(system_key IS NOT NULL)"
    t.index ["user_id"], name: "index_categories_on_user_id"
    t.check_constraint "char_length(name::text) >= 1 AND char_length(name::text) <= 60", name: "categories_name_length_check"
    t.check_constraint "kind::text = ANY (ARRAY['income'::character varying, 'expense'::character varying]::text[])", name: "categories_kind_check"
  end

  create_table "users", force: :cascade do |t|
    t.string "email"
    t.string "password_digest"
    t.datetime "created_at", null: false
    t.datetime "updated_at", null: false
    t.string "time_zone", default: "America/Sao_Paulo", null: false
    t.index ["email"], name: "index_users_on_email", unique: true
  end

  add_foreign_key "accounts", "users"
  add_foreign_key "categories", "users"
end
