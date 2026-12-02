# Firebase account and sync setup

The app remains usable without Firebase: signed-out data continues to use the
existing browser `localStorage` keys. Google sign-in and cloud sync are enabled
only when the Firebase web configuration is present. AI API requests are
server-protected and return `503` until the server has a Firebase project ID and
Application Default Credentials.

## Firebase Console and Google OAuth

1. Create a Firebase project and choose **asia-east1** when creating the Cloud
   Firestore database. Firestore's database region cannot be changed later.
2. Register a Web app in **Project settings > General > Your apps**. Copy its
   `apiKey`, `authDomain`, `projectId`, and `appId` into the corresponding
   `VITE_FIREBASE_*` variables in the build environment.
3. In **Authentication > Sign-in method**, enable Google. Complete the Google
   OAuth consent-screen configuration and add the real local development and
   production hosts to Firebase Authentication's authorized domains. Use the
   redirect URI shown by Firebase for the generated OAuth client; do not
   substitute a guessed callback URL.
4. Configure the same project ID as `FIREBASE_PROJECT_ID` for the Express
   server. The server verifies ID tokens against that project and checks
   revocation. On Cloud Run, attach a service account with the minimum Firebase
   Authentication permissions needed for token and revocation checks so the
   Admin SDK can use Application Default Credentials. For local development,
   use local ADC or set `GOOGLE_APPLICATION_CREDENTIALS` to a credential file
   kept outside the repository.
5. Deploy `firestore.rules` to the project's Firestore database, for example
   with `firebase deploy --only firestore:rules --project <PROJECT_ID>`. The
   rules permit an authenticated user to access only the four app-data
   documents under their own UID; all other paths remain denied.
6. Set the production `APP_URL` and OAuth authorized domain to the actual HTTPS
   application domain. Restrict the Firebase Web API key to the required
   Firebase APIs and application domains. Keep `GEMINI_API_KEY` and any
   server-side credentials in the deployment secret manager, never in the
   browser bundle or Git.

For local development, copy `.env.example` to `.env` and fill in the
Firebase web configuration and matching `FIREBASE_PROJECT_ID`. Do not commit
`.env.local` or credential files. `VITE_*` values are embedded into the client
build, so they are public configuration and must not contain secrets.

## Cloud data and import behavior

Data is stored at `users/{uid}/appData/{weekly,tasks,logs,analysis}`. The first
three documents contain an `items` array; `analysis` contains a `value` object.
Firestore listeners update the signed-in app in real time. Simultaneous edits
to the same category use the most recently committed category snapshot; this
initial implementation does not merge conflicting edits within an array.

When an account has no cloud data, the app shows counts for the current
browser's tasks, fixed schedule blocks, and focus logs. Nothing is uploaded
until the user explicitly confirms. The dialog warns that the local state can
contain built-in sample data. Choosing “Later” keeps the account signed in but
leaves this device in local-only mode. Existing cloud data is loaded without
overwriting this browser's saved localStorage; signing out restores the local
state.

## Local API security behavior

`/api/health` is public. Other `/api/*` routes require a Firebase ID token in
the `Authorization: Bearer ...` header. The Express middleware verifies the
signature, audience/project, expiry, and revocation server-side; any future
private data route must derive its UID from the verified token claims, never
from request JSON. Without server Firebase configuration, protected API routes
fail closed with `503`; local task, schedule, and focus-log editing remains
available in the browser.
