# Kindred Dating App Backend

This repository contains the backend API for the Kindred dating app. It is built with Node.js, Express, and Firebase Admin.

The API currently handles:

- Firebase authentication
- Completing signup by saving a date of birth
- Creating and reading swipe decisions
- Creating matches when two users accept each other
- Listing the profiles of matched users
- Signing direct image uploads to Cloudinary and deleting images

## 1. What happens when the server starts

The startup path is:

```text
node src/index.js
  -> src/config/env.js reads and validates .env
  -> src/config/firebase.js initializes Firebase Admin
  -> src/app.js creates the Express app
  -> src/index.js starts the HTTP server
```

### `package.json`

This is the project's package configuration.

- `npm start` runs `node src/index.js`.
- `npm run dev` runs `node --watch src/index.js` and restarts when source files change.
- The project requires Node.js 22 or newer.
- The main dependencies are:
      - `express` - creates the HTTP server and routes
    - `firebase-admin` - accesses Firebase Authentication and Firestore
    - `cloudinary` - signs image uploads and deletes images
    - `dotenv` - loads variables from `.env`

### `src/index.js`

This is the executable entry point.

It:

1. Reads configuration with `getConfig()`.
2. Initializes Firebase with `initializeFirebase()`.
3. Calls `createApp()` to build the Express application.
4. Starts listening on `HOST` and `PORT`.
5. Handles `SIGTERM` and `SIGINT` when the server is stopped.

If startup configuration or Firebase initialization fails, the server logs a clear error and exits.

### `src/app.js`

This file builds the complete Express app and connects all layers.

The normal dependency chain is:

```text
route
  -> authentication middleware
  -> controller
  -> service
  -> repository
  -> Firebase
```

The app also:

- Disables the `X-Powered-By` response header.
- Enables CORS.
- Accepts JSON bodies up to 100 KB.
- Provides `GET /health`.
- Registers the signup, swipe, match, and Cloudinary route groups.
- Handles unknown routes and errors.

### `src/dependencies.js`

This is the composition file. It creates the Firestore and Firebase Authentication objects, builds repositories, and gives the repositories to the services.

It creates:

- `signupService`
- `swipeService`
- `matchesService`

`createDependencies()` builds the repositories and services once. `createApp()` calls it and gives each service to its controller. Test code can pass fake services to `createApp()` instead of using Firebase.

## 2. Configuration

Create a file named `.env` in the `server` folder:

```env
PORT=3000
HOST=0.0.0.0
FIREBASE_PROJECT_ID=your-real-project-id
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret

# Keep this value outside Git.
GOOGLE_APPLICATION_CREDENTIALS=D:\secure-path\firebase-service-account.json
```

`PORT=0` is treated as if it were not set and defaults to `3000`.

`HOST` is optional and defaults to `0.0.0.0`.

Never commit `.env` or a service-account JSON file. The `.gitignore` file already excludes them.

### Environment variables

| Variable | Required | Purpose |
|---|---:|---|
| `FIREBASE_PROJECT_ID` | Yes | Identifies the real Firebase project |
| `PORT` | No | HTTP port; defaults to `3000` |
| `HOST` | No | Network interface; defaults to `0.0.0.0` |
| `GOOGLE_APPLICATION_CREDENTIALS` | Yes | Path to a Firebase service-account JSON file |
| `CLOUDINARY_CLOUD_NAME` | Yes | Cloudinary cloud name (shown in the upload URL) |
| `CLOUDINARY_API_KEY` | Yes | Cloudinary API key for the signed upload |
| `CLOUDINARY_API_SECRET` | Yes | Cloudinary API secret; used only on the server to sign uploads |

This backend uses a real Firebase project only. Do not set Firestore or Auth emulator variables.

### `src/config/env.js`

This file:

- Loads `.env` with `dotenv`.
- Reads `FIREBASE_PROJECT_ID`, `PORT`, and `HOST`.
- Stops startup when `FIREBASE_PROJECT_ID` is missing.
- Reads the Cloudinary keys with `getCloudinaryConfig()`.

### `src/config/cloudinary.js`

This file configures the Cloudinary SDK from the environment and returns it with the public settings.

### `src/config/firebase.js`

This file initializes Firebase Admin.

It loads the service-account key file named by `GOOGLE_APPLICATION_CREDENTIALS`.

It also provides:

