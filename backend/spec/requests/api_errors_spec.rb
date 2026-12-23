require "rails_helper"

RSpec.describe "API error contract", type: :request do
  describe "a record that is not found" do
    # No endpoint looks a record up by id yet, so the lookup is made to fail on the login route.
    before { allow(User).to receive(:find_by).and_raise(ActiveRecord::RecordNotFound) }

    it "is rendered as a problem" do
      post "/api/v1/session", params: { email: "ana@example.com", password: "correct-horse" }

      expect(response).to have_http_status(:not_found)
      expect(response.media_type).to eq("application/problem+json")
      expect(response.parsed_body).to eq(
        "type" => "about:blank",
        "title" => "Not found",
        "status" => 404,
        "detail" => "The requested resource was not found.",
        "code" => "not_found"
      )
    end

    it "is translated to Portuguese when Accept-Language asks for it" do
      post "/api/v1/session", params: { email: "ana@example.com", password: "correct-horse" },
                              headers: { "Accept-Language" => "pt-BR" }

      expect(response.parsed_body).to include(
        "title" => "Não encontrado",
        "detail" => "O recurso solicitado não foi encontrado."
      )
    end
  end
end
