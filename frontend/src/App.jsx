import { useState, useEffect } from "react";
import {
  ArrowRight,
  Menu,
  X,
  Sun,
  Moon,
  Search,
  FileText,
  Quote,
  Network,
  ScanText,
} from "lucide-react";
import "@fontsource-variable/inter/wght.css";
import courthouse from "./assets/courthouse.jpg";
import "./App.css";
import { request } from "./api";
import Workspace from "./workspace/Workspace";
import { routes } from "./workspace/data";
const links = [
  ["features", "Features"],
  ["solutions", "Solutions"],
  ["how", "How It Works"],
  ["about", "About"],
];
const sample = {
  question:
    "How have courts interpreted the right to privacy under Article 21?",
  citations: [
    {
      title: "Justice K.S. Puttaswamy v. Union of India",
      citation: "(2017) 10 SCC 1",
    },
    {
      title: "R. Rajagopal v. State of Tamil Nadu",
      citation: "(1994) 6 SCC 632",
    },
  ],
};
function Brand() {
  return (
    <a href="#top" className="brand">
      <svg
        width="32"
        height="34"
        viewBox="0 0 32 34"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M1 8 16 0l15 8-5 3-10-5-10 5v12l10 5 10-5 5 3-15 8-15-8Z" />
        <path d="m9 13 7-4 7 4-7 4-7-4Zm0 3 7 4 7-4v5l-7 4-7-4Z" />
      </svg>
      CaseGPT
    </a>
  );
}
function Start() {
  return (
    <a className="btn" href="#register">
      Start Legal Research <ArrowRight />
    </a>
  );
}
function Header({ toggle }) {
  const [open, set] = useState(false);
  return (
    <header
      onKeyDown={(e) => {
        if (e.key === "Escape") set(false);
      }}
      onClick={(e) => {
        if (e.target.closest("a")) set(false);
      }}
    >
      <Brand />
      <nav id="navigation" className={open ? "open" : ""}>
        {links.map(([id, label]) => (
          <a key={id} href={"#" + id}>
            {label}
          </a>
        ))}
        <a href="#login">Sign In</a>
        <a href="#register" className="btn">
          Get Started
        </a>
      </nav>
      {toggle}
      <button
        className="menu"
        aria-expanded={open}
        aria-controls="navigation"
        aria-label="Menu"
        onClick={() => set(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
    </header>
  );
}

function Auth({ register, onLogin }) {
  const [status, set] = useState("");
  async function submit(e) {
    e.preventDefault();
    const { name, email, password } = Object.fromEntries(
      new FormData(e.currentTarget),
    );
    set("Working…");
    try {
      if (register)
        await request("auth/register", { body: { name, email, password } });
      onLogin(await request("auth/login", { body: { email, password } }));
    } catch (err) {
      set(err.message);
    }
  }
  return (
    <main className="auth">
      <Brand />
      <form onSubmit={submit}>
        <h2>{register ? "Create your account" : "Sign in to CaseGPT"}</h2>
        {register && (
          <label>
            Name
            <input
              name="name"
              autoComplete="name"
              required
              minLength={2}
              maxLength={100}
            />
          </label>
        )}
        <label>
          Email
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete={register ? "new-password" : "current-password"}
            required
            minLength={register ? 8 : 1}
            placeholder={register ? "At least 8 characters" : ""}
          />
        </label>
        <div role="status">{status}</div>
        <button className="btn" disabled={status === "Working…"}>
          {register ? "Get Started" : "Sign In"}
          <ArrowRight />
        </button>
        <a href={register ? "#login" : "#register"}>
          {register ? "Already registered? Sign in" : "Create an account"}
        </a>
      </form>
    </main>
  );
}
function Citations({ items }) {
  return (
    <div className="sources">
      <strong>
        <Quote />
        Legal citations
      </strong>
      {items.map((item, i) => (
        <div key={i}>
          <span>{item.source_id || i + 1}</span>
          {item.title || item.citation || String(item)}
          <small>{item.title && item.citation}</small>
        </div>
      ))}
    </div>
  );
}
const features = [
  [
    "research",
    "Find judgments in the language you use.",
    "Ask a question in plain English. Hybrid search combines the meaning of your question with exact keywords, so you can look for a legal principle alongside a specific phrase or provision.",
    Search,
    "AI-powered legal research",
  ],
  [
    "analysis",
    "Read a provision in context.",
    "Explore how courts applied a provision and compare the reasoning in two judgments. For questions about a private PDF, ask about a particular clause and check the relevant passage in your document.",
    ScanText,
    "Document analysis",
  ],
  [
    "reports",
    "Keep the sources with the argument.",
    "Bring the key findings into a research report. Follow each citation back to the judgment and check the reasoning before you rely on it.",
    FileText,
    "Citation-backed reports",
  ],
];
const people = [
  [
    "Lawyers and advocates",
    "Find authorities for a submission and check how a court addressed a similar issue.",
  ],
  [
    "Legal researchers",
    "Trace a principle across judgments and compare the reasoning behind different outcomes.",
  ],
  [
    "Law students",
    "Start with a provision, then read the cases that show how it works in practice.",
  ],
  [
    "Legal teams",
    "Use a cited report to share findings and give colleagues a starting point for review.",
  ],
];
function Landing({ toggle }) {
  useEffect(() => {
    const observer = new IntersectionObserver((entries) =>
      entries.forEach(({ target, isIntersecting }) => {
        if (isIntersecting) {
          target.classList.add("visible");
          observer.unobserve(target);
        }
      }),
    );
    document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
    return () => observer.disconnect();
  }, []);
  return (
    <div id="top">
      <Header toggle={toggle} />
      <main>
        <section className="hero">
          <h1>
            Intelligent legal research.
            <br />
            Built for better decisions.
          </h1>
          <p>
            Discover relevant judgments, analyze legal documents and explore
            citation-backed insights with your AI-powered research assistant.
          </p>
          <div>
            <Start />
            <a className="btn secondary" href="#features">
              Explore Features
            </a>
          </div>
        </section>
        <img
          className="courthouse"
          src={courthouse}
          alt="A domed Indian courthouse framed by trees"
        />
        <div className="strip">
          {[
            [Search, "Hybrid Search"],
            [Network, "Multi-Agent AI"],
            [Quote, "Legal Citations"],
            [ScanText, "Document Analysis"],
            [FileText, "Research Reports"],
          ].map(([Icon, label]) => (
            <span key={label}>
              <Icon />
              {label}
            </span>
          ))}
        </div>
        <section id="features">
          {features.map(([id, title, copy, Icon, label], i) => (
            <section className="feature reveal" id={id} key={id}>
              <div>
                <strong>
                  <Icon />
                  {label}
                </strong>
                <h2>{title}</h2>
                <p>{copy}</p>
              </div>
              <div className="visual" inert>
                <div>
                  {i === 0 ? (
                    <>
                      <strong>
                        <Search />
                        Hybrid search
                      </strong>
                      <p>{sample.question}</p>
                      <Citations items={sample.citations} />
                    </>
                  ) : i === 1 ? (
                    <>
                      <strong>
                        <ScanText />
                        Example · Service agreement.pdf
                      </strong>
                      <p>When can either party terminate?</p>
                      <blockquote>
                        “Either party may terminate this agreement by giving
                        thirty days’ written notice.”
                      </blockquote>
                      <small>Clause 8 · Page 4</small>
                    </>
                  ) : (
                    <>
                      <strong>
                        <FileText />
                        Research report · Example
                      </strong>
                      <h3>Privacy under Article 21</h3>
                      <p>
                        Which judgments address the scope of privacy and
                        personal liberty?
                      </p>
                      <Citations items={sample.citations} />
                    </>
                  )}
                </div>
              </div>
            </section>
          ))}
        </section>
        <section className="block reveal" id="how">
          <h2>How it works</h2>
          <ol>
            {[
              "Ask a legal question.",
              "Retrieve relevant legal documents.",
              "Analyze legal information using AI.",
              "Review answers and supporting citations.",
            ].map((s, i) => (
              <li key={s}>
                <small>0{i + 1}</small>
                {s}
              </li>
            ))}
          </ol>
        </section>
        <section className="block reveal" id="solutions">
          <h2>Solutions</h2>
          <div>
            {people.map(([name, copy]) => (
              <div key={name}>
                <h3>{name}</h3>
                <p>{copy}</p>
              </div>
            ))}
          </div>
        </section>
        <section className="closing reveal">
          <h2>
            Spend less time searching.
            <br />
            More time understanding the law.
          </h2>
          <Start />
        </section>
      </main>
      <footer>
        <div id="about">
          <Brand />
          <p>
            CaseGPT is an AI research assistant for exploring Indian law,
            judgments and legal documents.
          </p>
        </div>
        <div>
          <b>Product</b>
          {links.map(([id, label]) => (
            <a key={id} href={"#" + id}>
              {label}
            </a>
          ))}
        </div>
        <div>
          <b>Research</b>
          {features.map(([id, , , , label]) => (
            <a key={id} href={"#" + id}>
              {label}
            </a>
          ))}
        </div>
        <small>
          © {new Date().getFullYear()} CaseGPT. For research only. AI answers
          may contain errors. Verify original sources and consult a qualified
          lawyer for legal advice.
        </small>
      </footer>
    </div>
  );
}
export default function App() {
  const [route, go] = useState(location.hash);
  const [session, setSession] = useState(() =>
    JSON.parse(sessionStorage.getItem("case-session")),
  );
  const [dark, change] = useState(() => localStorage.theme === "dark");
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    localStorage.theme = dark ? "dark" : "light";
  }, [dark]);
  useEffect(() => {
    const update = () => go(location.hash);
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  const toggle = (
    <button
      aria-label={dark ? "Use light mode" : "Use dark mode"}
      onClick={() => change(!dark)}
    >
      {dark ? <Sun /> : <Moon />}
    </button>
  );
  const page = route.slice(1);
  const protectedPage = Object.hasOwn(routes, page);
  function login(value) {
    sessionStorage.setItem("case-session", JSON.stringify(value));
    setSession(value);
    location.hash = value ? (protectedPage ? page : "workspace") : "top";
  }
  if (protectedPage || route === "#login" || route === "#register")
    return session ? (
      <Workspace
        page={protectedPage ? page : "workspace"}
        brand={<Brand />}
        session={session}
        toggle={toggle}
        logout={() => login(null)}
      />
    ) : (
      <Auth key={route} register={route === "#register"} onLogin={login} />
    );
  return <Landing toggle={toggle} />;
}