- `getDb()` - returns the Firestore database
- `getFirebaseAuth()` - returns the Firebase Admin Auth instance

Firebase is initialized only once under the default app name.

### `src/config/constants.js`

This file contains shared values that should not be duplicated:

- Firestore collection names
- Swipe decisions: `accept` and `decline`
- Minimum allowed age: `18`

## 3. Run the backend

From the `server` directory:

```bash
npm install
npm start
```

For automatic restarts while developing:

```bash
npm run dev
```

Check that the server is running:

```bash
curl http://localhost:3000/health
```

Expected response:

```json
{ "status": "ok" }
```

## 4. API authentication

Protected endpoints require a Firebase Authentication ID token:

```http
Authorization: Bearer <firebase-id-token>
Content-Type: application/json
```

The mobile app or another client obtains this ID token from Firebase Authentication after the user signs in.

### `src/middleware/auth.js`

This middleware:

1. Reads the `Authorization` header.
2. Requires the `Bearer` scheme.
3. Verifies the token with Firebase Admin.
4. Reads the verified Firebase `uid`.
5. Stores only `{ uid }` on `req.user`.
6. Calls `next()` so the request can continue.

Controllers always use `req.user.uid`. They do not trust a user ID supplied in the request body or query string.

If the header is missing or malformed, or if Firebase rejects the token, the response is `401 Unauthorized`.

## 5. Request flow

The route/middleware/controller/service/repository pattern keeps the code organized.

### Routes

Routes only decide which HTTP method and URL should call each controller.

| File | Endpoint | Purpose |
|---|---|---|
| `src/routes/signup.js` | `POST /signup/complete` | Complete the user's signup |
| `src/routes/swipes.js` | `POST /swipes` | Save an accept or decline decision |
| `src/routes/matches.js` | `GET /matches` | List matched profiles |
| `src/routes/cloudinary.js` | `GET /api/cloudinary/signature` | Sign a direct Cloudinary upload |
| `src/routes/cloudinary.js` | `DELETE /api/cloudinary/image` | Delete one Cloudinary image |

Authentication middleware runs before every endpoint.

### Controllers

Controllers handle HTTP concerns:

- Reading `req.body`
- Reading the verified `req.user.uid`
- Validating required fields
- Calling a service
- Returning a JSON response or sending an error to Express

| File | Responsibility |
|---|---|
| `src/controllers/signupController.js` | Validates `dob` for `POST /signup/complete` |
| `src/controllers/swipesController.js` | Validates `targetId` and `decision` for `POST /swipes` |
| `src/controllers/matchesController.js` | Gets the authenticated UID and calls the matches service |
| `src/controllers/cloudinaryController.js` | Validates `public_id` and calls the Cloudinary service |

### Services

Services contain business rules. They do not handle HTTP status codes or Express requests.

| File | Responsibility |
|---|---|
| `src/services/signupService.js` | Validates and saves signup data |
| `src/services/swipeService.js` | Validates swipes and detects or creates matches |
| `src/services/matchesService.js` | Converts stored match documents into profile data for the client |
| `src/services/cloudinaryService.js` | Signs uploads per user folder and deletes only the user's own images |

### Repositories

Repositories contain Firestore and Firebase Auth access. The services never call Firebase classes directly.

| File | Responsibility |
|---|---|
| `src/repositories/authRepository.js` | Firebase Authentication account operations |
| `src/repositories/userRepository.js` | Reads and writes `users/{uid}` |
| `src/repositories/profileRepository.js` | Reads and writes `profiles/{uid}` |
| `src/repositories/swipeRepository.js` | Reads and writes swipe decisions |
| `src/repositories/matchRepository.js` | Reads and creates match documents |
| `src/repositories/transactionRepository.js` | Runs Firestore transactions |

The Cloudinary service calls the Cloudinary SDK directly. It does not use Firestore.

## 6. Firestore data model

### `users/{uid}`

Private user data:

```json
{
  "fullName": "",
  "dob": "2000-01-31"
}
```

### `profiles/{uid}`

Public or discoverable profile data:

```json
{
  "firstName": "",
  "age": 26,
  "gender": "",
  "city": "",
  "bio": "",
  "interests": [],
  "photoUrl": "",
  "profileComplete": false
}
```

### `swipes/{uid}/decisions/{targetId}`

One document records each user's decision about another user:

