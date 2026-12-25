const Query = {
  getUserFile(parent, args, { db }) {
    return db.Task.find({ user: args.username, class: args.class });
  },
};

export default Query;
