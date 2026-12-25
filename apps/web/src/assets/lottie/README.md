# Animations

Free animations from [LottieFiles](https://lottiefiles.com), under the
[Lottie Simple License](https://lottiefiles.com/page/license) (free for commercial use, no
attribution needed). Recoloured to the shop's colours, with layer names stripped to save space.
`components/lottie-art.tsx` plays them.
The Android app has its own copies of the ones it plays, in `apps/mobile/assets/lottie`.

| File | Used for | Source file |
|---|---|---|
| `empty-cart.json` | Empty cart | `https://assets-v2.lottiefiles.com/a/baec29de-1163-11ee-9879-93f5fdd16945/6ATtAVwRHH.lottie` |
| `empty-box.json` | No orders, order or product not found, empty category; admin lists | `https://assets-v2.lottiefiles.com/a/9d45e637-a529-4c28-a3a2-4b873ba96be2/NuVhfLvUlN.lottie` |
| `no-results.json` | Search with no results | `https://assets-v2.lottiefiles.com/a/c5174318-7426-11ef-9f0b-ab14c81954d7/ouUug9HZlS.lottie` |
| `not-found.json` | 404 page | `https://assets-v2.lottiefiles.com/a/b5c60402-118b-11ee-a7f7-bbcb616bb138/rdU7pmfhSn.lottie` |
| `search-start.json` | Search page before typing | `https://assets-v2.lottiefiles.com/a/a663b0ba-b43b-11ee-ab52-775ec9f4fa2a/Ok1ueuFW0q.lottie` |
| `location.json` | No saved addresses; admin: no pincodes | `https://assets-v2.lottiefiles.com/a/437ec9a2-1153-11ee-a488-2f13a9047703/BQ1jr0DzAr.lottie` |
| `all-done.json` | Admin: nothing left today, no refunds | `https://assets-v2.lottiefiles.com/a/ac84f4ca-116d-11ee-82b0-0781c06c26fa/60JBzC9y9h.lottie` |
| `calendar.json` | Admin: no delivery slots | `https://assets-v2.lottiefiles.com/a/43a64fce-1151-11ee-8209-6fb57a434973/MDWUKcsI7h.lottie` |
| `market.json` | Home page, top card beside the banners | Supplied by the shop owner |
| `delivery.json` | Home page, bottom card beside the banners | Supplied by the shop owner |

To add one: download the `.lottie` (a zip), take the JSON from its `animations/` folder, check it
has no image assets or expressions (the light player can't play expressions), and swap its colours
for the ones in `src/index.css`.
