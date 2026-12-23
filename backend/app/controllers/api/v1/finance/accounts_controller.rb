module Api
  module V1
    module Finance
      class AccountsController < ApplicationController
        def index
          accounts = current_user.accounts.kept.ordered.to_a

          render json: AccountBlueprint.render(accounts, root: :data, balances: balances_for(accounts))
        end

        def show
          render_account(find_account)
        end

        def create
          render_account(current_user.accounts.create!(create_params), status: :created)
        end

        def update
          account = find_account
          account.update!(update_params)

          render_account(account)
        end

        def destroy
          find_account.discard

          head :no_content
        end

        private

        def find_account
          current_user.accounts.kept.find(params[:id])
        end

        def create_params
          params.permit(:name, :kind, :currency, :opening_balance_minor)
        end

        # The currency and the opening balance are fixed when the account is created.
        def update_params
          params.permit(:name, :kind)
        end

        def render_account(account, status: :ok)
          render json: AccountBlueprint.render(account, balances: balances_for([ account ])), status: status
        end

        def balances_for(accounts)
          AccountBalancesQuery.new(accounts, projected_until: projected_until).call
        end

        # The projection runs up to this date: the end of the current month in the user's time
        # zone, unless `projected_until=YYYY-MM-DD` says otherwise.
        def projected_until
          @projected_until ||=
            if params[:projected_until].present?
              Date.iso8601(params[:projected_until].to_s)
            else
              Time.use_zone(current_user.time_zone) { Time.zone.today.end_of_month }
            end
        rescue Date::Error
          raise ApiErrors::InvalidParameter, "projected_until"
        end
      end
    end
  end
end
