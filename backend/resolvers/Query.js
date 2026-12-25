import { requireLogin } from "../login.js";

const Query = {
  getUserFile(parent, args, context) {
    return context.db.Task.find({ user: requireLogin(context), class: args.class });
  },
};

export default Query;
