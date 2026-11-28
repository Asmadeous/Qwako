# Where guests can also review TG-Homes: its Google Business Profile and its
# Trustpilot page, set on the server. Links that aren't set are left out.
module ReviewLinks
  def self.all
    { google: ENV["GOOGLE_REVIEW_URL"].presence, trustpilot: ENV["TRUSTPILOT_REVIEW_URL"].presence }.compact
  end
end
