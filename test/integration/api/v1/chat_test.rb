require "test_helper"

# The chat window on the public pages: visitors without an account and
# signed-in guests, and the owner's side in the Inbox.
class Api::V1::ChatTest < ActionDispatch::IntegrationTest
  include ActionMailer::TestHelper

  test "a visitor chats without an account, the team is told and the reply reaches them" do
    get api_v1_chat_path, as: :json
    assert_response :ok
    assert_nil response.parsed_body["conversation"]

    post api_v1_chat_path, params: { name: "Wanjiru", email: "Wanjiru@Example.com ", body: "Is Githii free at Christmas?",
      listing_id: listings(:cottage).id }, as: :json
    assert_response :created
    token = response.parsed_body["token"]
    assert token.present?
    conversation = Conversation.find(response.parsed_body.dig("conversation", "id"))
    assert conversation.visitor?
    assert_equal "wanjiru@example.com", conversation.visitor_email
    assert_equal "Question about #{listings(:cottage).title}", conversation.subject
    assert_equal "Message from Wanjiru", users(:owner).notifications.order(:created_at).last.title

    # The key is the only way back in.
    get api_v1_chat_path, headers: { "X-Chat-Token" => token }, as: :json
    assert_equal 1, response.parsed_body["messages"].size
    get api_v1_chat_path, headers: { "X-Chat-Token" => "wrong" }, as: :json
    assert_nil response.parsed_body["conversation"]

    # The owner answers from the Inbox; the visitor sees it unread, then reads it.
    sign_in_as users(:owner)
    get api_v1_admin_conversations_path, as: :json
    row = response.parsed_body["conversations"].find { |c| c["id"] == conversation.id }
    assert_equal({ "id" => nil, "name" => "Wanjiru", "email" => "wanjiru@example.com" }, row["guest"])
    assert row["visitor"]
    assert_enqueued_email_with NoticeMailer, :visitor_reply, args: ->(args) { args.first == conversation } do
      post api_v1_admin_conversation_messages_path(conversation), params: { body: "Yes, it is." }, as: :json
    end
    assert_response :created
    delete api_v1_session_path

    get api_v1_chat_path, headers: { "X-Chat-Token" => token }, as: :json
    assert_equal 1, response.parsed_body["unread_count"]
    assert_equal [ false, true ], response.parsed_body["messages"].map { |m| m["from_owner"] }
    post read_api_v1_chat_path, headers: { "X-Chat-Token" => token }, as: :json
    get api_v1_chat_path, headers: { "X-Chat-Token" => token }, as: :json
    assert_equal 0, response.parsed_body["unread_count"]

    # Later messages go to the same chat.
    post api_v1_chat_path, params: { body: "Thank you!" }, headers: { "X-Chat-Token" => token }, as: :json
    assert_response :created
    assert_nil response.parsed_body["token"]
    assert_equal 3, conversation.messages.count
  end

  test "a visitor's first message needs a name and a valid email" do
    post api_v1_chat_path, params: { name: "", email: "not-an-email", body: "Hello" }, as: :json
    assert_response :unprocessable_content
    assert_equal %w[visitor_email visitor_name], response.parsed_body.dig("error", "details").keys.sort
    assert_equal 0, Conversation.visitor.count
  end

  test "a signed-in guest's chat is their general conversation" do
    sign_in_as users(:ada)
    post api_v1_chat_path, params: { body: "Hello" }, as: :json
    assert_response :created
    assert_nil response.parsed_body["token"]
    conversation = Conversation.find(response.parsed_body.dig("conversation", "id"))
    assert_equal users(:ada), conversation.guest

    post api_v1_chat_path, params: { body: "Again" }, as: :json
    assert_equal conversation.id, response.parsed_body.dig("conversation", "id")
  end

  test "the team answers from the Inbox, not the chat window" do
    sign_in_as users(:owner)
    post api_v1_chat_path, params: { body: "Hello" }, as: :json
    assert_error :forbidden, "forbidden"
  end

  test "signed-in details carry a cable token for the session" do
    sign_in_as users(:ada)
    get api_v1_session_path, as: :json
    token = response.parsed_body.dig("user", "cable_token") || response.parsed_body["cable_token"]
    assert token.present?, response.parsed_body.inspect
    assert_equal users(:ada), Session.from_cable_token(token).user
    assert_nil Session.from_cable_token("forged")
  end
end
