# The user as the API shows it: only what the frontend needs. Signup, login and /me answer
# with this same shape. Add a `view` here when a screen needs more, instead of widening it.
class UserBlueprint < Blueprinter::Base
  identifier :id

  fields :email, :time_zone
end
