# Messages between one guest and the owner's team, about a booking or a home.
# A visitor without an account can chat too: then the conversation holds
# their name, email and the digest of a private key kept in their browser.
class Conversation < ApplicationRecord
  belongs_to :guest, class_name: "User", optional: true
  belongs_to :listing, optional: true
  belongs_to :booking, optional: true
  has_many :messages, -> { order(:created_at) }, dependent: :destroy, inverse_of: :conversation

  validates :subject, presence: true, length: { maximum: 160 }
  validates :visitor_name, presence: true, length: { maximum: 80 }, unless: :guest
  validates :visitor_email, presence: true, length: { maximum: 254 },
    format: { with: URI::MailTo::EMAIL_REGEXP }, unless: :guest
  normalizes :visitor_email, with: ->(email) { email.strip.downcase }
  normalizes :visitor_name, with: ->(name) { name.squish }

  scope :visitor, -> { where(guest_id: nil) }

  def self.digest(token) = OpenSSL::Digest::SHA256.hexdigest(token.to_s)

  def self.find_by_visitor_token(token)
    token.present? ? find_by(visitor_token_digest: digest(token)) : nil
  end

  # A new private key for a visitor's chat; only its digest is kept, so the
  # key itself is handed to the visitor's browser once and never again.
  def assign_visitor_token
    SecureRandom.base58(32).tap { |token| self.visitor_token_digest = self.class.digest(token) }
  end

  def visitor? = guest_id.nil?
  def guest_name = guest&.name || visitor_name
  def guest_email = guest&.email || visitor_email

  # Messages from the owner's team the guest or visitor hasn't seen yet.
  def unread_count_for_guest
    replies = messages.where.not(sender_id: nil).joins(:sender).where(users: { role: User::TEAM_ROLES })
    guest_read_at ? replies.where("messages.created_at > ?", guest_read_at).count : replies.count
  end

  def mark_read_by_guest!
    update_columns(guest_read_at: Time.current)
  end

  def unread_for?(user)
    read_at = user.team? ? owner_read_at : guest_read_at
    read_at.nil? || read_at < last_message_at
  end

  def mark_read_by!(user)
    update_columns(user.team? ? { owner_read_at: Time.current } : { guest_read_at: Time.current })
  end

  # Adds a message (text, files or both) and tells the other side. A nil
  # sender is the visitor of a visitor chat.
  def post!(sender, body, files: [])
    message = transaction do
      msg = messages.create!(sender:, body:, files:)
      update!(last_message_at: msg.created_at, **(sender&.team? ? { owner_read_at: msg.created_at } : { guest_read_at: msg.created_at }))
      msg
    end
    Notify.new_message(message)
    message
  end
end
