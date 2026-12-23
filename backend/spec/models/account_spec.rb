require "rails_helper"

RSpec.describe Account, type: :model do
  subject(:account) { build(:account) }

  it_behaves_like "a model with currency"

  describe "validations" do
    it { is_expected.to belong_to(:user) }
    it { is_expected.to validate_presence_of(:name) }
    it { is_expected.to validate_length_of(:name).is_at_most(80) }
    it { is_expected.to allow_value("checking").for(:kind) }
    it { is_expected.to allow_value("pocket").for(:kind) }
    it { is_expected.not_to allow_value("credit").for(:kind) }
    it { is_expected.to allow_value(-5_000).for(:opening_balance_minor) }
    it { is_expected.not_to allow_value(Currency::MAX_MINOR + 1).for(:opening_balance_minor) }
    it { is_expected.not_to allow_value(10.5).for(:opening_balance_minor) }

    it "rejects the same name for one user, ignoring case" do
      user = create(:user)
      create(:account, user: user, name: "Nubank")

      duplicate = build(:account, user: user, name: "nubank")

      expect(duplicate).not_to be_valid
      expect(duplicate.errors[:name]).to be_present
    end

    it "allows the same name for another user or after archiving the first one" do
      user = create(:user)
      original = create(:account, user: user, name: "Nubank")

      expect(build(:account, name: "Nubank")).to be_valid

      original.discard
      expect(build(:account, user: user, name: "Nubank")).to be_valid
    end
  end

  describe "database constraints" do
    it "rejects an unknown kind even when validations are skipped" do
      account = create(:account)

      expect { account.update_column(:kind, "credit") }.to raise_error(ActiveRecord::StatementInvalid)
    end

    it "rejects a malformed currency even when validations are skipped" do
      account = create(:account)

      expect { account.update_column(:currency, "br") }.to raise_error(ActiveRecord::StatementInvalid)
    end

    it "rejects a missing user even when validations are skipped" do
      expect { build(:account, user: nil).save!(validate: false) }.to raise_error(ActiveRecord::NotNullViolation)
    end
  end
end
