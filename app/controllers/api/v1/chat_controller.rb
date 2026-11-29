module Api
  module V1
    # The chat window on every public page. A signed-in guest chats from their
    # account. A visitor gives their name and email with the first message and
    # gets back a private key; their browser sends it in X-Chat-Token after
    # that. Either way the chat lands in the owner's Inbox.
    class ChatController < ApplicationController
      allow_unauthenticated_access
      rate_limit to: 30, within: 10.minutes, only: :create, with: -> { render_rate_limited }
      before_action :refuse_team, only: :create

      def show
        render json: chat_json(find_conversation)
      end

      def create
        conversation = find_conversation
        token = nil
        unless conversation
          conversation = build_conversation
          token = conversation.assign_visitor_token if conversation.visitor?
          return render_validation_errors(conversation) unless conversation.valid?
        end

        message = Message.new(conversation:, sender: Current.user, body: params[:body].to_s)
        return render_validation_errors(message) unless message.valid?

        conversation.save! if conversation.new_record?
        message = conversation.post!(Current.user, message.body)
        render json: chat_json(conversation).merge(message: message.payload, token:).compact, status: :created
      end

      # The guest or visitor opened the window: their unread count goes to 0.
      def read
        find_conversation&.mark_read_by_guest!
        head :no_content
      end

      private
        def refuse_team
          render_error(:forbidden, "Answer guests from the Inbox.", status: :forbidden) if authenticated? && Current.user.team?
        end

        def find_conversation
          if authenticated?
            return nil if Current.user.team?

            Current.user.conversations.where(booking_id: nil, listing_id: nil).order(:created_at).first
          else
            Conversation.visitor.find_by_visitor_token(request.headers["X-Chat-Token"])
          end
        end

        # The first message names the home when it's sent from that home's page.
        def build_conversation
          listing = Listing.published.kept.find_by(id: params[:listing_id]) if params[:listing_id].present?
          subject = listing ? "Question about #{listing.title}" : "Question for TG-Homes"
          if authenticated?
            Conversation.new(guest: Current.user, subject:, last_message_at: Time.current)
          else
            Conversation.new(visitor_name: params[:name].to_s, visitor_email: params[:email].to_s, subject:,
              last_message_at: Time.current)
          end
        end

        def chat_json(conversation)
          return { conversation: nil, messages: [], unread_count: 0 } unless conversation

          {
            conversation: { id: conversation.id, subject: conversation.subject, name: conversation.guest_name },
            messages: conversation.messages.includes(:sender, files_attachments: :blob).last(100).map(&:payload),
            unread_count: conversation.unread_count_for_guest
          }
        end
    end
  end
end
