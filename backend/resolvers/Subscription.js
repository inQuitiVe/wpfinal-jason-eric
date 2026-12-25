import { requireLogin } from "../login.js";

const Subscription = {
  // Every user has a channel of their own.
  taskrenew: {
    subscribe(parent, args, context) {
      return context.pubsub.asyncIterator(`TASK ${requireLogin(context)}`);
    },
  },
};

export default Subscription;
