import mongoose from "mongoose";

async function connect() {
  await mongoose.connect(process.env.MONGO_URL);
  console.log("Mongo database connected!");
}

export default { connect };
