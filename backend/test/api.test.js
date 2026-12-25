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

const send = async (query, variables, token) => {
  const res = await fetch(`http://localhost:${PORT}`, {
    method: "POST",
    headers: { "content-type": "application/json", ...(token && { authorization: token }) },
    body: JSON.stringify({ query, variables }),
  });
  return res.json();
};
const api = async (...args) => {
  const { data, errors } = await send(...args);
  assert.equal(errors, undefined, JSON.stringify(errors));
  return data;
};
const register = (u, p) =>
  api(`mutation($u:String!,$p:String!){registerUser(username:$u,email:"a@example.com",password:$p){message}}`, { u, p })
    .then((d) => d.registerUser.message);
const logIn = (u, p) =>
  api(`mutation($u:String!,$p:String!){logInUser(username:$u,password:$p){token message}}`, { u, p }).then((d) => d.logInUser);
const newUser = async (u) => {
  await register(u, "pw");
  return (await logIn(u, "pw")).token;
};
const SAVE = `mutation($text:[String]){createFile(class:"classification",num:3,image:["data:,"],text:$text,prob:[0.5]){user}}`;
const LIST = `query($c:String!){getUserFile(class:$c){text prob}}`;
const list = (token, c = "classification") => api(LIST, { c }, token).then((d) => d.getUserFile);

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
  const good = await logIn("ann", "correct horse");
  assert.equal(good.message, "Login Succeed!");
  assert.match(good.token, /^[0-9a-f]{64}$/);
  assert.deepEqual(await logIn("ann", "wrong"), { token: null, message: "Wrong Password" });
  assert.deepEqual(await logIn("nobody", "x"), { token: null, message: "Username Not Found. Register First." });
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
  const [dan, eve] = [await newUser("dan"), await newUser("eve")];
  assert.equal((await api(SAVE, { text: ["tabby"] }, dan)).createFile.user, "dan");
  await api(SAVE, { text: ["beagle"] }, eve);
  assert.deepEqual(await list(dan), [{ text: ["tabby"], prob: [0.5] }]);
  assert.deepEqual(await list(dan, "mpface"), []);
});

test("saving and reading need a login, and a logout ends it", async () => {
  const token = await newUser("fay");
  for (const t of [undefined, "0".repeat(64)]) {
    assert.equal((await send(SAVE, { text: ["x"] }, t)).errors[0].message, "Log in first.");
    assert.equal((await send(LIST, { c: "classification" }, t)).errors[0].message, "Log in first.");
  }
  await api("mutation{logOut}", {}, token);
  assert.equal((await send(LIST, { c: "classification" }, token)).errors[0].message, "Log in first.");
});

test("a new result is sent only to its user", async () => {
  const [gus, hal] = [await newUser("gus"), await newUser("hal")];
  const watch = async (params) => {
    const client = new SubscriptionClient(`ws://localhost:${PORT}`, { connectionParams: params }, WebSocket);
    const seen = [];
    client.request({ query: "subscription{taskrenew{text}}" })
      .subscribe({ next: ({ data, errors }) => seen.push(errors ? errors[0].message : data.taskrenew.text[0]), error: (e) => seen.push(e.message) });
    await new Promise((r) => client.onConnected(r));
    return { client, seen };
  };
  const [mine, stranger] = [await watch({ token: gus }), await watch({})];
  await new Promise((r) => setTimeout(r, 300));
  await api(SAVE, { text: ["for hal"] }, hal);
  await api(SAVE, { text: ["for gus"] }, gus);
  await new Promise((r) => setTimeout(r, 300));
  mine.client.close();
  stranger.client.close();
  assert.deepEqual(mine.seen, ["for gus"]);
  assert.deepEqual(stranger.seen, ["Log in first."]);
});
