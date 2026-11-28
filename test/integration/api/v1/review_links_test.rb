require "test_helper"

# Once a stay is over, the guest's booking page offers the Google and Trustpilot review links.
class Api::V1::ReviewLinksTest < ActionDispatch::IntegrationTest
  setup { ENV["GOOGLE_REVIEW_URL"] = "https://g.page/r/tg-homes/review" }
  teardown { ENV.delete("GOOGLE_REVIEW_URL") }

  def booking_ending(day)
    id = Booking.insert_all([ {
      listing_id: listings(:loft).id, guest_id: users(:ada).id, check_in: day - 2, check_out: day, guests_count: 1,
      nights: 2, nightly_price_cents: 10_000, cleaning_charge_cents: 0, total_cents: 20_000, currency: "KES",
      status: "confirmed", created_at: Time.current, updated_at: Time.current
    } ], returning: :id).rows.first.first
    Booking.find(id)
  end

  test "a finished stay carries the review links that are set, an upcoming one none" do
    sign_in_as users(:ada)

    get api_v1_booking_path(booking_ending(Time.zone.today - 1)), as: :json
    assert_equal({ "google" => "https://g.page/r/tg-homes/review" }, response.parsed_body.dig("booking", "review_links"))

    get api_v1_booking_path(booking_ending(Time.zone.today + 10)), as: :json
    assert_equal({}, response.parsed_body.dig("booking", "review_links"))
  end
end
