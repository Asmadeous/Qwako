# The sitemap and robots.txt for search engines. The client's host rewrites
# /sitemap.xml and /robots.txt here; links use the site's public address.
class SitemapsController < ApplicationController
  allow_unauthenticated_access

  PAGES = %w[/ /homes /blog /contact /privacy /terms].freeze
  PRIVATE = %w[/account /login /register /forgot-password /reset-password /verify-email /newsletter].freeze

  def show
    entries = PAGES.map { |path| [ path, nil ] } +
      Listing.published.kept.order(:created_at).pluck(:id, :updated_at).map { |id, at| [ "/place/#{id}", at ] } +
      Post.published.order(published_at: :desc).pluck(:slug, :updated_at).map { |slug, at| [ "/blog/#{slug}", at ] }

    urls = entries.map do |path, updated_at|
      lastmod = updated_at ? "<lastmod>#{updated_at.to_date.iso8601}</lastmod>" : ""
      "<url><loc>#{ERB::Util.html_escape(base + path)}</loc>#{lastmod}</url>"
    end
    render xml: <<~XML
      <?xml version="1.0" encoding="UTF-8"?>
      <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
      #{urls.join("\n")}
      </urlset>
    XML
  end

  def robots
    disallowed = PRIVATE.map { |path| "Disallow: #{path}" }.join("\n")
    render plain: "User-agent: *\n#{disallowed}\n\nSitemap: #{base}/sitemap.xml\n"
  end

  private
    def base = app_url.chomp("/")
end
