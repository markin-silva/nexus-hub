require "rails_helper"

RSpec.describe Discardable do
  # Exercised on Category, the first model that includes it.
  let!(:kept) { create(:category) }
  let!(:discarded) { create(:category).tap(&:discard) }

  it "separates kept from discarded records" do
    expect(Category.kept).to include(kept)
    expect(Category.kept).not_to include(discarded)
    expect(Category.discarded).to contain_exactly(discarded)
  end

  it "marks a record as discarded without deleting the row" do
    expect(discarded).to be_discarded
    expect(Category.exists?(discarded.id)).to be(true)
  end

  it "brings a discarded record back" do
    discarded.undiscard

    expect(discarded).not_to be_discarded
    expect(Category.kept).to include(discarded)
  end
end
