// GraphQL schema for the store. The types mirror the tables in src/lib/schema.mjs,
// and every field is resolved from PostgreSQL - nothing here is a fixed fixture.
export const typeDefs = /* GraphQL */ `
  "A book in the catalog (table: books)."
  type Book {
    id: ID!
    title: String!
    author: String!
    category: String!
    price: Float!
    rating: Float
    badge: String
    stock: Int!
    image: String
    description: String
    createdAt: String
    updatedAt: String
  }

  "A customer account (table: users). The password hash is never exposed."
  type User {
    id: ID!
    name: String!
    email: String!
    phone: String
    address: String
    city: String
    createdAt: String
  }

  "One line of an order. Kept as JSONB on the order row."
  type OrderItem {
    bookId: ID
    title: String
    price: Float
    quantity: Int
    image: String
  }

  type ShippingAddress {
    address: String
    city: String
  }

  "An order (table: orders)."
  type Order {
    id: ID!
    orderId: String!
    customerName: String
    customerEmail: String
    phone: String
    shippingAddress: ShippingAddress!
    items: [OrderItem!]!
    itemsCount: Int!
    amount: Float!
    paymentMethod: String!
    cardLabel: String
    status: String!
    createdAt: String
    updatedAt: String
  }

  "One category with the number of titles in it (from a GROUP BY, not counted in JS)."
  type CategoryCount {
    category: String!
    titles: Int!
    stock: Int!
  }

  "Store-wide totals in one round trip instead of three REST calls."
  type CatalogSummary {
    titles: Int!
    stock: Int!
    averagePrice: Float!
    orders: Int!
    revenue: Float!
    categories: [CategoryCount!]!
  }

  "Whatever the admin dashboard saved in the settings row, as key/value pairs."
  type Setting {
    key: String!
    value: String!
  }

  type OrderError {
    field: String!
    message: String!
  }

  input OrderItemInput {
    bookId: ID!
    quantity: Int! = 1
  }

  input PlaceOrderInput {
    customerName: String!
    customerEmail: String!
    phone: String
    address: String
    city: String
    paymentMethod: String! = "card"
    cardNumber: String
    items: [OrderItemInput!]!
  }

  "Either the order that was written, or the reasons it was not."
  type PlaceOrderPayload {
    order: Order
    errors: [OrderError!]!
  }

  type Query {
    "Catalog, with the same filters as GET /api/books."
    books(category: String, search: String, limit: Int = 20, offset: Int = 0): [Book!]!
    book(id: ID!): Book
    "Orders, filtered like GET /api/orders."
    orders(email: String, orderId: String, limit: Int = 20): [Order!]!
    order(id: ID!): Order
    users(limit: Int = 20): [User!]!
    settings: [Setting!]!
    catalogSummary: CatalogSummary!
  }

  type Mutation {
    "Writes an order row. The total is computed from the book prices in the database, not from the client."
    placeOrder(input: PlaceOrderInput!): PlaceOrderPayload!
    updateOrderStatus(id: ID!, status: String!): Order
  }
`;
