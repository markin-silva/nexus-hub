class Category < ApplicationRecord
  include Discardable

  KINDS = %w[income expense].freeze

  # The list every user starts with, copied per user at signup so that renaming or adding
  # categories later needs no data migration (ADR-0016). `key` is stable; `name` is data.
  DEFAULTS = [
    { key: "housing", name: "Moradia", kind: "expense" },
    { key: "food", name: "Alimentação", kind: "expense" },
    { key: "groceries", name: "Mercado", kind: "expense" },
    { key: "transport", name: "Transporte", kind: "expense" },
    { key: "health", name: "Saúde", kind: "expense" },
    { key: "education", name: "Educação", kind: "expense" },
    { key: "leisure", name: "Lazer", kind: "expense" },
    { key: "shopping", name: "Compras", kind: "expense" },
    { key: "subscriptions", name: "Assinaturas", kind: "expense" },
    { key: "taxes_fees", name: "Impostos e taxas", kind: "expense" },
    { key: "travel", name: "Viagem", kind: "expense" },
    { key: "other_expense", name: "Outros", kind: "expense" },
    { key: "salary", name: "Salário", kind: "income" },
    { key: "yield", name: "Rendimentos", kind: "income" },
    { key: "refund", name: "Reembolso", kind: "income" },
    { key: "gift", name: "Presente", kind: "income" },
    { key: "other_income", name: "Outros", kind: "income" }
  ].freeze

  belongs_to :user

  scope :ordered, -> { order(:position, :id) }

  normalizes :name, with: ->(name) { name.strip }

  validates :name, presence: true, length: { maximum: 60 },
                   uniqueness: { scope: %i[user_id kind], case_sensitive: false, conditions: -> { kept } }
  validates :kind, inclusion: { in: KINDS }

  def self.create_defaults_for(user)
    insert_all(
      DEFAULTS.each_with_index.map do |attributes, position|
        { user_id: user.id, name: attributes[:name], kind: attributes[:kind],
          system_key: attributes[:key], position: position }
      end
    )
  end
end
