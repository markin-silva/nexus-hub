class User < ApplicationRecord
  has_secure_password

  has_many :accounts, dependent: :destroy
  has_many :categories, dependent: :destroy

  after_create { Category.create_defaults_for(self) }

  normalizes :email, with: ->(email) { email.strip.downcase }

  validates :email, presence: true, uniqueness: true,
                    format: { with: URI::MailTo::EMAIL_REGEXP }
  validates :password, length: { minimum: 8 }, allow_nil: true
  # IANA identifier (ADR-0016). It decides what "today" is and where months start and end.
  validates :time_zone, inclusion: { in: ->(_user) { TZInfo::Timezone.all_identifiers } }
end