```json
{
  "decision": "accept",
  "createdAt": "<Firestore server timestamp>"
}
```

Examples:

- `swipes/alice/decisions/bob`
- `swipes/bob/decisions/alice`

These are separate documents, so Alice and Bob can each make their own decision.

### `matches/{matchId}`

One match document is shared by both users:

```json
{
  "users": ["alice", "bob"],
  "createdAt": "<Firestore server timestamp>"
}
```

The match ID is stable and based on sorted user IDs. For example, if the two IDs are `alice` and `bob`, the document ID is `alice_bob`.

Using a deterministic ID prevents the app from creating duplicate match documents.

## 7. Endpoint guide

### Health check

```http
GET /health
```

No authentication is required.

Response:

```json
{ "status": "ok" }
```

### Complete signup

```http
POST /signup/complete
Authorization: Bearer <firebase-id-token>
Content-Type: application/json

{
  "dob": "2000-01-31"
}
```

Rules:

- `dob` is required.
- It must use strict `YYYY-MM-DD` format.
- The date cannot be in the future.
- The user must be at least 18.
- An existing date of birth is never overwritten.
- Underage auth accounts are deleted.
- Firestore user and profile writes happen in one transaction.

Success response:

```json
{
  "uid": "firebase-user-id",
  "dob": "2000-01-31",
  "age": 26,
  "profileComplete": false
}
```

### Submit a swipe

```http
POST /swipes
Authorization: Bearer <firebase-id-token>
Content-Type: application/json

{
  "targetId": "another-firebase-user-id",
  "decision": "accept"
}
```

Allowed decisions:

- `accept`
- `decline`

Rules:

- You cannot swipe on yourself.
- Your own profile must exist and `profileComplete` must be `true`.
- The target profile must exist and be complete.
- Repeating the same swipe is safe and returns `alreadyDecided: true`.
- A match is created only when both users chose `accept`.

Example response:

```json
{
  "decision": "accept",
  "alreadyDecided": false,
  "matched": true,
  "matchId": "alice_bob"
}
```

### List matches

```http
GET /matches
Authorization: Bearer <firebase-id-token>
```

Example response:

```json
[
  {
    "uid": "bob",
    "firstName": "Bob",
    "age": 27,
    "city": "Chennai",
    "imageUrl": "https://example.com/bob.jpg",
    "matchedAt": "2026-12-26T07:09:43.019Z"
  }
]
```

The list is sorted with the newest match first.

### Cloudinary upload signature

```http
GET /api/cloudinary/signature
Authorization: Bearer <firebase-id-token>
```

Example response:

```json
{
  "signature": "<signature>",
  "timestamp": 1790000000,
  "folder": "kindred/profiles/firebase-user-id",
  "cloudName": "your-cloud-name",
  "apiKey": "your-api-key"
}
```

Rules:

- The folder is built from the verified uid, so each user has their own folder.
- The signature signs `timestamp` and `folder` with `CLOUDINARY_API_SECRET`.
- The app sends the compressed image, `api_key`, `timestamp`, `signature`, and `folder` to `https://api.cloudinary.com/v1_1/<cloudName>/image/upload`.
- The image never passes through this server.

### Delete a Cloudinary image

```http
DELETE /api/cloudinary/image?public_id=kindred/profiles/firebase-user-id/abc123
Authorization: Bearer <firebase-id-token>
```

The `public_id` can also be sent in a JSON body. A user can delete only images inside their own folder. The image is removed from Cloudinary to free storage credits.

Example response:

```json
{
  "publicId": "kindred/profiles/firebase-user-id/abc123",
  "result": "ok"
}
```

## 8. Firestore transactions

Firestore transactions make a group of reads and writes atomic.

For signup:

- Reads the existing user and profile.
- Calculates age.
- Writes the user and profile when needed.
- Deletes the Firebase Auth account separately if the user is underage.

For a swipe:

- Reads both profiles.
- Reads both directions of the swipe decision.
- Reads the existing match.
- Writes the decision.
- Creates a match if both users accepted.

The transaction callback must read all documents before writing. The code follows this pattern in both signup and swipe services.

The swipe flow also rechecks decisions after an initial accept. This helps if both users accept at nearly the same time: both transactions can converge on the same deterministic match document.

## 9. Date utilities

`src/utils/date.js` contains date helpers:

