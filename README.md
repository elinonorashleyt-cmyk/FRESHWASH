# FreshWash — Laundry Service and Order Management System

FreshWash is a vanilla HTML/CSS/JavaScript web application backed by a Node.js + Express REST API and a persistent SQLite database. Customers can register, sign in, request laundry services, select shop drop-off (free) or optional pickup (+₱20), view and cancel eligible orders, and track order progress. Administrators can review orders and customers, update order and payment status, and view operational summaries.

## Requirements

- Node.js 22.5 or later (the project uses Node's built-in `node:sqlite` module)
- npm
- Visual Studio Code (recommended)

## Install and run

1. Open this `PREYSWAS` folder in VS Code.
2. Open a terminal in the project folder.
3. Install packages:

   ```bash
   npm install
   ```

4. Copy `.env.example` to `.env`.
5. Change `JWT_SECRET` to a long random value. Set a private administrator password in `ADMIN_PASSWORD`.
6. Create the administrator account:

   ```bash
   npm run seed
   ```

7. Start the server:

   ```bash
   npm run dev
   ```

8. Open `http://localhost:3000` in your browser. Do not open `index.html` directly with Live Server; API features require the Express server.

## Sample administrator account

The example values in `.env.example` are:

- Username: `admin`
- Password: `ChangeMe123!`

Change this password in `.env` before seeding for any shared or deployed use. If the database already contains the administrator, changing `.env` will not reset its password; reset it through a controlled database maintenance procedure.

## Useful commands

```bash
npm run dev       # start with Node watch mode
npm start         # start normally
npm run seed      # create the administrator if it does not exist
npm test          # run pure-function tests
npm run check     # check JavaScript syntax
```

## Project structure

```text
PREYSWAS/
├── index.html
├── css/style.css
├── images/                       # supplied FreshWash photography
├── media/freshwash-care-guide.mp4
├── media/freshwash-ambient.wav
├── js/
│   ├── logic.js                  # pure business rules and Intl formatting
│   ├── model.js                  # API data access via fetch
│   ├── controller.js             # app coordination and event handlers
│   └── views/                    # View base class and UI views
├── server/
│   ├── index.js                  # Express app and middleware order
│   ├── db.js                     # SQLite schema and service data
│   ├── seed.js                   # administrator seed
│   ├── middleware/auth.js        # JWT and role authorization
│   └── routes/                   # auth, order and admin routes
├── tests/logic.test.js
├── requests.http
├── AI_LOG.md
├── .env.example
└── package.json
```

## Business rules

- Bring to Shop is the default and costs no additional fee.
- Request Pickup adds exactly ₱20 to the service estimate.
- The pickup address is required and shown only when Request Pickup is selected. It is stored on the order, not on the customer account.
- Weight must be between 1 and 100 kg; the server recalculates all prices and does not trust a total sent by the browser.
- Customers may edit or cancel only their own orders while the order is still Received. Cancellation changes the status to Cancelled.
- Administrators can update order status and payment status. Paid revenue is based on orders marked Paid.

## API overview

- `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- `GET /api/services`
- `GET /api/orders`, `POST /api/orders`, `GET /api/orders/:id`, `PUT /api/orders/:id`, `DELETE /api/orders/:id`
- `PATCH /api/orders/:id/status`, `PATCH /api/orders/:id/payment`
- `GET /api/admin/summary`, `GET /api/admin/customers`
- `GET /api/health`

Use `requests.http` with the VS Code REST Client extension to test successful and failing requests. Replace the token placeholders with JWTs returned by the login endpoint.

## Security and limitations

Passwords are hashed with bcrypt. Protected API routes use signed JWTs; role checks and order ownership are enforced on the server. The browser stores the current token in session storage, which is cleared when the session ends. This is a classroom project, not a production deployment: use HTTPS, a managed secrets store, backups, stronger operational monitoring, secure cookie/session design where appropriate, and a formal privacy policy before real customer use. Payment is recorded manually; no GCash, card gateway or online payment processing is connected.

## Existing browser data

The earlier FreshWash prototype stored customer data in browser `localStorage`. This version uses SQLite and does not silently import plaintext passwords from the old prototype. Keep a backup of the old browser data if you need it for reference; create new accounts in this version.

## Before submission

- Each group member must review and explain the files they commit.
- Add each member's real Git commits and tag the corresponding milestones `activity-1` through `activity-6`.
- Complete the instructor's documentation template, add screenshots from the running application, and export the completed document to PDF under `docs/`.
- Review and personalize every entry in `AI_LOG.md`; add actual member names, review dates and commit hashes.
- Do not invent screenshots, GitHub links, team contributions or commit hashes.


## Role-based dashboards (Blue Edition)

FreshWash now separates the workspace by account role:

- **Administrator:** overview, all customer orders, payment status/POS-style payment recording, customer directory, sales reports, and delivery rider account management. Admins can assign a rider to an order from All Orders.
- **Delivery rider:** sees only assigned deliveries, customer pickup details, contact number, schedule, and can update progress to Picked Up, On the Way, or Delivered.
- **Customer:** sees a service gallery with real project images and per-kilogram prices, places orders, reviews personal orders, tracks an order, and manages their profile.

### First-run accounts

Run `npm run seed` after `npm install`. It creates the administrator and sample rider if they do not already exist. Defaults are:

- Admin: `admin` / `ChangeMe123!`
- Rider: `rider` / `Rider123!`

Change these passwords and set a strong `JWT_SECRET` in `.env` before deployment. You can override the sample account values with `ADMIN_*` and `RIDER_*` environment variables.

### Rider workflow

1. Sign in as admin and open **Delivery riders**.
2. Create a rider account, or use the seeded `rider` account.
3. Open **All orders** and choose a rider in the **Assign rider** field.
4. Sign in as that rider in a separate browser/session and open **Assigned deliveries**.
5. Update delivery progress. Marking an order Delivered also marks its order status Completed.

### Notes on reference features

The blue customer service gallery, order tracking, customer management, payment recording, sales reporting, inventory and expense recording, activity logs, staff/rider accounts, and rider delivery workflow are implemented. True automatic SMS/email notifications require credentials and a paid or configured messaging/email provider; the current app does not send messages externally. The admin can record payment status on each order; a separate cash-register hardware/POS integration is not included.

FreshWash contact information updated.
