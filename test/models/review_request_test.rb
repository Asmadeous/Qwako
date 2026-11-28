require "test_helper"

# After a stay, the guest is asked once to review it, here and on Google and Trustpilot.
class ReviewRequestTest < ActiveSupport::TestCase
  include ActionMailer::TestHelper

  setup do
    ENV["GOOGLE_REVIEW_URL"] = "https://g.page/r/tg-homes/review"
    ENV["TRUSTPILOT_REVIEW_URL"] = "https://www.trustpilot.com/evaluate/tg-homes.example"
    ENV["TRUSTPILOT_BCC"] = "tg-homes+abc@invite.trustpilot.com"
  end

  teardown { %w[GOOGLE_REVIEW_URL TRUSTPILOT_REVIEW_URL TRUSTPILOT_BCC].each { |key| ENV.delete(key) } }

  def past_stay(ended:, status: "confirmed")
    id = Booking.insert_all([ {
      listing_id: listings(:loft).id, guest_id: users(:ada).id, check_in: ended - 2, check_out: ended,
      guests_count: 1, nights: 2, nightly_price_cents: 10_000, cleaning_charge_cents: 0, total_cents: 20_000,
      currency: "KES", status:, created_at: Time.current, updated_at: Time.current
    } ], returning: :id).rows.first.first
    Booking.find(id)
  end

  test "a stay that just ended gets one review request with the Google and Trustpilot links" do
    booking = past_stay(ended: Time.zone.today - 1)

    assert_enqueued_emails(1) { Booking.send_review_requests! }
    assert booking.reload.review_requested_at
    assert_no_enqueued_emails { Booking.send_review_requests! }

    mail = BookingMailer.review_request(booking)
    assert_equal [ users(:ada).email ], mail.to
    assert_equal [ "tg-homes+abc@invite.trustpilot.com" ], mail.bcc
    assert_includes mail.html_part.body.to_s, "https://g.page/r/tg-homes/review"
    assert_includes mail.text_part.body.to_s, "https://www.trustpilot.com/evaluate/tg-homes.example"
    assert_includes mail.text_part.body.to_s, "/account/bookings/#{booking.id}"
  end

  test "upcoming, old, cancelled and already reviewed stays are not asked" do
    past_stay(ended: Time.zone.today + 3)
    past_stay(ended: Time.zone.today - 30)
    past_stay(ended: Time.zone.today - 2, status: "cancelled_by_guest")
    reviewed = past_stay(ended: Time.zone.today - 1)
    Review.insert_all([ { booking_id: reviewed.id, listing_id: reviewed.listing_id, author_id: users(:ada).id,
                          rating: 5, created_at: Time.current, updated_at: Time.current } ])

    assert_no_enqueued_emails { Booking.send_review_requests! }
  end

  test "without the links set, the email only links to the review form" do
    %w[GOOGLE_REVIEW_URL TRUSTPILOT_REVIEW_URL TRUSTPILOT_BCC].each { |key| ENV.delete(key) }
    mail = BookingMailer.review_request(past_stay(ended: Time.zone.today))
    assert_empty mail.bcc.to_a
    assert_not_includes mail.text_part.body.to_s, "Google"
    assert_not_includes mail.text_part.body.to_s, "Trustpilot"
  end
end
