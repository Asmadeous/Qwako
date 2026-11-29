# New messages in one conversation, for its guest (or visitor) and the owner's team.
class ConversationChannel < ApplicationCable::Channel
  def subscribed
    conversation = Conversation.find_by(id: params[:id])
    allowed = conversation && (
      current_user&.team? ||
      (current_user && conversation.guest_id == current_user.id) ||
      (visitor_conversation && conversation.id == visitor_conversation.id)
    )
    return reject unless allowed

    stream_for conversation
  end
end
