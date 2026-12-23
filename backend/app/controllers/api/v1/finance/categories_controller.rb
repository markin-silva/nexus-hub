module Api
  module V1
    module Finance
      class CategoriesController < ApplicationController
        def index
          categories = current_user.categories.kept.ordered
          categories = categories.where(kind: params[:kind].to_s) if params[:kind].present?

          render json: CategoryBlueprint.render(categories, root: :data)
        end
      end
    end
  end
end
