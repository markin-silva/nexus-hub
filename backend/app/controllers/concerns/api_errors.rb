module ApiErrors
  extend ActiveSupport::Concern

  # Problem Details (RFC 9457). Every error response from the API uses this shape.
  PROBLEM_CONTENT_TYPE = "application/problem+json".freeze

  # Raised by a controller when a query parameter cannot be used (a malformed date, say).
  class InvalidParameter < StandardError
    attr_reader :name

    def initialize(name)
      @name = name
      super("Invalid parameter: #{name}")
    end
  end

  included do
    rescue_from ActiveRecord::RecordInvalid, with: :render_validation_error
    rescue_from ActionController::ParameterMissing, with: :render_bad_request
    rescue_from ActiveRecord::RecordNotFound, with: :render_not_found
    rescue_from InvalidParameter, with: :render_invalid_parameter
  end

  private

  def render_problem(status:, code:, detail: nil, errors: nil)
    status_code = Rack::Utils.status_code(status)
    body = {
      type: "about:blank",
      title: I18n.t("errors.#{code}.title", default: Rack::Utils::HTTP_STATUS_CODES.fetch(status_code)),
      status: status_code,
      detail: detail || I18n.t("errors.#{code}.detail", default: nil),
      code: code,
      errors: errors
    }
    render json: body.compact, status: status_code, content_type: PROBLEM_CONTENT_TYPE
  end

  # Rescue handlers run after switch_locale has restored the default locale, so every
  # message (title, detail and field errors) is built again under the request locale.
  def render_validation_error(exception)
    I18n.with_locale(requested_locale) do
      render_problem(
        status: :unprocessable_content,
        code: "validation_failed",
        errors: exception.record.errors.to_hash
      )
    end
  end

  def render_bad_request(exception)
    I18n.with_locale(requested_locale) do
      render_problem(status: :bad_request, code: "bad_request", detail: exception.message)
    end
  end

  # A record that does not exist, or that belongs to another user, looks the same: scoped
  # lookups through current_user raise RecordNotFound, so ownership is never leaked (ADR-0016).
  def render_not_found(_exception)
    I18n.with_locale(requested_locale) do
      render_problem(status: :not_found, code: "not_found")
    end
  end

  def render_invalid_parameter(exception)
    I18n.with_locale(requested_locale) do
      render_problem(
        status: :bad_request,
        code: "invalid_parameter",
        errors: { exception.name => [ I18n.t("errors.messages.invalid") ] }
      )
    end
  end
end