- `parseIsoDate()` validates real calendar dates.
- `calculateAge()` calculates whole years using UTC.
- `toIsoDate()` formats a JavaScript `Date` as `YYYY-MM-DD`.

UTC is used to prevent a user's local timezone from changing the age calculation.

## 10. ID and error utilities

### `src/utils/ids.js`

This file creates:

- The sorted pair of user IDs
- A deterministic match ID

For example:

```text
buildMatchUsers("bob", "alice") -> ["alice", "bob"]
buildMatchId("bob", "alice")    -> "alice_bob"
```

### `src/utils/errors.js`

This file defines domain errors:

- `unauthenticated`
- `invalidArgument`
- `failedPrecondition`
- `notFound`
- `internal`

Services throw these errors rather than HTTP-specific status codes.

### `src/middleware/errors.js`

This file maps domain errors to HTTP responses.

Successful responses are normally returned directly by controllers.

Error responses use this format:

```json
{
  "error": {
    "code": "invalid_argument",
    "message": "The error explanation."
  }
}
```

Common status codes:

| Status | Meaning |
|---:|---|
| `400` | Invalid input or failed precondition |
| `401` | Missing or invalid authentication |
| `404` | Route or resource not found |
| `500` | Unexpected server error |

Unknown routes return:

```json
{
  "error": {
    "code": "not_found",
    "message": "Resource not found."
  }
}
```

### `src/middleware/cors.js`

CORS headers allow browser clients to call the API. Preflight `OPTIONS` requests return `204`.

## 11. Complete file map

```text
server/
|-- .env                         Environment variables; never commit
|-- .gitignore                   Excludes secrets and dependencies
|-- package.json                 npm scripts and dependencies
|-- package-lock.json            Locked dependency versions
|-- README.md                    This guide
`-- src/
    |-- index.js                 Program entry point
    |-- app.js                   Express app and dependency wiring
    |-- dependencies.js          Builds repositories and services
    |-- config/
    |   |-- env.js               Environment validation
    |   |-- firebase.js          Firebase Admin initialization
    |   |-- cloudinary.js        Cloudinary SDK setup
    |   `-- constants.js         Collections and shared constants
    |-- routes/
    |   |-- signup.js            POST /signup/complete route
    |   |-- swipes.js            POST /swipes route
    |   |-- matches.js           GET /matches route
    |   `-- cloudinary.js        Cloudinary signature and delete routes
    |-- middleware/
    |   |-- auth.js              Firebase Bearer-token verification
    |   |-- cors.js              Browser CORS handling
    |   `-- errors.js            HTTP error responses
    |-- controllers/
    |   |-- signupController.js  Signup HTTP input handling
    |   |-- swipesController.js  Swipe HTTP input handling
    |   |-- matchesController.js Match-list HTTP handling
    |   `-- cloudinaryController.js Cloudinary HTTP input handling
    |-- services/
    |   |-- signupService.js     Signup business rules
    |   |-- swipeService.js      Swipe and matching business rules
    |   |-- matchesService.js    Match presentation logic
    |   `-- cloudinaryService.js Cloudinary signing and delete rules
    |-- repositories/
    |   |-- authRepository.js    Firebase Auth access
    |   |-- userRepository.js    users/{uid} access
    |   |-- profileRepository.js profiles/{uid} access
    |   |-- swipeRepository.js  swipes/{uid}/decisions/{targetId} access
    |   |-- matchRepository.js  matches/{matchId} access
    |   |-- firestoreHelpers.js Shared Firestore read/write helpers
    |   `-- transactionRepository.js Firestore transaction wrapper
    `-- utils/
        |-- date.js              Date and age helpers
        |-- errors.js            Domain error classes
        |-- ids.js               Deterministic match ID helpers
        `-- request.js           Request uid and body checks
```

## 12. How to add a new API feature

Follow the existing pattern:

1. Add or reuse a collection constant in `src/config/constants.js`.
2. Create a repository method for Firestore or Firebase Auth access.
3. Add a service method containing business rules.
4. Add a controller method that validates HTTP input.
5. Add a route that maps the URL and HTTP method to the controller.
6. Register the route in `src/app.js`.
7. Wire the repository and service in `src/dependencies.js`.
8. Test with a Firebase ID token and an HTTP client.

Keeping HTTP logic in controllers and database/business logic in repositories and services makes the project easier to change and test.
