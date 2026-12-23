require "rails_helper"

RSpec.describe "GET /api/v1/finance/categories", type: :request do
  let(:password) { "correct-horse" }
  let(:user) { create(:user, password: password) }

  def log_in(account)
    post "/api/v1/session", params: { email: account.email, password: password }
  end

  it "returns a 401 problem without a session" do
    get "/api/v1/finance/categories"

    expect(response).to have_http_status(:unauthorized)
    expect(response.media_type).to eq("application/problem+json")
  end

  it "lists the categories of the current user in order, with only the essential fields" do
    log_in(user)

    get "/api/v1/finance/categories"

    expect(response).to have_http_status(:ok)
    data = response.parsed_body["data"]
    expect(data.size).to eq(17)
    expect(data.first).to eq("id" => user.categories.ordered.first.id, "name" => "Moradia", "kind" => "expense")
  end

  it "filters by kind" do
    log_in(user)

    get "/api/v1/finance/categories", params: { kind: "income" }

    expect(response.parsed_body["data"].pluck("kind").uniq).to eq([ "income" ])
    expect(response.parsed_body["data"].size).to eq(5)
  end

  it "leaves out discarded categories" do
    log_in(user)
    user.categories.find_by!(system_key: "travel").discard

    get "/api/v1/finance/categories"

    expect(response.parsed_body["data"].pluck("name")).not_to include("Viagem")
  end

  it "never shows the categories of another user" do
    other = create(:user)
    other.categories.create!(name: "Só do outro", kind: "expense")
    log_in(user)

    get "/api/v1/finance/categories"

    expect(response.parsed_body["data"].pluck("name")).not_to include("Só do outro")
  end
end
