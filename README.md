# ML Playground

[![CI](https://github.com/inQuitiVe/wpfinal-jason-eric/actions/workflows/ci.yml/badge.svg)](https://github.com/inQuitiVe/wpfinal-jason-eric/actions/workflows/ci.yml)

![Walkthrough of the site: points are drawn on a hand, a body and a face, a dog is named, and the site learns to tell a hand from a dog](docs/walkthrough.webp)

*One round through the five models. Every prediction is computed inside the browser.*

**Why it is needed.** For someone new to machine learning, trying a model starts with installing tools. This site makes it as easy as opening a page and choosing a picture.

**What it does.** Five machine learning models run in the browser with [TensorFlow.js](https://www.tensorflow.org/js). Each page explains its model, takes a picture or the live camera, and draws the result. Saved results appear in the user's own history, which updates while the page is open.

## The five models

| Page | Model | Input | Result |
|---|---|---|---|
| Image Classification | MobileNet | picture | The most likely class names with their probabilities |
| Transfer Learning | MobileNet and k-nearest neighbors (KNN) | camera | One of three classes that the user has just taught it |
| Hand Pose Detection | MediaPipe Hands | picture or camera | 21 points of the hand |
| Body Pose Estimation | PoseNet | picture or camera | 17 points of the body |
| Face Mesh | MediaPipe Face Mesh | picture or camera | A mesh of 468 points on the face |

## How it fits together

```mermaid
flowchart TB
  subgraph B[Browser]
    direction LR
    P[React pages] -- picture --> M[TensorFlow.js models]
    M -- prediction --> P
  end
  P -- "save, log in<br/>(GraphQL over HTTP)" --> S[GraphQL server]
  S -- "new result<br/>(GraphQL over WebSocket)" --> P
  S <--> D[(MongoDB)]
```

## Design choices

- **The model comes to the picture.** The browser downloads the model once and computes on the user's own device. The live camera needs no video upload, and the server only stores accounts and saved results.
- **New classes without training.** MobileNet turns each camera picture into a list of features, and KNN looks for the stored pictures with the most similar features. Four pictures per class are enough to tell a hand from a dog in the film above, with no training run. The user chooses how many neighbors K vote.
- **History without reloading.** The history page subscribes to new results over WebSocket, so a result saved in one window appears in the other.
- **Results belong to their user.** A login returns a random token. The server finds the user by this token, never by a name in the request, before it reads, saves or sends a result. Passwords are stored as salted scrypt hashes.

## How it was built

| Stage | Work | Where |
|---|---|---|
| Models | One page per model, with drawing of hand, body and face points on a canvas | [`frontend/src/Components/mlmodels`](frontend/src/Components/mlmodels) |
| Accounts and history | Registration, login and the live history page | [`frontend/src/Components`](frontend/src/Components), [`frontend/src/client.js`](frontend/src/client.js) |
| API | GraphQL schema with queries, mutations and a subscription | [`backend/schema.graphql`](backend/schema.graphql), [`backend/resolvers`](backend/resolvers) |
| Storage | Users and saved results in MongoDB | [`backend/db.js`](backend/db.js) |
| Tests | Login, password storage, access to results and live updates against a real database | [`backend/test`](backend/test) |

## Run it

The site needs [Node.js](https://nodejs.org) 18 or newer and a [MongoDB](https://www.mongodb.com/docs/manual/installation/) server on this computer.

Start the server:

```bash
cd backend
npm install
npm start
```

Start the site in a second terminal, then open http://localhost:3000:

```bash
cd frontend
npm install
npm start
```

Run the API tests, which use a database of their own:

```bash
cd backend
npm test
```

To use another database or port, copy `backend/.env.defaults` to `backend/.env` and change it there. For a deployed server, set `REACT_APP_API` to its address before `npm run build`.

## Credits

Final project of the Web Programming course at National Taiwan University, Fall 2021, by [inQuitiVe](https://github.com/inQuitiVe) and [hellohello77](https://github.com/hellohello77). The models are the published [TensorFlow.js models](https://github.com/tensorflow/tfjs-models) from Google. The example pictures in the app come from the web.
