import {Breadcrumb} from "../geo-components";
import { meta, routes } from "../../lib/meta";
export const metadata = meta(
  4,
  "Privacy and Local Processing",
  "Learn how MemorialCard handles photos, obituary text and PDF files locally in your browser, and what remains on your device.",
);
export default function Privacy() {
  return (
    <article>
      <Breadcrumb name="Your program stays in your browser" path={routes[4]} />
      <h1>Your program stays in your browser</h1>
      <p>
        MemorialCard never collects, logs, or uploads your photos, obituaries,
        names, or program text.
      </p>
      <section className="card">
        <h2>While you edit</h2>
        <p>
          Your browser loads the site, fonts and sample portrait from this
          domain. The editor reads your chosen image in memory, checks its
          dimensions and lays out your text on your device. MemorialCard uses
          cookieless Cloudflare edge performance and aggregate pageview analytics.
        </p>
      </section>
      <section className="card">
        <h2>When you leave</h2>
        <p>
          Unsaved changes and portraits can disappear when you leave. If you
          choose Save version, this browser keeps your memorial text, including
          names and obituaries, and layout in local storage until deleted.
          Anyone using this browser profile can access that data.
          Workspace saves and exports also store a random project ID and a
          fingerprint of the name locally to recognize the same memorial.
          Billing receives a workspace ID derived by hashing the order and name. Your memorial details stay on this device.
        </p>
        <p>
          Use Clear local memorial data in the editor to remove all saved
          versions, even while signed out. Project IDs and name fingerprints
          remain in this browser. Clearing site data removes these links.
          Reenter the original name to restore access to a new purchase.
          Downloaded files remain on your device.
        </p>
      </section>
      <section className="card">
        <h2>Downloaded and printed copies</h2>
        <p>
          The PDF is created on your device. Anyone with access to the file can
          read it. On a shared computer, remove downloaded copies when finished
          and check the printer tray. If you send a file to a print shop, ask
          how long they keep copies.
        </p>
      </section>
      <p>
        For privacy questions, email{" "}
        <a href="mailto:memorialcard@aiotfy.com">memorialcard@aiotfy.com</a>.
        Please leave personal service details out of your message.
      </p>
      <section>
        <h2>Optional HQ analytics</h2>
        <p>Your browser saves your choice in localStorage. If you opt in, Aiotfy HQ receives usage events at events.aiotfy.com/v1/events with a random visitor ID valid for up to 30 days in localStorage, a session ID, channel and campaign code. Optional feedback sends only the product, a submission ID, topic, rating and reason to events.aiotfy.com/v1/feedback. Neither request includes filenames or file contents. To withdraw, select HQ analytics · change and then No thanks. Do Not Track and Global Privacy Control block both requests.</p>
      </section>
    </article>
  );
}
