import { Page, PageHeader } from "@/components/page.tsx";
import { CallShop } from "../CallShop.tsx";

export function PrivacyPage() {
  return (
    <Page narrow>
      <PageHeader title="Privacy policy" subtitle="Last updated December 2026" />
      <article className="grid gap-5 rounded-xl border bg-card p-5 leading-7 [&_h2]:text-lg [&_h2]:font-semibold [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
        <p>
          AnkitMart is a local grocery shop. This policy explains what we collect when you use our
          website or Android app, and what we do with it.
        </p>
        <section className="grid gap-2">
          <h2>What we collect</h2>
          <ul>
            <li>Your mobile number, to log you in with a one-time code.</li>
            <li>
              Your name, and the addresses you save, with the map pin you set, so we can deliver.
            </li>
            <li>
              If you tap Detect my location, your position is used only on your phone to find your
              area. We don't save it.
            </li>
            <li>Your orders, and for UPI payments the transaction reference (UTR) you send.</li>
            <li>In the Android app, a notification token, to tell you about your orders.</li>
            <li>
              In the Android app, crash reports: what went wrong and the phone's model, so we can
              fix it.
            </li>
          </ul>
        </section>
        <section className="grid gap-2">
          <h2>How we use it</h2>
          <p>
            Only to take, deliver and support your orders. We don't sell your data, show ads, or
            share it with anyone except the services that run the shop: Google Firebase sends the
            login code and app notifications, and collects the app's crash reports. On the website,
            Google also checks that a person, not a bot, is asking for the code. Cloudflare carries
            the traffic between you and us, and OpenStreetMap provides the map, so it sees which
            area of the map you open.
          </p>
        </section>
        <section className="grid gap-2">
          <h2>Delivery tracking</h2>
          <p>
            While your order is out for delivery, the Android app can show you where the delivery
            person is. We keep only their latest position, never a history, and never track
            customers.
          </p>
        </section>
        <section className="grid gap-2">
          <h2>Deleting your account</h2>
          <p>
            You can delete your account in the app or at {location.host}/account/delete once every
            order is delivered or cancelled, and no payment check or refund is waiting. We then
            delete your name, phone number, addresses and login straight away. Past orders stay for
            the shop's accounts and tax records, without your name, phone number, address or any
            reason you gave for cancelling. The pincode, any UTR and the shop's own notes about the
            order stay with it.
          </p>
          <p>
            If your account is blocked, contact the shop first. We'll unblock it so that you can
            delete it.
          </p>
        </section>
        <section className="grid gap-2">
          <h2>Contact</h2>
          <p>For any question about your data, please contact the shop.</p>
          <CallShop className="w-fit" />
        </section>
      </article>
    </Page>
  );
}
