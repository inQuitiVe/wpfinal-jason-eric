import mongoose from "mongoose";

const User = mongoose.model(
  "User",
  new mongoose.Schema({
    username: { type: String, required: true, unique: true },
    email: String,
    password: { type: String, required: true }, // salted hash, see password.js
  })
);

// One saved result. "class" names the page it comes from:
// classification, mphand, mpbody or mpface.
const Task = mongoose.model(
  "Task",
  new mongoose.Schema({
    class: String,
    num: Number,
    image: [String],
    text: [String],
    prob: [Number],
    user: String,
  })
);

export default { User, Task };
