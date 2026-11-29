module ApplicationCable
  # The websocket signs in with the session cookie (same address as the API)
  # or a cable token from the signed-in user's details (the live site, where
  # the socket goes straight to the API). Only confirmed, open accounts count.
  # A visitor without an account connects with their chat's private key.
  class Connection < ActionCable::Connection::Base
    identified_by :current_user, :visitor_conversation

    def connect
      self.current_user = find_verified_user
      self.visitor_conversation = Conversation.visitor.find_by_visitor_token(request.params[:visitor]) unless current_user
      reject_unauthorized_connection unless current_user || visitor_conversation
    end

    private
      def find_verified_user
        id = cookies.signed[:session_id]
        session = id ? Session.includes(:user).find_by(id:) : Session.from_cable_token(request.params[:token])
        user = session&.user
        user if user&.email_verified? && !user.deleted?
      end
  end
end
