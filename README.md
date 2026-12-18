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
Use the published GitHub Pages site, or run `python3 -m http.server 8000` in this folder and open http://localhost:8000. Checkout loads the Wasm file over HTTP.

## C++ checkout
When the student submits the order, JavaScript passes each line’s price, quantity and available stock into `canteen.cpp`. The C++ function checks stock and calculates the running total. The browser saves the order and deducts stock only after every line passes.

Build with the Emscripten SDK (built with 7.0.5):

```sh
em++ canteen.cpp -std=c++17 -O2 --no-entry \
  -sMODULARIZE=1 -sEXPORT_NAME=createCanteenModule -sENVIRONMENT=web \
  -sEXPORTED_FUNCTIONS=_checkout_add_line -o canteen-checkout.js
```

Publish both generated files, `canteen-checkout.js` and `canteen-checkout.wasm`, alongside the website. Visitors open the site normally without installing the compiler.

## Demo walkthrough
Add food to your tray, enter a sample student name and ID, and place an order. Open Staff dashboard to advance the order through preparing, ready and collected. My orders displays the status. Manage menu lets you edit prices and stock.

## Scope
This academic prototype uses HTML, CSS, vanilla JavaScript and C++ compiled to WebAssembly. Data persists in localStorage on one browser and syncs between tabs on that same origin. There is no backend, authentication, real payment processing or cross-device order sharing. Staff controls are intentionally accessible for demonstrations. Use sample student information. Sales are recorded when staff mark an order collected. A production deployment needs server-side accounts, authorization and a shared database.
