# frozen_string_literal: true

require "minitest/autorun"
require_relative "generate"

class ResearchKnowledgeTest < Minitest::Test
  def setup
    @config, @author, @data = ResearchKnowledge.sources
  end

  def result
    ResearchKnowledge.render(@config, @author, @data)
  end

  def test_topic_contract_and_reproducibility
    topics = JSON.parse(result)
    assert_equal %w[research publications projects awards-news teaching cv contact], topics.keys
    assert topics.values.all? { |v| v.is_a?(String) && !v.strip.empty? }
    assert_equal result, ResearchKnowledge.render(*ResearchKnowledge.sources)
  end

  def test_only_allowlisted_fields_contribute
    original = result
    @author["notes"] = "unlisted value"
    @config["unlisted"] = "unlisted value"
    @data.each_value { |rows| rows.each { |row| row["citation_count"] = 765 } }
    @data["news"] << { "date" => "TODO", "text" => "unconfirmed milestone" }
    @data["teaching"].first["semester"] = "TBD"
    assert_equal original, result
  end

  def test_review_status_is_not_promoted_even_with_a_doi
    row = { "status" => "Under Review", "title" => "A study", "authors" => "A. Researcher",
            "venue" => "A journal", "year" => 2026, "doi" => "10.1234/example" }
    line = ResearchKnowledge.publication(row)
    assert_match(/\AUnder review at A journal/, line)
    refute_match(/published/i, line)
    assert_raises(ArgumentError) { ResearchKnowledge.publication(row.reject { |k, _| %w[status doi].include?(k) }) }
  end

  def test_cv_is_only_a_public_link
    assert_includes JSON.parse(result).fetch("cv"), @config.fetch("url") + @author.fetch("cv")
    @author["cv"] = "../unlisted.pdf"
    assert_raises(ArgumentError) { result }
  end

  def test_volume_year_is_distinct_from_online_publication
    row = @data.fetch("publications").first.merge(
      "year" => 2027, "volume" => "209", "issue" => nil, "pages" => "107291",
      "online" => "December 2026"
    )
    assert_includes ResearchKnowledge.publication(row), "(2027), 209, 107291. Online December 2026."
    refute_includes ResearchKnowledge.publication(row.merge("status" => "Under Review")), "Online"
  end

  def test_published_takeaway_and_public_education_are_searchable
    topics = JSON.parse(result)
    assert_includes topics["publications"], @data["publications"].first.fetch("takeaway")
    assert_includes topics["cv"], @data["education"].last.fetch("school")
    assert_includes topics["awards-news"], @data["talks"].first.fetch("meeting")
    @data["talks"].each do |talk|
      assert_includes topics["awards-news"], talk["number"] if talk["number"]
      assert_includes topics["awards-news"], talk["authors"].delete("*") if talk["authors"]
    end
    @data["teaching"].each do |course|
      assert_includes topics["teaching"], course.fetch("title")
    end
    @data["publications"].last["takeaway"] = "Do not export unpublished results"
    refute_includes result, "Do not export unpublished results"
  end

  def test_prose_fails_closed_on_placeholders_paths_and_counts
    ["TODO: add later", "see ../draft", "see images/draft.png", "cited by 40", "12 citations"].each do |value|
      assert_raises(ArgumentError) { ResearchKnowledge.prose(value) }
    end
  end
end
