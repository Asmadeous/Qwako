# Explicit allowlists for every record the API returns.
module JsonRenderers
  PUBLIC_LISTING_FIELDS = %i[
    id slug title address country currency description house_rules max_guests nightly_price_cents
    cleaning_charge_cents status featured property_type bedrooms beds bathrooms check_in_time check_out_time
    min_nights max_nights booking_type cancellation_policy licence_number review_count
  ].freeze
  # Shown to the owner, and to a guest once their stay is confirmed.
  PRIVATE_LISTING_FIELDS = %i[check_in_instructions wifi_details].freeze

  private
    def listing_json(listing)
      listing.slice(*PUBLIC_LISTING_FIELDS).merge(
        rating_average: listing.rating_average&.to_f,
        cancellation_policy_text: listing.cancellation_policy_text,
        photos: listing.current_photos.map(&:url),
        videos: listing.current_videos.map(&:url),
        amenities: listing.amenities.sort_by(&:name).map { |amenity| amenity_json(amenity) },
        category: listing.category && category_json(listing.category),
        map_area: listing.map_area
      )
    end

    def admin_listing_json(listing)
      listing_json(listing).merge(private_listing_details(listing))
    end

    # Check-in instructions, wifi and the exact map pin.
    def private_listing_details(listing)
      listing.slice(*PRIVATE_LISTING_FIELDS).merge(location: listing.pin)
    end

    def amenity_json(amenity)
      amenity.slice(:id, :key, :name)
    end

    def category_json(category)
      category.slice(:id, :name, :slug)
    end

    def booking_json(booking)
      json = booking.slice(
        :id, :status, :check_in, :check_out, :nights, :guests_count, :currency, :nightly_price_cents,
        :cleaning_charge_cents, :total_cents, :created_at, :requested_until, :cancelled_at, :cancel_reason
      ).merge(
        listing: listing_json(booking.listing),
        hold_expires_at: booking.hold_expires_at,
        guest_can_cancel: booking.guest_can_cancel?,
        guest_can_reschedule: booking.can_reschedule?(by_owner: false),
        cancel_refund_cents: booking.guest_can_cancel? ? booking.guest_refund_cents : 0,
        paid_cents: booking.paid_cents,
        refund_cents: booking.refunded_or_due_cents,
        refunded_cents: booking.payments.select { |p| p.succeeded? && p.refunded_at }.sum { |p| p.refund_cents.to_i },
        reviewable: booking.reviewable? && booking.review.nil?,
        review: booking.review && review_json(booking.review),
        review_links: booking.reviewable? ? ReviewLinks.all : {},
        conversation_id: booking.conversation&.id
      )
      json[:private_details] = private_listing_details(booking.listing) if booking.details_revealed?
      json
    end

    def review_json(review)
      review.slice(:id, :rating, :comment, :owner_reply, :hidden, :created_at).merge(
        author_name: review.author.name.split.first, listing_id: review.listing_id
      )
    end

    def receipt_payment_json(payment)
      payment.slice(:id, :reference, :amount_cents, :currency, :status, :channel, :paid_at, :refund_cents, :refunded_at)
        .merge(refund_due: payment.refund_due?)
    end

    def conversation_json(conversation, viewer)
      last = conversation.messages.last
      conversation.slice(:id, :subject, :last_message_at, :booking_id, :listing_id).merge(
        guest: { id: conversation.guest_id, name: conversation.guest_name, email: conversation.guest_email },
        visitor: conversation.visitor?,
        listing_title: conversation.listing&.title,
        unread: conversation.unread_for?(viewer),
        preview: last&.summary.to_s.truncate(120)
      )
    end

    def message_json(message)
      message.payload
    end

    def post_summary_json(post)
      post.slice(:id, :title, :slug, :excerpt, :cover_url, :published_at).merge(author: post.author&.name)
    end

    def notification_json(notification)
      notification.slice(:id, :kind, :title, :body, :url, :read_at, :created_at)
    end
end
