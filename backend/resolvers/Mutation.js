import { randomBytes } from "crypto";

import { requireLogin } from "../login.js";
import { hash, matches } from "../password.js";

const Mutation = {
  async createFile(parent, args, context) {
    const user = requireLogin(context);
    const task = await new context.db.Task({ ...args, user }).save();
    context.pubsub.publish(`TASK ${user}`, { taskrenew: task });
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
    const token = randomBytes(32).toString("hex");
    await new db.Session({ token, username }).save();
    return { token, message: "Login Succeed!" };
  },

  async logOut(parent, args, { db, token, username }) {
    if (username) await db.Session.deleteOne({ token });
    return true;
  },
};

export default Mutation;
