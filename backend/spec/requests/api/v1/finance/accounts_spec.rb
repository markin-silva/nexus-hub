require "rails_helper"

RSpec.describe "Finance accounts", type: :request do
  let(:password) { "correct-horse" }
  let(:user) { create(:user, password: password) }

  def log_in(account_owner)
    post "/api/v1/session", params: { email: account_owner.email, password: password }
  end

  def account_json(account, balance: account.opening_balance_minor)
    {
      "id" => account.id, "name" => account.name, "kind" => account.kind, "currency" => account.currency,
      "opening_balance_minor" => account.opening_balance_minor,
      "balance_minor" => balance, "projected_balance_minor" => balance
    }
  end

  describe "without a session" do
    it "answers every endpoint with a 401 problem" do
      get "/api/v1/finance/accounts"
      expect(response).to have_http_status(:unauthorized)

      post "/api/v1/finance/accounts", params: { name: "Nubank", kind: "checking", currency: "BRL" }
      expect(response).to have_http_status(:unauthorized)
    end
  end

  describe "GET /api/v1/finance/accounts" do
    before { log_in(user) }

    it "lists the accounts of the current user with their balances" do
      checking = create(:account, user: user, opening_balance_minor: 150_000)
      pocket = create(:account, :pocket, user: user, name: "Reserva", opening_balance_minor: 1_000_000)

      get "/api/v1/finance/accounts"

      expect(response).to have_http_status(:ok)
      expect(response.parsed_body).to eq("data" => [ account_json(checking), account_json(pocket) ])
    end

    it "leaves out archived accounts and accounts of other users" do
      create(:account, user: user, name: "Antiga").discard
      create(:account, name: "De outro usuário")
      kept = create(:account, user: user)

      get "/api/v1/finance/accounts"

      expect(response.parsed_body["data"].pluck("id")).to eq([ kept.id ])
    end

    it "accepts a projection date" do
      create(:account, user: user)

      get "/api/v1/finance/accounts", params: { projected_until: "2027-03-31" }

      expect(response).to have_http_status(:ok)
    end

    it "rejects a malformed projection date as a problem" do
      get "/api/v1/finance/accounts", params: { projected_until: "next month" }

      expect(response).to have_http_status(:bad_request)
      expect(response.media_type).to eq("application/problem+json")
      expect(response.parsed_body).to include(
        "code" => "invalid_parameter",
        "title" => "Invalid parameter",
        "errors" => { "projected_until" => [ "is invalid" ] }
      )
    end
  end

  describe "POST /api/v1/finance/accounts" do
    before { log_in(user) }

    it "creates an account for the current user" do
      post "/api/v1/finance/accounts",
           params: { name: "Nubank", kind: "checking", currency: "brl", opening_balance_minor: 150_000 }

      expect(response).to have_http_status(:created)
      created = user.accounts.find_by!(name: "Nubank")
      expect(response.parsed_body).to eq(account_json(created))
      expect(created.currency).to eq("BRL")
    end

    it "defaults the opening balance to zero" do
      post "/api/v1/finance/accounts", params: { name: "Carteira", kind: "checking", currency: "BRL" }

      expect(response.parsed_body["opening_balance_minor"]).to eq(0)
    end

    it "rejects invalid fields as a validation problem" do
      post "/api/v1/finance/accounts",
           params: { name: "", kind: "credit", currency: "XXX", opening_balance_minor: "12.5" }

      expect(response).to have_http_status(:unprocessable_content)
      expect(response.parsed_body["errors"].keys).to match_array(%w[name kind currency opening_balance_minor])
    end

    it "rejects a duplicate name" do
      create(:account, user: user, name: "Nubank")

      post "/api/v1/finance/accounts", params: { name: "nubank", kind: "checking", currency: "BRL" }

      expect(response.parsed_body["errors"]).to eq("name" => [ "has already been taken" ])
    end

    it "translates validation errors to Portuguese" do
      post "/api/v1/finance/accounts", params: { name: "Nubank", kind: "checking", currency: "XXX" },
                                       headers: { "Accept-Language" => "pt-BR" }

      expect(response.parsed_body["errors"]).to eq("currency" => [ "não está incluído na lista" ])
    end
  end

  describe "GET /api/v1/finance/accounts/:id" do
    before { log_in(user) }

    it "returns the account" do
      account = create(:account, user: user, opening_balance_minor: 42)

      get "/api/v1/finance/accounts/#{account.id}"

      expect(response.parsed_body).to eq(account_json(account))
    end

    it "answers 404 for an account of another user, as if it did not exist" do
      other = create(:account)

      get "/api/v1/finance/accounts/#{other.id}"

      expect(response).to have_http_status(:not_found)
      expect(response.parsed_body["code"]).to eq("not_found")
    end

    it "answers 404 for an archived account" do
      archived = create(:account, user: user).tap(&:discard)

      get "/api/v1/finance/accounts/#{archived.id}"

      expect(response).to have_http_status(:not_found)
    end
  end

  describe "PATCH /api/v1/finance/accounts/:id" do
    before { log_in(user) }

    it "updates the account" do
      account = create(:account, user: user, name: "Nubank")

      patch "/api/v1/finance/accounts/#{account.id}", params: { name: "Nubank Conta", kind: "pocket" }

      expect(response).to have_http_status(:ok)
      expect(account.reload).to have_attributes(name: "Nubank Conta", kind: "pocket")
    end

    it "ignores the currency and the opening balance, which are fixed at creation" do
      account = create(:account, user: user, currency: "BRL", opening_balance_minor: 100)

      patch "/api/v1/finance/accounts/#{account.id}",
            params: { name: "Novo nome", currency: "USD", opening_balance_minor: 999 }

      expect(response).to have_http_status(:ok)
      expect(account.reload).to have_attributes(name: "Novo nome", currency: "BRL", opening_balance_minor: 100)
    end

    it "rejects invalid changes" do
      account = create(:account, user: user)

      patch "/api/v1/finance/accounts/#{account.id}", params: { name: "" }

      expect(response).to have_http_status(:unprocessable_content)
    end

    it "answers 404 for an account of another user and leaves it untouched" do
      other = create(:account, name: "Original")

      patch "/api/v1/finance/accounts/#{other.id}", params: { name: "Invadida" }

      expect(response).to have_http_status(:not_found)
      expect(other.reload.name).to eq("Original")
    end
  end

  describe "DELETE /api/v1/finance/accounts/:id" do
    before { log_in(user) }

    it "archives the account instead of deleting the row" do
      account = create(:account, user: user)

      delete "/api/v1/finance/accounts/#{account.id}"

      expect(response).to have_http_status(:no_content)
      expect(account.reload).to be_discarded
    end

    it "answers 404 for an account of another user and leaves it untouched" do
      other = create(:account)

      delete "/api/v1/finance/accounts/#{other.id}"

      expect(response).to have_http_status(:not_found)
      expect(other.reload).not_to be_discarded
    end
  end
end
