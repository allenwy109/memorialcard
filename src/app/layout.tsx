import "@fontsource/libre-baskerville/latin-400.css";
import "@fontsource/libre-baskerville/latin-400-italic.css";
import "@fontsource/source-sans-3/latin-400.css";
import "@fontsource/source-sans-3/latin-600.css";
import "./style.css";
import { Navigation } from "./controls";
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="icon" href="/favicon.svg" />
      </head>
      <body>
        <header>
          <div className="wrap row">
            <a href="/">
              <img src="/logo.svg" width="183" height="44" alt="MemorialCard" />
            </a>
            <Navigation />
          </div>
        </header>
        <main className="wrap">{children}</main>
        <footer>
          <div className="wrap row">
            <div className="row">
              <img src="/logo-dark.svg" alt="MemorialCard" width="150" />
              <span>by Aiotfy</span>
            </div>
            <a href="mailto:memorialcard@aiotfy.com">memorialcard@aiotfy.com</a>
            <div className="row">
              <a href="https://localledger.aiotfy.com">LocalLedger</a>
              <a href="https://tonefolio.aiotfy.com">Tonefolio</a>
              <a href="https://sutravedic.com">SutraVedic</a>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
