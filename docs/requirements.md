# AnkitMart (ankitmart.in): Requirements & Decisions

A daily-needs grocery mart, rebuilt from scratch. It is a small local shop with very few users.
The tech stack is in [tech-stack.md](tech-stack.md).

**Guiding rule:** keep it a simple e-commerce app with no over-engineering. Nothing should break, so use basic safety measures such as idempotency keys, unique indexes and conditional updates.

## Platforms

| Platform | Who uses it |
|---|---|
| Android app (Flutter) | Customers. No iOS. The same app has an **admin mode** for deliveries, the map and live tracking (see [Admin mode & live tracking](#admin-mode--live-tracking-android-app)). |
| Website (React SPA) | Customers, plus the admin panel |
| Admin panel (website) | One admin, who also delivers the orders. Mobile-first, because it's used on a phone while out delivering. |

- **Domains:** `ankitmart.in` serves the website, with the admin panel at `ankitmart.in/admin`. `api.ankitmart.in` serves the API, including `/media/*`, through Cloudflare Tunnel.
- **Language:** English only, everywhere.

## Authentication

- **Customers:** Firebase phone OTP, on both the app (`firebase_auth`) and the website (Firebase JS SDK).
  - The Firebase project needs the **Blaze plan**. The first 10 SMS a day are free, then about $0.07 per SMS in India.
  - The client sends the Firebase ID token once to `POST /auth/firebase`. The API checks it with `firebase-admin` and issues its own access and refresh tokens.
  - Safeguards: allow SMS to **India only**, set a **budget alert**, and use Firebase test numbers during development. No App Check.
- **Admin:** username and password (argon2 hash). There is a single admin account. It logs in to the website's admin panel and to the Android app's admin mode.
- **Where tokens are kept:**
  - App: the access and refresh tokens are kept in `flutter_secure_storage`.
  - Website: the access token is kept in memory only. The refresh token is in an httpOnly, Secure, `SameSite=Strict` cookie set by `api.ankitmart.in`. The website calls the API with `credentials: 'include'`, and CORS allows only `https://ankitmart.in`. JavaScript can't read the refresh token, and other sites can't use it.

## Account deletion

- Customers can delete their account in the app and on the website (Profile → Delete account). The website page, `ankitmart.in/account/delete`, is also the deletion link that Google Play requires in the store listing.
- It's allowed only when the customer has **no orders in progress**: every order is `delivered` or `cancelled`, no refund is pending, and no delivered order has a UPI payment the admin still has to check. A payment that wasn't found doesn't stop it, or a customer who never pays could never delete their account. Until then, the button explains why it can't delete yet.
- After the customer confirms, the account is deleted straight away:
  - their profile, addresses, sessions and FCM tokens are deleted, and so is their Firebase user (with `firebase-admin`), so the same phone number can later sign up as a new customer;
  - their past orders stay for the shop's records, with the name, phone, address, `userId` and any reason the customer typed when cancelling removed. The pincode, the UTR and the notes the admin typed stay.
- A **blocked** customer can't log in, so they can't delete their account themselves. They're told to contact the shop, which unblocks them for it.
- A customer can save up to 20 addresses.
- **Logging out** forgets what the phone or browser keeps about that person: recent searches, the choices at checkout, an order without an answer. The cart and the area stay. On the website it counts for the browser's other tabs too. When a login ends by itself, the person is told, and what they need to go on is kept for them only.
- The privacy policy (`ankitmart.in/privacy`) states all of this: what is collected, when an account can be deleted, and what is kept afterwards.

## Pincodes

- The admin manages a list of pincodes the shop delivers to.
- Each product is tied to one or more pincodes. When adding a product, the default will select all pincodes.
- When adding a pincode, the admin chooses either **add it to all products** or **add it to none** (then ties products to it one by one).
- **No location set (website):** on arrival a "Welcome to Ankitmart" dialog asks for the delivery location and can't be closed until one is set, like Blinkit. Customers tap **Detect my location** (the phone's GPS, matched to the nearest area the shop serves within 6 km), search the areas by name or pincode (`GET /pincodes`), or pick a saved address, which checkout then starts with. The admin pins each area on the map once (Pincodes page, free OpenStreetMap); no geocoding service is used. Only shopping needs a location: the customer's orders and account, the privacy page and the account deletion page open without one.
- **No location set (app):** the same question, in a sheet over the home page. It can't be closed, but the Orders and Account tabs stay in reach. Changing the location later opens the same sheet, with a close button.
- **Location set:** customers see only products for their pincode, taken from the selected address or entered before login, and can add them to the cart.
- If they enter a pincode the shop doesn't deliver to, the dialog says "We don't deliver to <pincode> yet" and asks for another location. Checkout needs an address in an active pincode, and `POST /orders` refuses any other pincode.
- **What the customer picked at checkout stays picked** while they leave it and, on the website, over a reload: after an order without an answer, the next try must not go to another address. Choosing another area while checkout is open picks an address there, or asks for one.
- **An order goes through only when everything in the cart is available.** Items can run out or change while they sit in the cart, so the cart calls `POST /cart/quote` each time it opens and again at checkout. Items that are out of stock, short of the quantity, or not available in the delivery pincode are marked. The customer must remove or reduce them before Place order is enabled. `POST /orders` checks again and refuses the whole order if anything is missing.
- Stock and price are the **same in every pincode**.
- A **switched-off category** works the same way: its products aren't listed, found by search or sold, and those already in a cart are marked. Orders already placed go on. Switching it on brings everything back.
- Pincodes are **deactivated, never deleted**. A switched-off pincode lists no products, so nothing is sold there and no product has to be updated. Customers who had chosen it are told, and asked for another location.
- **Search** looks for every word in the product's name and its sizes, in any order. Only when that finds nothing are the names of the categories searched too.
- A new product is tied to switched-off pincodes too (unless the admin unticks them), so it's there when they're switched on again.

## Stock

- A size's price and MRP must be above ₹0.
- Each variant's `stock` is the number of units **still available to order**.
- Placing an order takes the ordered quantity out of stock straight away. This applies to every payment method, including UPI prepaid, where stock is taken before the admin checks the payment.
- Cancelling an order, by the customer or the admin, puts its quantities back into stock.
- The admin edits only the available stock: they can add units, reduce them or set the stock to 0. Units already in orders can't be taken back; the only way to free them is to cancel the order.
- The product edit form never overwrites `stock`. Stock is changed with a separate +/− adjustment that applies only where the result stays ≥ 0, so it can't undo an order placed at the same moment. The website also sends the stock the admin saw (`expectedStock`): if it's different by then, nothing changes and the admin is told, so tapping again after a lost answer can't add the units twice.
- **Two devices:** the product form sends the `revision` it was opened with. If the product was saved elsewhere since, the save is refused, so an old price can't come back.
- **No doubles:** two products, two categories, two slots or two sizes of one product can't have the same name, ignoring capitals and spaces.
- **Limits against typing mistakes:** 10,000 units in stock, ₹1,00,000 for a price or MRP, ₹10,000 for a fee or the minimum order. An order can have up to 50 of one size and 300 different ones.

## Carousel (banners)

- Banners are managed by the admin. Each is **one 2:1 picture** shown on every screen size (1656 × 828), and it's **not a link**: tapping it does nothing. It has no title.
- **Position:** the admin picks a banner's or category's place in its list, and the others move to make room. A new one goes last.
- **At most 8 can be on at once.** One that is switched off or has ended takes no place; one waiting for its first day does. With all 8 taken, a new banner can only be saved switched off.
- **Dates:** the first and last day are whole days in India time, and both are optional.
- **Picture size:** at least 1656 × 828 pixels. A smaller picture is refused, because it would be blurry. For a bigger one, the admin chooses the part to use (drag and zoom) before it's uploaded, so the original can be of any shape.
- Upload: `multer` → `sharp` (fixed 2:1 aspect ratio, WebP) → saved in MinIO. The API checks the size too.
- Images are served from `GET /media/*` with long-lived cache headers, so browsers and the app keep them after the first load.
- Website: shadcn/ui Carousel (built on Embla). App: `PageView` with a timer and dot indicators, no extra package.

## Payments (no payment gateway)

The client doesn't want a gateway because of its ~2% fee.

1. **Pay on delivery:** the customer pays cash or scans the shop's UPI QR at the door. The admin records which one.
2. **UPI prepaid with manual check (default):**
   - Build a UPI link `upi://pay?pa=<shopVPA>&pn=AnkitMart&am=<amount>&tn=<orderNo>&cu=INR`. The app opens it so the customer can choose a UPI app; the website shows it as a QR code.
   - The customer submits the **UTR** (12 digits) **once per order**. `POST /orders/:id/payment` is accepted only while the payment is `pending`. A customer who paid just before the order was cancelled can still send it once afterwards: the payment then appears under Refunds, and the admin checks it before sending anything back.
   - The admin checks it against the bank or merchant app and marks it Verified or Rejected.
   - Never trust the result the UPI app reports back. Only the admin's check counts.
   - Put a unique index on the UTR so one payment can't be reused.
   - Stock is taken when the order is placed, not when the payment is verified.
   - If the UTR is rejected, the customer **can't submit another one**. They're told that the payment wasn't found, and to call the shop or pay when the order is delivered. The order goes on: the admin collects the money at the door (cash or UPI), or cancels the order.
   - If the money turns up after all, the admin can change a UTR that wasn't found to received ("I found the payment"). On a cancelled order it then appears under Refunds. No other step goes backwards.
   - An order can be delivered while its UTR is still unchecked. The payment then stays `submitted`, so the admin can still verify or reject it afterwards, unless they record that they collected the money at the door instead. Delivered orders with a UTR still to check stay on Today until it's done (`GET /admin/payments/unsettled`). The page **UPI payments** also lists the ones that weren't found and aren't paid yet.
   - Once the UTR is verified, the admin can't record money collected at the door as well.
   - If a UTR is rejected after the delivery, the admin records the money once the customer has paid (`POST /admin/orders/:id/payment/collect`).
   - If no UTR has been sent by the time the order is out for delivery, the customer can still pay at the door (cash or UPI), and the page tells them so. Before that, the admin may cancel it.
   - The admin cancels unpaid prepaid orders by hand. There is no background job for this.
   - **Refunds are manual.** When an order with a submitted or verified UTR is cancelled, by the customer or the admin, it appears in a **Refunds** section of the admin panel. The admin sends the money back by UPI and marks the refund done, with a note such as the refund's UTR. Orders whose UTR was rejected, or that never had one, don't appear there. Once a refund is marked done, the payment can't be rejected any more.

## Orders & delivery

- Order status: `placed → confirmed → packed → out_for_delivery → delivered`, or `cancelled`. Customers can cancel only before the order is packed; the admin can cancel at any time before it's delivered, with a reason.
- **Orders can't be edited** once placed. The admin can't remove or reduce items in an order, because those units are already set aside for it. The only option is to cancel the whole order.
- **Order status doesn't wait for the UPI check.** The admin can confirm, pack and deliver an order while its payment is still `submitted`; the order status and the payment status move separately.
- Every status change is added to `statusHistory`, which shows as a timeline to the customer, and sends an FCM push notification to the customer's Android app (except when the customer cancelled the order themselves).
- **Push notifications go to the Android app only:** to customers, and to the admin in admin mode. The website gets no push.
- The admin is notified of **new orders, submitted UTRs and orders the customer cancels**. Each one is pushed to the app and also saved in the database (`AdminNotification`). The website admin panel shows the saved ones while it's open, checking about every 30 seconds. Each has a **Dismiss** button, and a **Remove all** button clears the ones on screen; both delete them from the database. A notice also goes by itself once its work is done: the order is confirmed, or its payment checked. A cancellation stays until it's dismissed.
- The admin panel has a "Today's deliveries" list with a call button (`tel:`), a Navigate button (a `geo:` link that opens the phone's map app) and Mark delivered + Collected (cash/UPI) buttons. It also says how many orders are due tomorrow. The Android app's admin mode has the same list plus a map and live tracking (see below).
- Addresses store a map pin (`lat`/`lng`) along with the text address. The customer sets the pin from the phone's GPS or by dragging it on the map. The pin has to be within 6 km of the pincode's area pin, the same distance as "Detect my location": otherwise the address isn't saved, and `POST /orders` refuses one saved earlier. Areas the admin hasn't pinned can't be checked. Areas less than 6 km apart can't be told apart by the pin. The admin is asked before saving an area's pin that is over 15 km from every other area, or over 6 km from where it was. The map in the address form is locked until the customer taps to move the pin, so scrolling never moves it. It's locked again after "Use my current location", and a rough position doesn't count as the pin.
- **Delivery slots** are simple labels such as "7–9 AM" and "5–7 PM", which the admin switches on or off. Customers can pick today's slots that haven't started yet, or tomorrow's. There are no capacity limits or cutoffs. The order also carries the slot's label the customer saw (`slotLabel`): if the admin changed it meanwhile, the order is refused and they choose again. Orders already placed keep their old time.
- **Express delivery:** at checkout the customer picks either a slot or Express. Express costs extra: the admin sets and changes the charge (`expressFee` in Settings), and it is added on top of the delivery fee. The admin has one switch (`expressEnabled` in Settings) that turns Express on or off for everyone, and the option is hidden while it's off. Express has no hours: customers can choose it at night too, unless the admin switches it off. `POST /orders` checks the switch too, so if Express was turned off after the customer opened checkout, the order is refused and they're asked to pick a slot. Express orders are marked as Express in "Today's deliveries".
- **Shop open/closed:** the admin has one switch (`storeOpen` in Settings) that pauses all orders, for example on a holiday or when the admin is away. While it's off, customers can still browse and use the cart, but the app and website show "Shop is closed right now" and Place order is disabled, for every slot including tomorrow's. `POST /orders` checks the switch too and refuses the order.
- **Shop phone:** the admin sets a phone number for customers (`shopPhone` in Settings). It's shown as a call button on every order, in the footer and wherever customers are told to contact the shop. While it's empty, the buttons are hidden and Settings warns the admin.
- **Shop's UPI ID:** it can be changed but not emptied once it's set, because unpaid orders still need it. To stop UPI payments, the admin switches them off.
- **Fees:** the admin sets the delivery fee and the Express fee in the admin panel (`deliveryFee` and `expressFee` in Settings). The app and website read them from `GET /settings/public` and show them at checkout. The server recalculates both when the order is placed, as it does for prices.

## Admin mode & live tracking (Android app)

- **Admin mode:** the Android app has an Admin login (the same username and password as the admin panel). After login the app shows the admin screens instead of the shop. Customers never see them.
- Admin mode has:
  - **Today's deliveries** as a list and as a map: a pin for every order (Express ones marked), the admin's own position, and the list sorted nearest first.
  - A call button (`tel:`), a **Navigate** button (a `geo:` link that opens the phone's map app, such as Organic Maps or OsmAnd), and Mark delivered + Collected (cash/UPI).
  - **Start delivery / Stop** for live location sharing.
  - Push notifications for the admin (new orders, submitted UTRs, customer cancellations).
  - **Admin website**, the last button of the bottom bar: the website's admin panel (`/admin`), shown inside the app for everything admin mode doesn't have itself. The website keeps its own login there until the admin logs out of the app. Links to any other site open outside the app.
- **Live tracking:**
  - When the admin taps Start delivery, the app runs a location foreground service with a "Sharing location for deliveries" notification. It keeps working with the screen off or the navigation app in front, and sends the position to `POST /admin/location` about every 20 seconds.
  - The API keeps only the latest position (`AdminLocation`), not a history.
  - **One phone shares at a time.** Several phones can be logged in as admin, but only the one that started the delivery sends its position. The API tells phones apart by their login session.
    - If another phone taps Start delivery, the API answers 409 `SHARING_ELSEWHERE` and the app says "Another phone is already sharing" and asks whether to use this one instead, which stops the other. On yes, it sends its first position with `takeOver: true`, and only that one.
    - A phone that gets `SHARING_ELSEWHERE` while it is sharing was replaced: it stops its location service and says so. It never sends `takeOver` by itself.
    - Stop from a phone that isn't sharing does nothing.
    - After 5 minutes without a position from the sharing phone, another phone can start without being asked. The app also stops sharing before it logs out, and the API stops it when the admin's login ends.
  - While a customer's order is `out_for_delivery`, their Android app polls `GET /orders/:id/tracking` about every 20 seconds and shows the admin's position and the delivery pin on a map. The API returns the position only for the customer's own order, and only while it is out for delivery.
  - Sharing stops when the admin taps Stop, or by itself when no orders are left out for delivery.
  - The website shows only the status timeline, with no tracking map.
  - On phones such as Xiaomi or Realme, battery optimisation has to be turned off for the app, or Android may stop the sharing.
- **Maps are 100% free, with no Google Maps:** OpenStreetMap tiles (`flutter_map` in the app, Leaflet on the website). There are no map API keys and no geocoding service. Follow OpenStreetMap's tile usage policy: the app identifies itself and never bulk-downloads tiles.
- **Google Play review:** the tracking ships in the Play Store app.
  - It uses only while-in-use location (`ACCESS_FINE_LOCATION`) and a `location` foreground service started from the screen, so it doesn't need the background-location permission.
  - The Play Console needs the foreground-service declaration: what the feature does and a short video of the admin sharing location during a delivery.
  - The data safety form declares precise location (customers' address pins and the admin's position).
  - Google's reviewers get the admin login (the single admin account) in the Play Console's App access section. It opens the live shop, so the first review goes in before there are real customers, and a changed password has to be changed there too.

## Festival themes (Android app)

- The app has its own look (Classic) and one for each of seven festivals: **Holi, Eid, Ganesh Chaturthi, Navratri, Diwali, Christmas and New Year**. A theme changes the colours of the whole app and draws the festival on the home page. The festival's greeting ("Happy Diwali") is drawn in that festival's own lettering, not as plain text. The cart in the logo stands on the header without a plate, on one line with the shop's name and the pincode; it carries the festival's things (diyas, modaks, gulal…) and moves in a small loop. The opening screen wears the theme too. Below the banners hangs the festival's own decoration, moving gently: a marigold toran with bells, lanterns, rows of diyas, a fir garland…
- **The admin chooses the theme** on the website (Settings → App theme, `appTheme` in Settings): Classic (the default) or a festival's. It's saved as soon as it's chosen, and stays until the admin chooses another: nothing changes by date. Customers can't change it. The app's admin mode always keeps one plain look of its own.
- The app never waits for it: it opens at once with the theme it saved last time and gets the settings meanwhile. A new choice comes on behind the opening if it arrives in time; otherwise it's saved, and comes on when the customer leaves the app or opens it again. It never changes while they're looking.
- The app's **icon on the phone's home screen** follows the theme too, and so does the splash screen that Android shows when that icon is tapped. Android closes an app when its icon changes, so it changes when the customer leaves the app from the home page, never during a payment or on any other page. Someone who doesn't open the app keeps the icon they had.

## Product card (Android app)

- Compact: three in a row on phones, two with large text.
- Different from the website's card on purpose: no box around it, the photo on a tinted tile, and a small rectangular **Add** on the photo's corner, which opens into − 2 +.
- The price is on a paper shelf tag, with the MRP struck through and the saving **in rupees** ("Save ₹30"), and a price per 100 g, kg, litre or piece where the size allows it.

## Reliability basics

1. An **idempotency key** on `POST /orders`: the client creates a UUID when checkout opens, and a unique index makes the API return the existing order if the same key arrives again. The client keeps an order it got no answer for, also after a restart, and asks for it with `GET /orders/by-key/:idempotencyKey`, so one lost answer can't become two orders.
2. **Unique indexes** on `phone`, `firebaseUid`, `orderNo`, `idempotencyKey` and `payment.utr`.
3. **Stock never goes negative:** a conditional `$inc` that only applies where `stock >= qty`.
4. Placing an order runs in **one MongoDB transaction** (the single-node replica set supports this).
5. **Prices are recalculated on the server**, and prices sent by the client are ignored. The client also sends the total the customer saw (`expectedTotal`, optional): if the real total is different by then, the order is refused, nothing is taken from stock, and the customer is shown the new total.
6. **zod** checks all request data. **Rate limits** apply to login, OTP and order routes.
7. **Money is stored as whole paise**, never as decimal numbers.
8. **Cancelling puts stock back exactly once:** the status change and the stock `$inc` run in one transaction, and the status update applies only if the order isn't already cancelled. Pressing cancel twice can't return the stock twice.

## Data models

```ts
User      { firebaseUid (unique), phone (unique), name, fcmTokens[], isBlocked, timestamps }
Admin     { username (unique), passwordHash, fcmTokens[] }  // tokens from the app's admin mode only
Session   { ownerId, ownerType: 'user'|'admin', refreshTokenHash, expiresAt (auto-deleted when expired) }

Address   { userId, label, name, phone, line1, landmark, pincode,
            location: { type:'Point', coordinates:[lng,lat] }, isDefault }

Pincode   { code (unique), area, isActive, pin?:{ lat, lng } }   // pin: where Detect my location finds the area
Category  { name, slug (unique), image, sortOrder, isActive }

Product   { name, slug (unique), description, categoryId, images[],
            pincodes[] (indexed), isActive,
            variants: [{ _id, label:'500 g', mrp, price, stock, isActive }],
            revision }  // goes up when the admin saves the form

Banner    { image, sortOrder, isActive, startsAt?, endsAt? }   // one 2:1 picture, not a link

Slot      { label:'5–7 PM', startTime:'17:00', isActive }

Order     { orderNo:'AM-7K3F9Q' (unique), idempotencyKey (unique), userId (null after account deletion),
            items:[{ productId, variantId, name, variantLabel, image, price, mrp, qty }],  // copied when ordered
            address:{…copied…}, pincode,
            deliveryDate,  // India date it's due: the slot's date, or the day an Express order was placed
            delivery:{ type:'slot'|'express', slot?:{ date, label, startTime } },  // slot only when type is 'slot'
            amounts:{ subtotal, deliveryFee, expressFee, total },
            payment:{ method:'cod'|'upi',
                      status:'pending'|'submitted'|'verified'|'rejected'|'collected',
                      utr? (unique when present), collectedVia?:'cash'|'upi',
                      refund?:{ status:'pending'|'done', doneAt?, note? } },  // set when a UPI order with a UTR is cancelled
            status, statusHistory:[{ status, at, by, note }], cancelReason?, timestamps }

Settings  { single document: shopName, shopPhone, upiVpa, codEnabled, upiEnabled, expressEnabled,
            minOrderValue, deliveryFee, expressFee, storeOpen, appTheme }

AdminLocation { single document: sessionId (the phone sharing), lat, lng, isSharing, updatedAt }  // only the latest position

AdminNotification { type:'new_order'|'utr_submitted'|'customer_cancelled', orderId, orderNo, refundAmount?, createdAt }
                  // shown in the website admin panel; deleted on Dismiss, Remove all, or when its work is done
```

The cart is stored on the device (`shared_preferences` in the app, `localStorage` on the website). `POST /cart/quote` takes the cart and the pincode, and returns the real prices, stock and pincode availability of each item.

## API routes

| Group | Routes |
|---|---|
| Auth | `POST /auth/firebase` · `POST /auth/refresh` · `POST /auth/logout` · `POST /admin/auth/login` · `POST /admin/auth/refresh` · `POST /admin/auth/logout` |
| Public | `GET /pincodes` (the areas the shop delivers to) · `GET /pincodes/check/:code` · `GET /banners` · `GET /categories` · `GET /products?pincode&category&q&page` (no `pincode` = all products) · `GET /products/:slug?pincode` · `GET /slots` · `GET /settings/public` · `POST /cart/quote` · `GET /media/*` · `GET /health` |
| Customer | `GET/PATCH/DELETE /me` · `GET /me/deletion` (can the account be deleted now) · `POST /me/fcm-token` (app only) · `GET/POST/PATCH/DELETE /addresses` · `POST /orders` · `GET /orders` · `GET /orders/:id` · `GET /orders/by-key/:idempotencyKey` · `POST /orders/:id/payment` (the UTR) · `POST /orders/:id/cancel` · `GET /orders/:id/tracking` (only while out for delivery) |
| Admin: catalog | `GET` (list) · `POST` (create) · `PUT /:id` (save the whole form) for `/admin/products`, `/admin/categories`, `/admin/banners`, `/admin/slots` · `GET /admin/products/:id` · `GET/POST /admin/pincodes` · `PATCH /admin/pincodes/:code` · `POST /admin/products/:id/variants/:variantId/stock` (+/− adjustment or set to 0) · `POST /admin/uploads?kind` · `GET/PATCH /admin/settings` · `POST /admin/fcm-token` (app only) |
| Admin: orders | `GET /admin/orders?status&date&deliveredOn&q` (`q`: order number, name, phone or UTR) · `GET /admin/orders/:id` · `GET /admin/deliveries/today` · `PATCH /admin/orders/:id/status` · `POST /admin/orders/:id/payment/verify` · `POST /admin/orders/:id/payment/reject` · `POST /admin/orders/:id/payment/collect` (money for a delivered order whose UTR was rejected) · `POST /admin/orders/:id/deliver` · `GET /admin/payments/unsettled` (delivered, UTR to check or not found) · `GET /admin/refunds` · `POST /admin/orders/:id/refund` (mark done) · `POST /admin/location` · `DELETE /admin/location` (stop sharing) · `GET /admin/notifications` · `DELETE /admin/notifications/:id` (dismiss) · `DELETE /admin/notifications?upTo` (remove all, or up to one) · `GET /admin/customers?q` · `PATCH /admin/customers/:id` (block or unblock) |
