/** The everyday things on the list, ticked off one by one. */
const ITEMS = ["Milk, 1 litre", "Tomatoes, ½ kg", "Atta, 5 kg", "Eggs, 6"];

/**
 * Wide screens, beside the banners: a shopping list on a notepad. A tick draws itself beside
 * each item in turn as it's crossed out, a "Packed" stamp lands when all are done, then the list
 * starts again. Drawn in code; for people who ask for less motion it shows the finished list.
 */
export function ShoppingList() {
  return (
    <div
      aria-hidden
      className="shopping-list relative hidden items-center justify-center overflow-hidden rounded-[2rem] bg-[radial-gradient(120%_90%_at_20%_10%,#f3faf5_0%,#dcefe3_100%)] lg:flex"
    >
      <div className="relative w-[78%] max-w-72 -rotate-2 rounded-[6px] bg-white px-5 pt-4 pb-3 shadow-[0_18px_40px_-18px_rgb(29_43_36/0.45),0_2px_6px_rgb(29_43_36/0.08)]">
        <span className="absolute -top-2 left-1/2 h-4 w-16 -translate-x-1/2 rotate-3 bg-[#fbe3c2]/85" />
        <p className="font-heading text-base font-semibold text-[#1d2b24]">Today's list</p>
        <ul className="mt-1 bg-[repeating-linear-gradient(180deg,transparent_0,transparent_1.625rem,#e3ece6_1.625rem,#e3ece6_calc(1.625rem+1px))]">
          {ITEMS.map((item, i) => (
            <li
              key={item}
              className="flex h-[1.625rem] items-center gap-2.5 text-sm text-[#2e3d36]"
            >
              <svg viewBox="0 0 20 20" className="size-4 shrink-0">
                <title>Done</title>
                <rect
                  x="1.5"
                  y="1.5"
                  width="17"
                  height="17"
                  rx="4.5"
                  fill="none"
                  stroke="#b9cbbf"
                  strokeWidth="1.6"
                />
                <path
                  className="list-tick"
                  d="M5.5 10.5 L8.8 13.6 L14.8 6.6"
                  fill="none"
                  stroke="#23754a"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  pathLength={1}
                  style={{ animationDelay: `${i * 0.9}s` }}
                />
              </svg>
              <span className="list-text relative" style={{ animationDelay: `${i * 0.9}s` }}>
                {item}
              </span>
            </li>
          ))}
        </ul>
        <span className="list-stamp absolute right-3 bottom-3 flex size-16 items-center justify-center rounded-full border-[2.5px] border-[#e2580f] bg-white/70 text-xs font-extrabold tracking-wide text-[#e2580f]">
          Packed
        </span>
      </div>
    </div>
  );
}
