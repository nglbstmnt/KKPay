import { HatiMark, Logo } from "@/components/Logo";
import { Splitter } from "@/components/splitter/Splitter";

const steps = [
  { number: "1", color: "var(--bayad-green)", title: "I-scan o i-paste", body: "Kunan ng photo ang resibo o i-paste mula sa GC. Babasahin ang items at presyo. Lahat editable, kasi minsan malabo ang thermal print." },
  { number: "2", color: "var(--kuripot-gold)", title: "Hatiin", body: "Pantay, per item, o custom na porsyento. Piliin kung sino ang kasama at sino ang nagbayad ng bawat item." },
  { number: "3", color: "var(--utang-pink)", title: "Singilin", body: "Kita agad kung sino magbabayad kanino. I-copy o gawing photo, tapos i-send sa GC. Walang \"next time na lang.\"" },
];

const quotes = [
  { text: "Ikaw taya?", color: "var(--resibo-white)", isRight: false },
  { text: "Hindi, ikaw.", color: "var(--utang-pink)", isRight: true },
  { text: "KKPay na lang. Ang utang, binabayaran.", color: "var(--bayad-green)", isRight: false },
  { text: "Libre? Sa panaginip lang.", color: "var(--kuripot-gold)", isRight: true },
];

/** Landing page: header, hero with the live splitter, how it works, about and footer. */
export default function HomePage() {
  return (
    <>
      <header className="wrap">
        <nav className="site-nav" aria-label="Main">
          <Logo />
          <div className="nav-links">
            <a href="#paano">Paano</a>
            <a href="#bakit">Bakit KKPay</a>
            <a className="nav-cta" href="#hatian">Hatian na</a>
          </div>
        </nav>
      </header>

      <main>
        <section className="wrap hero" id="hatian">
          <div className="hero-top">
            <h1>Walang palibre dito.</h1>
            <div>
              <p className="hero-lede">
                I-scan ang resibo, i-tag ang barkada, at hatiin per item o by percent. Kita agad kung magkano. Hati na
                ang bill bago pa dumating ang dessert.
              </p>
              <div className="chips">
                <span className="chip" style={{ background: "var(--bayad-green)" }}>Libre ang scan. Ang bill, hindi.</span>
                <span className="chip" style={{ background: "var(--kuripot-gold)" }}>Paste lang ang photo</span>
                <span className="chip" style={{ background: "var(--utang-pink)" }}>Per item o by %</span>
              </div>
            </div>
          </div>
          <Splitter />
          <p className="hint" style={{ marginTop: 12 }}>Sample na resibo at pangalan ang laman sa umpisa. Palitan mo lang.</p>
        </section>

        <section className="how" id="paano">
          <div className="wrap">
            <h2>Tatlong tap lang, quits na.</h2>
            <div className="steps">
              {steps.map((step) => (
                <div className="step-card" key={step.number}>
                  <span className="step-number" style={{ background: step.color }}>{step.number}</span>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="about" id="bakit">
          <div className="wrap about-grid">
            <div>
              <h2>Kanya-kanyang bayad, may button na.</h2>
              <p>
                KKB ang batas ng barkada. Pinalitan lang namin ang &ldquo;B&rdquo; ng &ldquo;Pay.&rdquo; Patas, mabilis,
                at walang hiya-hiyaan: bawat share, service charge at tip, kita ng lahat.
              </p>
              <div className="twins">
                <HatiMark size={72} label="Hati twins" />
                <span>Ang Hati twins. Dalawang kalahati ng isang barya, nagtitinginan mula nang dumating ang bill.</span>
              </div>
            </div>
            <div className="quotes">
              {quotes.map((quote) => (
                <div key={quote.text} className={`quote${quote.isRight ? " is-right" : ""}`} style={{ background: quote.color }}>
                  {quote.text}
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="wrap site-footer">
        <Logo />
        <span>Bawal ang &ldquo;next time na lang.&rdquo;</span>
      </footer>
    </>
  );
}
