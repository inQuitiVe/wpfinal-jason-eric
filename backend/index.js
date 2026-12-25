import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv-defaults";
import { GraphQLServer, PubSub } from "graphql-yoga";

import db from "./db.js";
import Query from "./resolvers/Query.js";
import Mutation from "./resolvers/Mutation.js";
import Subscription from "./resolvers/Subscription.js";
import mongo from "./mongo.js";

const here = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(here, ".env"), defaults: path.join(here, ".env.defaults") });

const pubsub = new PubSub();
const server = new GraphQLServer({
  typeDefs: path.join(here, "schema.graphql"),
  resolvers: { Query, Mutation, Subscription },
  context: async ({ request, connection }) => {
    const token = connection ? connection.context.token : request.get("authorization");
    const session = typeof token === "string" && (await db.Session.findOne({ token }));
    return { db, pubsub, token, username: session ? session.username : null };
  },
});

await mongo.connect();

const port = Number(process.env.PORT);
// The pictures are sent as text inside the request, so the limit is large.
await server.start({ port, bodyParserOptions: { limit: "100mb", type: "application/json" } });
console.log(`The server is up on port ${port}!`);
