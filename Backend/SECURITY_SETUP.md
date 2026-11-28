# Backend security configuration

Copy `.env.example` to `.env` for local development and set real values. Never commit `.env`.

Generate a signing key with `node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"` and use the output for `JWT_SECRET`. Set a unique admin username and a strong admin password. The old demo admin credentials are no longer accepted.

Add `JWT_SECRET`, `ADMIN_USERNAME`, and `ADMIN_PASSWORD` to the backend hosting service before deploying this branch. Keep the Razorpay key ID and secret paired with the frontend's `VITE_RAZORPAY_KEY_ID`. The API refuses to start without `JWT_SECRET`; user signups store scrypt password hashes, and existing plain-text passwords are upgraded to hashes after a successful login.
