# Homes shown on the site as "coming soon": listed, but never bookable.
class AddComingSoonListingStatus < ActiveRecord::Migration[8.1]
  def up
    remove_check_constraint :listings, name: "listings_status_valid"
    add_check_constraint :listings, "status IN ('draft', 'published', 'unlisted', 'coming_soon')", name: "listings_status_valid"
  end

  def down
    execute "UPDATE listings SET status = 'draft' WHERE status = 'coming_soon'"
    remove_check_constraint :listings, name: "listings_status_valid"
    add_check_constraint :listings, "status IN ('draft', 'published', 'unlisted')", name: "listings_status_valid"
  end
end
