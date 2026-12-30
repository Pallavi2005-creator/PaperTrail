# Setting up Google sign-in

This is optional. Without it, the sign-in page offers email and password only.

1. Open https://console.cloud.google.com and create a project, for example `PaperTrail`. It is free.
2. Open **Google Auth Platform** and press **Get started**. Enter an app name and your email, and choose **External** as the audience.
3. Under **Audience**, add your own Gmail address as a test user.
4. Under **Clients**, press **Create client** and choose **Web application**. Add these two **Authorised JavaScript origins**. No redirect address is needed.
   - `http://localhost`
   - `http://localhost:5173`
5. Copy the **Client ID**. It ends in `.apps.googleusercontent.com`. The client secret is not used, so do not copy it anywhere.
6. Fill in these two lines. Separate several emails with commas.

   ```
   GOOGLE_CLIENT_ID=your-client-id
   GOOGLE_STAFF_EMAILS=you@gmail.com
   ```

   They go in `server/.env` when you use `npm run dev`. With Docker, put them in a new file called `.env` beside `docker-compose.yml`. Git ignores both files.
7. Restart the app. Open it as `http://localhost:5173`, not `127.0.0.1`, because Google checks the address.

Google can take a few minutes to accept a new address. Only the emails in the list can sign in. Any other Google account is refused.
