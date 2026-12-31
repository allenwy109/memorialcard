import {Breadcrumb} from "../geo-components";
import { meta, routes } from "../../lib/meta";
const billing = process.env.NEXT_PUBLIC_BILLING_ORIGIN;
const live = process.env.NEXT_PUBLIC_BILLING_ORIGIN === "https://billing.aiotfy.com";
export const metadata = meta(
  3,
  "Pricing and Availability",
  billing
    ? "Preview programs and print test sheets for free. Program PDF downloads require an active workspace."
    : "Compare free browser previews and test sheets with planned family and print shop pricing. Program downloads are currently free.",
);
export default function Pricing() {
  return (
    <article>
      <Breadcrumb name="Pricing" path={routes[3]} />
      <h1>Pricing</h1>
      {billing ? (
        <p>
          Preview your program and print a calibration sheet for free. To download
          the program PDF, verify your email and activate a purchased workspace.
        </p>
      ) : (
        <p>
          Online checkout is opening soon. Email{" "}
          <a href="mailto:memorialcard@aiotfy.com">memorialcard@aiotfy.com</a>{" "}
          for print shop licensing or early access. You can use the editor and
          download your program PDF for free today. No payment details are collected.
        </p>
      )}
      <section className="card">
        <h2>$0 · Free calibration test sheet &amp; browser preview</h2>
        <p>
          Try every template, check photo resolution and text fit, and print a
          folded test sheet before using your chosen paper.
        </p>
        <a className="primary" href="/">
          Open the free editor
        </a>
      </section>
      <h2>{billing === "https://billing-sandbox.aiotfy.com" ? "Test pricing" : billing ? "Pricing" : "Planned pricing"}</h2>
      <section className="card">
        <h2>$14.99 · Single Family Program</h2>
        <p>
          One four-page program for a single service, ready to print as many
          copies as the family needs.
        </p>
        {live && <a className="primary" href="#billing-account">Buy</a>}
      </section>
      <section className="card">
        <h2>$19.99 · Print Shop / Multi-Version Pack</h2>
        <p>
          For families or printers preparing several versions of a program, such
          as different service schedules or reception details.
        </p>
        {live && <a className="primary" href="#billing-account">Buy</a>}
      </section>
    </article>
  );
}
