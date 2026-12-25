// Starts the server on its own port with an empty database and checks the API.
// Needs a running MongoDB, by default the one in .env.defaults.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import { SubscriptionClient } from "subscriptions-transport-ws";
import WebSocket from "ws";

const PORT = 8099;
const DB = process.env.TEST_MONGO_URL || "mongodb://127.0.0.1:27017/ml-playground-test";
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
let server;

const api = async (query, variables) => {
  const res = await fetch(`http://localhost:${PORT}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  const { data, errors } = await res.json();
  assert.equal(errors, undefined, JSON.stringify(errors));
  return data;
};
const register = (u, p) =>
  api(`mutation($u:String!,$p:String!){registerUser(username:$u,email:"a@example.com",password:$p){message}}`, { u, p })
    .then((d) => d.registerUser.message);
const logIn = (u, p) =>
  api(`mutation($u:String!,$p:String!){logInUser(username:$u,password:$p){id message}}`, { u, p }).then((d) => d.logInUser);
const save = (user, text) =>
  api(`mutation($user:String,$text:[String]){createFile(user:$user,class:"classification",num:3,image:["data:,"],text:$text,prob:[0.5]){id}}`, { user, text: [text] });

before(async () => {
  await mongoose.connect(DB);
  await mongoose.connection.dropDatabase();
  server = spawn("node", ["index.js"], { cwd: root, env: { ...process.env, MONGO_URL: DB, PORT }, stdio: ["ignore", "pipe", "inherit"] });
  await new Promise((resolve, reject) => {
    server.stdout.on("data", (d) => String(d).includes("up on port") && resolve());
    server.on("exit", (code) => reject(new Error(`server stopped with code ${code}`)));
  });
});

after(async () => {
  server.removeAllListeners("exit");
  server.kill();
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test("only the right password logs in", async () => {
  assert.equal(await register("ann", "correct horse"), "Registered!");
  assert.equal(await register("ann", "other"), "The username has been used before.");
  assert.equal((await logIn("ann", "correct horse")).message, "Login Succeed!");
  assert.ok((await logIn("ann", "correct horse")).id);
  assert.deepEqual(await logIn("ann", "wrong"), { id: null, message: "Wrong Password" });
  assert.deepEqual(await logIn("nobody", "x"), { id: null, message: "Username Not Found. Register First." });
});

test("the database holds a salted hash, not the password", async () => {
  await register("bob", "same");
  await register("cat", "same");
  const users = await mongoose.connection.collection("users").find({ username: { $in: ["bob", "cat"] } }).toArray();
  assert.equal(users.length, 2);
  for (const u of users) assert.match(u.password, /^[0-9a-f]{32}:[0-9a-f]{64}$/);
  assert.notEqual(users[0].password, users[1].password);
});

test("results are saved per user and per model", async () => {
  await save("ann", "tabby");
  await save("bob", "beagle");
  const query = `query($u:String!,$c:String!){getUserFile(username:$u,class:$c){text prob}}`;
  assert.deepEqual((await api(query, { u: "ann", c: "classification" })).getUserFile, [{ text: ["tabby"], prob: [0.5] }]);
  assert.deepEqual((await api(query, { u: "ann", c: "mpface" })).getUserFile, []);
});

test("a new result is sent only to its user", async () => {
  const client = new SubscriptionClient(`ws://localhost:${PORT}`, {}, WebSocket);
  const seen = [];
  client.request({ query: `subscription($u:String!){taskrenew(username:$u){text}}`, variables: { u: "ann" } })
    .subscribe({ next: ({ data }) => seen.push(data.taskrenew.text[0]) });
  await new Promise((r) => client.onConnected(r));
  await new Promise((r) => setTimeout(r, 300));
  await save("bob", "for bob");
  await save("ann", "for ann");
  await new Promise((r) => setTimeout(r, 300));
  client.close();
  assert.deepEqual(seen, ["for ann"]);
});
