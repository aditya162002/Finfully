// shared types used by the api, search layer, and frontend

export interface ProductFilters {
  query?:         string;       // keyword text
  category?:      string;
  subcategory?:   string;
  brand?:         string;
  color?:         string;
  room?:          string;
  priceMin?:      number;
  priceMax?:      number;
  ratingMin?:     number;
  availability?:  string;       // "in_stock" | "low_stock" | "out_of_stock"
  catalogStatus?: string;       // "Current" | "Non Current"
  isActive?:      boolean;
}

export interface SearchRequest {
  query:   string;
  mode:    "keyword" | "natural";
  filters: ProductFilters;
  page:    number;
  limit:   number;
  sort:    "relevance" | "price_asc" | "price_desc" | "rating" | "newest";
}

export interface ProductSummary {
  id:           number;
  skuId:        string;
  name:         string;
  category:     string;
  subcategory:  string;
  brand:        string;
  priceInr:     number;
  rating:       number;
  reviewCount:  number;
  availability: string;
  color:        string;
  room:         string;
  style:        string;
  description:  string;
  isActive:     boolean;
  catalogStatus: string;
}

export interface SearchResponse {
  results:           ProductSummary[];
  total:             number;
  page:              number;
  totalPages:        number;
  aiUsed:            boolean;
  aiInterpretation?: AiInterpretation;
  responseTimeMs:    number;
}

// what the llm extracted from the natural language query
export interface AiInterpretation {
  category?:      string;
  subcategory?:   string;
  brand?:         string;
  color?:         string;
  room?:          string;
  priceMin?:      number;
  priceMax?:      number;
  ratingMin?:     number;
  availability?:  string;
  catalogStatus?: string;
  keywords?:      string[];
  fromCache:      boolean;
}
