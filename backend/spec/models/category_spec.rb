require "rails_helper"

RSpec.describe Category, type: :model do
  subject(:category) { build(:category) }

  describe "validations" do
    it { is_expected.to belong_to(:user) }
    it { is_expected.to validate_presence_of(:name) }
    it { is_expected.to validate_length_of(:name).is_at_most(60) }
    it { is_expected.to allow_value("income").for(:kind) }
    it { is_expected.not_to allow_value("transfer").for(:kind) }

    it "strips whitespace around the name" do
      category.name = "  Mercado  "
      category.validate

      expect(category.name).to eq("Mercado")
    end

    it "rejects the same name in the same kind for one user, ignoring case" do
      user = create(:user)
      create(:category, user: user, name: "Pets", kind: "expense")

      duplicate = build(:category, user: user, name: "pets", kind: "expense")

      expect(duplicate).not_to be_valid
      expect(duplicate.errors[:name]).to be_present
    end

    it "allows the same name in the other kind, for another user, or after discarding" do
      user = create(:user)
      original = create(:category, user: user, name: "Pets", kind: "expense")

      expect(build(:category, user: user, name: "Pets", kind: "income")).to be_valid
      expect(build(:category, name: "Pets", kind: "expense")).to be_valid

      original.discard
      expect(build(:category, user: user, name: "Pets", kind: "expense")).to be_valid
    end
  end

  describe "database constraints" do
    it "rejects an unknown kind even when validations are skipped" do
      category = create(:category)

      expect { category.update_column(:kind, "transfer") }.to raise_error(ActiveRecord::StatementInvalid)
    end

    it "rejects a missing user even when validations are skipped" do
      category = build(:category, user: nil)

      expect { category.save!(validate: false) }.to raise_error(ActiveRecord::NotNullViolation)
    end
  end

  describe "defaults for a new user" do
    let(:user) { create(:user) }

    it "creates 12 expense and 5 income categories at signup" do
      expect(user.categories.where(kind: "expense").count).to eq(12)
      expect(user.categories.where(kind: "income").count).to eq(5)
    end

    it "keeps the default order and stable keys" do
      expect(user.categories.ordered.first).to have_attributes(name: "Moradia", system_key: "housing")
      expect(user.categories.find_by(system_key: "yield")).to have_attributes(name: "Rendimentos", kind: "income")
    end

    it "gives each user their own copy" do
      other = create(:user)

      expect(user.categories.pluck(:id) & other.categories.pluck(:id)).to be_empty
    end
  end
end
