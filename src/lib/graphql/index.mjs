// One executable schema shared by the Next.js route and by scripts/graphql-smoke.mjs.
import { createSchema } from 'graphql-yoga';
import { typeDefs } from './typeDefs.mjs';
import { resolvers } from './resolvers.mjs';

export const schema = createSchema({ typeDefs, resolvers });
