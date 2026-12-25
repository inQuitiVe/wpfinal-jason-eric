import { withFilter } from "graphql-yoga";

const Subscription = {
  // Sends a new result only to the user it belongs to.
  taskrenew: {
    subscribe: withFilter(
      (parent, args, { pubsub }) => pubsub.asyncIterator("TASK"),
      ({ taskrenew }, { username }) => taskrenew.user === username
    ),
  },
};

export default Subscription;
