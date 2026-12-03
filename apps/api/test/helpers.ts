// Builders for the tests: a logged-in customer.
import request from "supertest";
import { createApp } from "../src/app.ts";

const app = createApp();
export const api = () => request(app);

/** Logs in a customer through the (mocked) Firebase phone login. */
export async function loginUser(phone = "+919876543210") {
  const res = await api()
    .post("/auth/firebase")
    .send({ idToken: `phone:${phone}`, client: "app" });
  if (res.status !== 200) throw new Error(`Login failed: ${JSON.stringify(res.body)}`);
  return {
    token: res.body.accessToken as string,
    refreshToken: res.body.refreshToken as string,
    userId: res.body.user.id as string,
  };
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });
