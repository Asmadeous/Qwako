require "test_helper"

# Search engines get a sitemap of the public pages and a robots.txt pointing at it.
class SitemapsTest < ActionDispatch::IntegrationTest
  setup { ENV["APP_URL"] = "https://homes.example" }
  teardown { ENV.delete("APP_URL") }

  test "the sitemap lists the public pages, published homes and published posts" do
    Post.create!(title: "Out now", slug: "out-now", body: "x", published_at: 1.day.ago)
    Post.create!(title: "Not yet", slug: "not-yet", body: "x")

    get sitemap_path
    assert_response :ok
    assert_equal "application/xml", response.media_type
    assert_includes response.body, "<loc>https://homes.example/</loc>"
    assert_includes response.body, "<loc>https://homes.example/homes</loc>"
    assert_includes response.body, "<loc>https://homes.example/place/#{listings(:loft).id}</loc>"
    assert_not_includes response.body, listings(:hidden).id
    assert_includes response.body, "<loc>https://homes.example/blog/out-now</loc>"
    assert_not_includes response.body, "not-yet"
  end

  test "robots.txt keeps crawlers out of accounts and points at the sitemap" do
    get robots_path
    assert_response :ok
    assert_includes response.body, "Disallow: /account"
    assert_includes response.body, "Sitemap: https://homes.example/sitemap.xml"
  end
end
