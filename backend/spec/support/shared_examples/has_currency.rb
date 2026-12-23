# Include in the spec of any model that includes HasCurrency:
#   it_behaves_like "a model with currency"
# The spec must define `subject` as a valid record.
RSpec.shared_examples "a model with currency" do
  it { is_expected.to validate_presence_of(:currency) }
  it { is_expected.to allow_value("BRL").for(:currency) }
  it { is_expected.to allow_value("USD").for(:currency) }
  it { is_expected.not_to allow_value("XXX").for(:currency) }
  it { is_expected.not_to allow_value("BR").for(:currency) }

  it "normalizes the code to upper case without spaces" do
    subject.currency = " usd "

    expect(subject.currency).to eq("USD")
  end

  it "knows the exponent of its currency" do
    subject.currency = "JPY"

    expect(subject.currency_exponent).to eq(0)
  end
end
