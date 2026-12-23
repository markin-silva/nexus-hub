require "rails_helper"

# ADR-0015: every message exists in every locale the API answers in.
RSpec.describe "Locale files" do
  def keys_of(locale)
    Rails.root.glob("config/locales/*.yml").flat_map do |file|
      translations = YAML.load_file(file).fetch(locale.to_s, {})
      flatten_keys(translations)
    end.sort
  end

  def flatten_keys(hash, prefix = nil)
    hash.flat_map do |key, value|
      path = [ prefix, key ].compact.join(".")
      value.is_a?(Hash) ? flatten_keys(value, path) : [ path ]
    end
  end

  it "defines the same keys in en and pt-BR" do
    expect(keys_of("pt-BR")).to eq(keys_of("en"))
  end
end
