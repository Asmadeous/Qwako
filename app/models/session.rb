class Session < ApplicationRecord
  belongs_to :user

  # The live-updates websocket runs on the API's own address, where the
  # site's sign-in cookie doesn't reach, so it signs in with this instead.
  # It names the session, so signing out ends it too.
  def cable_token = self.class.cable_verifier.generate(id, expires_in: 30.days)

  def self.from_cable_token(token)
    id = token.present? && cable_verifier.verified(token)
    id ? includes(:user).find_by(id:) : nil
  end

  def self.cable_verifier = Rails.application.message_verifier(:cable)
end
