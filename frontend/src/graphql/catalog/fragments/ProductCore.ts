import { gql } from "@apollo/client";

export const PRODUCT_CORE_FRAGMENT = gql`
  fragment ProductCore on Product {
    id
    sku
    type
    name
    price
    urlKey
    baseImageUrl
    minimumPrice
    specialPrice
    isSaleable
    featured
    new
    regularMinimumPrice
    superAttributeOptions
    reviews(first: 50) {
      totalCount
      edges {
        node {
          rating
          status
        }
      }
    }
  }
`;
