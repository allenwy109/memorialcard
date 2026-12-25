import { meta } from "../lib/meta";
import Editor from "./editor";
export const metadata = meta(
  0,
  "Free Memorial Program Editor",
  "Create a four-page US Letter bifold memorial program. Edit a sample, check print quality and download a double-sided PDF privately in your browser.",
);
export default function Home() {
  return <Editor />;
}
