# Green Light — Smart Campus Canteen

A frontend-only academic canteen system for Iqra University. Open the GitHub Pages address or serve this folder from a local HTTP server.

## Student portal
- Registration with a unique, case-insensitive username (4–24 letters and digits, both required), a letters-and-spaces display name, a unique University ID in the format IU00-0000-0000, and password confirmation.
- Username or University ID login, account-specific menu, favourites, cart and order history.
- Food search, category and price filters, pickup ordering, notes, receipts, reorder, cancellation and pickup status.

## Staff portal
- Choose Staff on the sign-in page. On first use in a browser, create the staff account; subsequent visits require its username and password.
- Separate staff dashboard with recorded daily sales, active orders, stock alerts and seven-day sales.
- Order queue, status updates, recorded counter payments, stock/price edits, add/hide/delete items, student list, open/close canteen and CSV export.
- Use separate browser tabs for student and staff sessions on the same origin. Or sign out and sign in to the other role.

## C++ / WebAssembly
The existing `canteen.cpp` function `checkout_add_line` is compiled into `canteen-checkout.wasm`, loaded by `canteen-checkout.js`. It remains the mandatory arithmetic engine for:
- Validating order quantity against available stock
- Calculating per-line and cart totals
- Revalidating every item at checkout before updating inventory
- Validating staff price/stock entries together with JS input checks
- Adding collected sales for dashboard totals and daily chart values

The browser uses JavaScript for text/ID validation, password hashing, sessions, rendering and storage. No compilation is required for visitors. Rebuild the C++ module with Emscripten if you change the C++ source:

```sh
em++ canteen.cpp -std=c++17 -O2 --no-entry -sMODULARIZE=1 -sEXPORT_NAME=createCanteenModule -sENVIRONMENT=web -sEXPORTED_FUNCTIONS=_checkout_add_line -o canteen-checkout.js
```

## Running locally
```sh
python3 -m http.server 8000
```
Open http://localhost:8000. WebAssembly and Web Crypto need a suitable served page (HTTPS or localhost).

## Scope and limitations
No backend, external database, or online payment service. Data is stored in localStorage; passwords are salted and hashed using Web Crypto PBKDF2, and role sessions are in sessionStorage. Client-side role checks prevent ordinary UI navigation into the wrong portal, but anyone with browser storage/devtools access can modify local data and roles. Initial staff setup is available to the first person using a fresh browser. Do not use real credentials. Data is not shared across devices; within the same origin/browser, open tabs receive storage updates. Concurrent writes between tabs are not transactionally synchronized. Previous local menu and historical orders are migrated; old orders remain staff-visible, but will not be assigned to newly registered students. No real financial transactions occur. Initial food catalog prices are illustrative and can be edited by staff. Food photos are generated illustrations of the dishes, not actual campus photographs.

## Visual design
The campus edition uses locally bundled DM Sans and Space Grotesk (SIL OFL; license files in assets/fonts), a warm ivory and charcoal palette with lime accents, horizontal student navigation, and a separate staff workspace. Food and campus-lunch imagery is illustrative, generated for the project. The redesign does not change the data schema, authentication model or C++ module.
