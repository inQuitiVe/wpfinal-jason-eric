import { hash, matches } from "../password.js";

const Mutation = {
  async createFile(parent, args, { db, pubsub }) {
    const task = await new db.Task(args).save();
    pubsub.publish("TASK", { taskrenew: task });
    return task;
  },

  async registerUser(parent, { username, email, password }, { db }) {
    if (await db.User.findOne({ username })) {
      return { message: "The username has been used before." };
    }
    await new db.User({ username, email, password: await hash(password) }).save();
    return { message: "Registered!" };
  },

  async logInUser(parent, { username, password }, { db }) {
    const user = await db.User.findOne({ username });
    if (!user) return { message: "Username Not Found. Register First." };
    if (!(await matches(password, user.password))) return { message: "Wrong Password" };
    return { id: user.id, message: "Login Succeed!" };
  },
};

export default Mutation;
