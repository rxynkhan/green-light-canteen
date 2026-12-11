# GREEN LIGHT

Smart Campus Canteen Management System.

## Features
- Responsive student menu, category filters and search
- Cart, quantity controls, stock validation and pickup ordering
- Order tracking and cancellation with stock restoration
- Staff queue: Placed > Preparing > Ready > Collected
- Menu editing, new items, stock controls and collected-sales totals
- CSV order export

## Run
Open index.html in a modern browser, or serve this folder with `python3 -m http.server 8000`.

## Demo walkthrough
Add food to your tray, enter a sample student name and ID, and place an order. Open Staff dashboard to advance the order through preparing, ready and collected. My orders displays the status. Manage menu lets you edit prices and stock.

## Scope
This academic prototype uses HTML, CSS and vanilla JavaScript. Data persists in localStorage on one browser and syncs between tabs on that same origin. There is no backend, authentication, real payment processing or cross-device order sharing. Staff controls are intentionally accessible for demonstrations. Use sample student information. Sales are recorded when staff mark an order collected. A production deployment needs server-side accounts, authorization and a shared database.
