require "rails_helper"

RSpec.describe HasCurrency do
  # No table uses the concern yet, so it is exercised on an in-memory model.
  subject(:record) { model.new(currency: "BRL") }

  let(:model) do
    Class.new do
      include ActiveModel::Model
      include ActiveModel::Attributes

      def self.name = "Priced"

      attribute :currency, :string
      include HasCurrency
    end
  end

  it_behaves_like "a model with currency"
end
