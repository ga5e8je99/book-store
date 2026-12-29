import { createYoga } from 'graphql-yoga';
import { schema } from '../../../lib/graphql/index.mjs';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// GraphQL Yoga answers both verbs: POST runs a query or mutation, GET with
// Accept: text/html opens GraphiQL, and GET with a query string runs it too.
const { handleRequest } = createYoga({
  schema,
  graphqlEndpoint: '/api/graphql',
  fetchAPI: { Response },
  graphiql: true,
});

export { handleRequest as GET, handleRequest as POST };
