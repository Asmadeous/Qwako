# Visitors without an account can chat from the website. Their conversation
# carries their name, email and a private key kept in their browser (stored
# here only as a SHA-256 digest); their messages have no sender account.
class AddVisitorChats < ActiveRecord::Migration[8.1]
  def change
    change_column_null :conversations, :guest_id, true
    add_column :conversations, :visitor_name, :string
    add_column :conversations, :visitor_email, :string
    add_column :conversations, :visitor_token_digest, :string
    add_index :conversations, :visitor_token_digest, unique: true
    add_check_constraint :conversations, "guest_id IS NOT NULL OR (visitor_email IS NOT NULL AND visitor_token_digest IS NOT NULL)",
      name: "conversations_guest_or_visitor"
    change_column_null :messages, :sender_id, true
  end
end
