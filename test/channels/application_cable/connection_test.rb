require "test_helper"

class ApplicationCable::ConnectionTest < ActionCable::Connection::TestCase
  test "a signed-in user connects with a cable token" do
    session = users(:ada).sessions.create!
    connect params: { token: session.cable_token }
    assert_equal users(:ada), connection.current_user
  end

  test "a visitor connects with their chat's key" do
    conversation = Conversation.new(visitor_name: "Wanjiru", visitor_email: "w@example.com", subject: "Question",
      last_message_at: Time.current)
    key = conversation.assign_visitor_token
    conversation.save!
    connect params: { visitor: key }
    assert_nil connection.current_user
    assert_equal conversation, connection.visitor_conversation
  end

  test "anyone else is turned away" do
    assert_reject_connection { connect params: { token: "forged", visitor: "wrong" } }
  end
end
