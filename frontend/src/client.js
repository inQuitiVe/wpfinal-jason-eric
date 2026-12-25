import { ApolloClient, HttpLink, InMemoryCache, split } from "@apollo/client";
import { setContext } from "@apollo/client/link/context";
import { WebSocketLink } from "@apollo/client/link/ws";
import { getMainDefinition } from "@apollo/client/utilities";
import { LOG_OUT } from "./graphql";

const api = process.env.REACT_APP_API || "http://localhost:8080";

// Proof of the login, sent with every request
let token = null;

const authLink = setContext((_, { headers }) => ({
  headers: token ? { ...headers, authorization: token } : headers,
}));
const httpLink = authLink.concat(new HttpLink({ uri: api }));

// Opened by the first subscription, so after the login
const wsLink = new WebSocketLink({
  uri: api.replace(/^http/, "ws"),
  options: { lazy: true, reconnect: true, connectionParams: () => ({ token }) },
});

// Subscriptions use the WebSocket, everything else uses HTTP
const link = split(
  ({ query }) => {
    const definition = getMainDefinition(query);
    return definition.kind === "OperationDefinition" && definition.operation === "subscription";
  },
  wsLink,
  httpLink
);

export const client = new ApolloClient({ link, cache: new InMemoryCache() });

export const startSession = (newToken) => {
  token = newToken;
};

export const endSession = async () => {
  const context = { headers: { authorization: token } };
  token = null; // first, so that the next login is not undone by a slow answer
  wsLink.subscriptionClient.close();
  await client.clearStore();
  await client.mutate({ mutation: LOG_OUT, context });
};
