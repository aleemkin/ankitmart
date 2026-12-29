import { z } from "zod";
import { DeliveryChoice, PaymentMethod } from "#shared";

/**
 * What the customer picked at checkout, kept while they leave it, such as to add an address, and
 * over a reload: after an order without an answer, the next try must not go somewhere else.
 */
const Picked = z.object({
  userId: z.string(),
  addressId: z.string().optional(),
  /** The area they shopped in when they picked the address. Choosing another one counts instead. */
  pincode: z.string().optional(),
  delivery: DeliveryChoice.optional(),
  paymentMethod: PaymentMethod.optional(),
});
type Picked = z.infer<typeof Picked>;

const KEY = "am_checkout";
let picked: Picked | undefined;

function read(): Picked | undefined {
  try {
    return Picked.safeParse(JSON.parse(sessionStorage.getItem(KEY) ?? "null")).data;
  } catch {
    return undefined;
  }
}

export function pickedBy(userId: string): Picked {
  picked ??= read();
  return picked?.userId === userId ? picked : { userId };
}

export function rememberPicked(userId: string, change: Partial<Omit<Picked, "userId">>): void {
  picked = { ...pickedBy(userId), ...change };
  try {
    sessionStorage.setItem(KEY, JSON.stringify(picked));
  } catch {
    // Storage full or blocked: kept until the page is reloaded.
  }
}

/** After an order was placed: the next one starts from the beginning. Also when the login ends. */
export function forgetPicked(): void {
  picked = undefined;
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Without storage there's nothing to remove.
  }
}
