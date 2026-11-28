# The guest's confirmation and receipt for a paid stay.
class BookingMailer < ApplicationMailer
  helper_method :money

  def receipt(booking)
    @booking = booking
    @listing = booking.listing
    @payments = booking.payments.select(&:succeeded?)
    @url = "#{Notify.app_url}/account/bookings/#{booking.id}"
    mail to: booking.guest.email, subject: "Thank you for booking: #{@listing.title} is confirmed | TG-Homes"
  end

  # After the stay: asks the guest to review it here, on Google and on Trustpilot.
  # TRUSTPILOT_BCC (Trustpilot's automatic feedback address) gets a copy, so
  # Trustpilot can send its own invitation.
  def review_request(booking)
    @booking = booking
    @listing = booking.listing
    @url = "#{Notify.app_url}/account/bookings/#{booking.id}"
    @links = ReviewLinks.all
    mail to: booking.guest.email, bcc: ENV["TRUSTPILOT_BCC"].presence,
         subject: "How was your stay at #{@listing.title}? | TG-Homes"
  end

  private
    def money(cents, currency = @booking.currency)
      Notify.format_money(cents, currency)
    end
end
