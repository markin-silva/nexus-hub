module Api
  module V1
    class UsersController < ApplicationController
      skip_before_action :require_login

      def create
        user = User.create!(user_params)

        login(user)
        render json: UserBlueprint.render(user), status: :created
      end

      private

      def user_params
        params.permit(:email, :password, :password_confirmation)
      end
    end
  end
end
