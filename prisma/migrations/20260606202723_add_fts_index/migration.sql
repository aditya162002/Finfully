-- add a generated tsvector column that combines name, description, and search_keywords
-- this is what postgres uses for full-text search
ALTER TABLE products ADD COLUMN search_vector tsvector
  GENERATED ALWAYS AS (
    to_tsvector('english',
      coalesce(name, '') || ' ' ||
      coalesce(description, '') || ' ' ||
      coalesce(search_keywords, '')
    )
  ) STORED;

-- gin index on the tsvector — makes full-text queries very fast
-- without this postgres would do a slow sequential scan on every search
CREATE INDEX products_search_vector_gin ON products USING gin(search_vector);
