import {Breadcrumb,RelatedGuides} from "../geo-components";
import { meta, routes } from "../../lib/meta";
import { CopyButton } from "../controls";
export const metadata = meta(
  2,
  "Order of Service and Acknowledgements Examples",
  "Copy and adapt three memorial service outlines and family thank-you notes for a traditional funeral, celebration of life or graveside gathering.",
);
const examples = [
  [
    "Traditional",
    `Prelude
Welcome and opening prayer
Hymn, Be Thou My Vision
Reading, Psalm 121
Eulogy by the family
A moment of silence
Benediction and recessional`,
    `Our family thanks the members of the parish for preparing the hall and the choir for leading us in song. We are grateful to everyone who has come to be with us today.`,
  ],
  [
    "Celebration of life",
    `Piano welcome
Opening remarks by a close friend
Photographs from the family albums
Stories from the grandchildren
An invitation to share a memory
Closing song
Lunch in the garden`,
    `Thank you for bringing photographs and stories to our table. Please leave a note in the album by the door so that we can read your memories together in the weeks ahead.`,
  ],
  [
    "Graveside / intimate",
    `Gathering at the graveside
Words of welcome
Reading of a family letter
Quiet reflection
Laying of flowers
Farewell`,
    `We are grateful to the friends and neighbors who took turns driving us to appointments and bringing supper to the house. Thank you for standing beside us today.`,
  ],
];
export default function Examples() {
  return (
    <article>
      <Breadcrumb name="Order of service examples" path={routes[2]} />
      <h1>Order of service examples</h1>
      <p>
        Choose a sequence that suits your gathering. Copy the order into Page 2
        and the acknowledgements into Page 4. Add the names of readers and
        musicians once they are confirmed.
      </p>
      {examples.map(([title, order, note]) => (
        <section className="card" key={title}>
          <h2>{title}</h2>
          <div className="example">
            {[order, note].map((value, i) => (
              <div key={i}>
                <h3>{i ? "Acknowledgements" : "Order of service"}</h3>
                <p>{value}</p>
                <CopyButton value={value} />
              </div>
            ))}
          </div>
        </section>
      ))}
      <a className="primary" href="/">
        Create a program
      </a>
    <RelatedGuides links={["paper","printing"]}/>
    </article>
  );
}
