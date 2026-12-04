import { describe, expect, test } from "vitest";
import { addAddress, api, bearer, loginUser } from "./helpers.ts";

describe("addresses", () => {
  test("there is always exactly one default address", async () => {
    const user = await loginUser();
    const first = await addAddress(user.token);
    const second = await addAddress(user.token);
    const defaults = async () =>
      (await api().get("/addresses").set(bearer(user.token))).body.items
        .filter((a: { isDefault: boolean }) => a.isDefault)
        .map((a: { id: string }) => a.id);

    expect(await defaults()).toEqual([first]);

    await api().patch(`/addresses/${second}`).set(bearer(user.token)).send({ isDefault: true });
    expect(await defaults()).toEqual([second]);

    await api().delete(`/addresses/${second}`).set(bearer(user.token));
    expect(await defaults()).toEqual([first]);
  });

  test("customers can't change someone else's address", async () => {
    const owner = await loginUser();
    const addressId = await addAddress(owner.token);
    const other = await loginUser("+919833333333");

    const res = await api()
      .patch(`/addresses/${addressId}`)
      .set(bearer(other.token))
      .send({ label: "Mine now" });

    expect(res.status).toBe(404);
  });
});
