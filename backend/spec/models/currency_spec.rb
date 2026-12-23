require "rails_helper"

RSpec.describe Currency do
  it "lists the supported codes" do
    expect(described_class::CODES).to eq(%w[BRL USD EUR JPY])
  end

  it "answers whether a code is supported" do
    expect(described_class.supported?("BRL")).to be(true)
    expect(described_class.supported?("brl")).to be(false)
    expect(described_class.supported?("XXX")).to be(false)
  end

  it "gives the exponent of the minor unit" do
    expect(described_class.exponent("BRL")).to eq(2)
    expect(described_class.exponent("JPY")).to eq(0)
  end

  it "raises for an unsupported code instead of guessing" do
    expect { described_class.exponent("XXX") }.to raise_error(KeyError)
  end
end
