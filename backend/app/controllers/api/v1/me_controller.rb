module Api
  module V1
    class MeController < ApplicationController
      def show
        render json: UserBlueprint.render(current_user)
      end

      def update
        current_user.update!(params.permit(:time_zone))
        render json: UserBlueprint.render(current_user)
      end
    end
  end
end
