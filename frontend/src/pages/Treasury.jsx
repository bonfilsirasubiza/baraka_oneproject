import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUp, Check, ShieldCheck, KeyRound, CalendarDays, TrendingUp, Sparkles, Mail, Lock, Landmark } from "lucide-react";
import Seo from "../components/Seo";
import ScrambleText from "../components/effects/ScrambleText";
import {
  TR_MOTION, useCountUp, useInViewOnce, usePointerTilt, useReducedMotion, useRipple, useWeakDevice,
} from "../lib/treasuryMotion";
import "../styles/treasury.css";

const TreasuryHeroScene = lazy(() => import("../components/treasury/TreasuryHeroScene"));

const NAV = [
  ["#dashboard", "Dashboard"],
  ["#controls", "Controls"],
  ["#instruments", "Instruments"],
  ["#start", "Getting started"],
  ["#security", "Security"],
  ["#pricing", "Pricing"],
  ["#note", "Monthly note"],
];

function Reveal({ children, as: Tag = "div", delay = 0, className = "" }) {
  const [ref, inView] = useInViewOnce({ threshold: 0.12, rootMargin: "60px" });
  return (
    <Tag ref={ref} className={`tr-reveal ${inView ? "is-in" : ""} ${className}`} style={{ "--tr-delay": `${delay}ms` }}>
      {children}
    </Tag>
  );
}

function Stagger({ children, className = "" }) {
  const [ref, inView] = useInViewOnce({ threshold: 0.12, rootMargin: "60px" });
  return <div ref={ref} className={`tr-stagger ${inView ? "is-in" : ""} ${className}`}>{children}</div>;
}

function RippleButton({ as: Tag = "button", className = "", onClick, children, ...rest }) {
  const { ripples, trigger } = useRipple();
  const handle = (e) => { trigger(e); onClick?.(e); };
  return (
    <Tag className={className} onClick={handle} {...rest}>
      {children}
      {ripples.map((r) => (
        <span key={r.id} className="tr-ripple" style={{ left: r.x, top: r.y, width: r.size, height: r.size }} aria-hidden="true" />
      ))}
    </Tag>
  );
}

function CountValue({ value, prefix = "", suffix = "", decimals = 0, format }) {
  const [ref, inView] = useInViewOnce({ threshold: 0.4 });
  const fmt = format ?? ((n) => `${prefix}${n.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`);
  const { text } = useCountUp(value, { duration: TR_MOTION.chart, start: inView, format: fmt });
  return <span ref={ref}>{text}</span>;
}

const CHART = {
  "3M": { value: 1248000, growth: 4.2, points: [38, 42, 40, 48, 52, 50, 58, 62, 60, 68, 74, 80], delta: "+RWF 48,000" },
  YTD: { value: 1512000, growth: 9.8, points: [24, 30, 34, 38, 44, 50, 56, 62, 68, 74, 82, 90], delta: "+RWF 132,000" },
  "1Y": { value: 1836000, growth: 12.1, points: [18, 24, 28, 36, 42, 46, 55, 60, 70, 76, 84, 94], delta: "+RWF 216,000" },
};

function HeroFluid({ pointer }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    let raf = 0;
    const update = () => {
      el.style.setProperty("--px", pointer.current.x.toFixed(2));
      el.style.setProperty("--py", pointer.current.y.toFixed(2));
      raf = requestAnimationFrame(update);
    };
    raf = requestAnimationFrame(update);
    return () => cancelAnimationFrame(raf);
  }, [pointer]);
  return <div className="tr-fluid" ref={ref} aria-hidden="true"><i /><i /><i /></div>;
}

export default function Treasury() {
  const reduced = useReducedMotion();
  const weak = useWeakDevice();
  const [menuOpen, setMenuOpen] = useState(false);
  const [solid, setSolid] = useState(false);
  const [showSticky, setShowSticky] = useState(false);
  const pointer = useRef({ x: 0, y: 0 });
  const heroRef = useRef(null);
  const dashRef = useRef(null);
  const dashWrapRef = useRef(null);
  const chartRef = useRef(null);
  const tilt = usePointerTilt(heroRef, !reduced && !weak);

  // Motion tokens exposed as CSS variables for this page.
  const tokenStyle = useMemo(() => ({
    "--tr-tap": `${TR_MOTION.tap}ms`,
    "--tr-ui": `${TR_MOTION.ui}ms`,
    "--tr-reveal": `${TR_MOTION.reveal[0]}ms`,
    "--tr-chart": `${TR_MOTION.chart}ms`,
    "--tr-float": `${TR_MOTION.float}ms`,
    "--tr-ease": TR_MOTION.ease,
    "--tr-stagger": `${TR_MOTION.stagger}ms`,
  }), []);

  useEffect(() => {
    const onScroll = () => {
      setSolid(window.scrollY > 24);
      setShowSticky(window.scrollY > 420 && window.scrollY < (document.body.scrollHeight - window.innerHeight - 300));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the mobile menu on Escape.
  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (e) => { if (e.key === "Escape") setMenuOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  // Pointer + touch tilt for the hero 3D scene and fluid backdrop.
  useEffect(() => {
    const el = heroRef.current;
    if (!el) return undefined;
    const setFrom = (cx, cy) => {
      const r = el.getBoundingClientRect();
      pointer.current = {
        x: Math.max(-1, Math.min(1, ((cx - r.left) / r.width - 0.5) * 2)),
        y: Math.max(-1, Math.min(1, ((cy - r.top) / r.height - 0.5) * 2)),
      };
    };
    const onMove = (e) => setFrom(e.clientX, e.clientY);
    const onTouch = (e) => { const t = e.touches?.[0]; if (t) setFrom(t.clientX, t.clientY); };
    const onLeave = () => { pointer.current = { x: 0, y: 0 }; };
    el.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("touchmove", onTouch, { passive: true });
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("touchmove", onTouch);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  // Dashboard rotates from 12deg to flat with scroll (GSAP ScrollTrigger).
  useEffect(() => {
    if (reduced) return undefined;
    let ctx;
    let cancelled = false;
    (async () => {
      try {
        const gsapMod = await import("gsap");
        const stMod = await import("gsap/ScrollTrigger");
        if (cancelled) return;
        const gsap = gsapMod.default ?? gsapMod.gsap;
        const ScrollTrigger = stMod.ScrollTrigger ?? stMod.default;
        gsap.registerPlugin(ScrollTrigger);
        ctx = gsap.context(() => {
          if (!dashRef.current || !dashWrapRef.current) return;
          gsap.fromTo(dashRef.current, { "--tr-tilt": "12deg" }, {
            "--tr-tilt": "0deg", ease: "none",
            scrollTrigger: { trigger: dashWrapRef.current, start: "top 88%", end: "center 52%", scrub: 0.6 },
          });
        }, dashWrapRef);
      } catch { /* keep the still card if GSAP fails to load */ }
    })();
    return () => { cancelled = true; ctx?.revert?.(); };
  }, [reduced]);

  // Draw the chart when it enters the screen.
  useEffect(() => {
    const el = chartRef.current;
    if (!el) return undefined;
    if (typeof IntersectionObserver === "undefined") { el.classList.add("tr-chart-ready"); return undefined; }
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { el.classList.add("tr-chart-ready"); io.disconnect(); }
    }, { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const bookCall = useCallback(() => {
    document.getElementById("note")?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  }, [reduced]);

  const show3D = !reduced && !weak;

  return (
    <div className="tr" style={tokenStyle}>
      <Seo title="Baraka Treasury: company cash that earns while it waits" description="Baraka Treasury: a sample treasury service for company cash. Illustrative figures only. Capital at risk." path="/treasury" />

      {/* 1. Header */}
      <header className={`tr-header ${solid ? "is-solid" : ""}`}>
        <div className="tr-wrap tr-header-row">
          <a href="#top" className="tr-logo" aria-label="Baraka Treasury home">
            <span className="tr-logo-mark" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none"><path d="M5 19V5h7.5a4.5 4.5 0 0 1 0 9H8" stroke="#DCF445" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /><circle cx="16.5" cy="17.5" r="2" fill="#F5F7FD" /></svg>
            </span>
            <span className="tr-logo-text">Baraka <span>Treasury</span></span>
          </a>
          <nav className="tr-desktop-nav" aria-label="Page sections">
            {NAV.map(([href, label]) => <a key={href} href={href}>{label}</a>)}
          </nav>
          <div className="tr-header-cta">
            <RippleButton className="tr-btn tr-btn--primary tr-btn--sm" onClick={bookCall}>Book a call</RippleButton>
          </div>
          <button type="button" className="tr-menu-btn" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} aria-controls="tr-mobile-nav" onClick={() => setMenuOpen((v) => !v)}>
            <span className="tr-menu-icon" aria-hidden="true"><span /><span /><span /></span>
          </button>
        </div>
      </header>

      <nav id="tr-mobile-nav" className={`tr-mobile-nav ${menuOpen ? "is-open" : ""}`} aria-label="Mobile menu" aria-hidden={!menuOpen}>
        {NAV.map(([href, label]) => <a key={href} href={href} onClick={() => setMenuOpen(false)}>{label}</a>)}
        <RippleButton className="tr-btn tr-btn--primary" style={{ marginTop: 18 }} onClick={() => { setMenuOpen(false); bookCall(); }}>Book a call</RippleButton>
      </nav>

      <main id="top">
        {/* 2. Hero */}
        <section className="tr-hero" ref={heroRef} aria-labelledby="hero-title">
          <HeroFluid pointer={pointer} />
          <div className="tr-wrap tr-hero-grid">
            <Reveal>
              <span className="tr-eyebrow">Treasury for company cash</span>
              <h1 id="hero-title">
                <ScrambleText text="Cash that earns while it waits." />
              </h1>
              <p className="tr-lead">Baraka puts idle company balances to work in short-term instruments. You keep control of every sweep, and you can recall cash next day when you need it.</p>
              <div className="tr-hero-actions">
                <RippleButton className="tr-btn tr-btn--primary" onClick={bookCall}>Book a call</RippleButton>
                <a href="#pricing" className="tr-btn tr-btn--ghost">See pricing</a>
              </div>
              <div className="tr-hero-meta">
                <span className="tr-pill tr-pill--lime">Sample figures: illustrative only</span>
                <span className="tr-pill">Next-day recall</span>
                <span className="tr-pill">Two-key approvals</span>
              </div>
            </Reveal>
            <Reveal delay={140}>
              <div className="tr-hero-stage" style={{ transform: `perspective(900px) rotateX(${(-tilt.y * 3).toFixed(2)}deg) rotateY(${(tilt.x * 5).toFixed(2)}deg)` }}>
                {show3D ? (
                  <Suspense fallback={<div className="tr-hero-static"><div className="tr-coin-static" aria-hidden="true" /></div>}>
                    <TreasuryHeroScene wrapRef={heroRef} pointer={pointer} />
                  </Suspense>
                ) : (
                  <div className="tr-hero-static"><div className="tr-coin-static" role="img" aria-label="Illustration of a glass coin" /></div>
                )}
              </div>
            </Reveal>
          </div>
        </section>

        {/* 3. Dashboard */}
        <section id="dashboard" className="tr-section" aria-labelledby="dashboard-title">
          <div className="tr-wrap">
            <Reveal>
              <span className="tr-eyebrow">Live view</span>
              <h2 id="dashboard-title" className="tr-h2">Your balance, working in plain sight.</h2>
              <p className="tr-lead">One glass card shows the balance, the return and where the money sits. Sample figures below.</p>
            </Reveal>
            <div ref={dashWrapRef} className="tr-dash-perspective" style={{ marginTop: 28 }}>
              <DashboardCard dashRef={dashRef} chartRef={chartRef} show3D={show3D} />
            </div>
          </div>
        </section>

        {/* 4. Controls */}
        <ControlsSection />

        {/* 5. Instruments */}
        <InstrumentsSection />

        {/* 6. Getting started */}
        <section id="start" className="tr-section" aria-labelledby="start-title">
          <div className="tr-wrap">
            <Reveal>
              <span className="tr-eyebrow">Getting started</span>
              <h2 id="start-title" className="tr-h2">From first call to first transfer.</h2>
              <p className="tr-lead">Four short steps. We keep the paperwork clear and the path short.</p>
            </Reveal>
            <div className="tr-steps">
              {[
                ["Call", "We talk about your cash cycle, your needs and your controls."],
                ["Paperwork", "We share the mandate, the risk disclosure and the account details."],
                ["Bank connection", "We link your operating account. You keep signing rights."],
                ["First transfer", "You set the target balance. The first sweep runs and earns."],
              ].map(([title, text], i) => (
                <Reveal key={title} delay={i * 90} className="tr-card tr-step">
                  <span className="tr-step-num">{i + 1}</span>
                  <div><h3>{title}</h3><p>{text}</p></div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* 7. Use cases */}
        <section className="tr-section" aria-labelledby="usecases-title">
          <div className="tr-wrap">
            <Reveal>
              <span className="tr-eyebrow">Use cases</span>
              <h2 id="usecases-title" className="tr-h2">Built for uneven cash flow.</h2>
            </Reveal>
            <div className="tr-usecases">
              {[
                ["Funding round", "Put new capital to work in short maturities while you plan the spend.", [34, 58, 46, 72]],
                ["Seasonal revenue", "Let peak-season balance earn until the next buying cycle starts.", [58, 42, 66, 50]],
                ["Planned large payments", "Keep money ready for a known bill, but earning until the due date.", [30, 48, 62, 88]],
              ].map(([title, text, bars], i) => (
                <Reveal key={title} delay={i * 100} className="tr-card">
                  <div className="tr-iso" aria-hidden="true">{bars.map((h, j) => <span key={j} style={{ height: `${h}%` }} />)}</div>
                  <h3 style={{ fontSize: "1.05rem", color: "var(--tr-white)" }}>{title}</h3>
                  <p style={{ marginTop: 6, fontSize: ".9rem", color: "rgba(245,247,253,.7)" }}>{text}</p>
                </Reveal>
              ))}
            </div>
            <p className="tr-legal" style={{ marginTop: 14 }}>Charts are illustrative sample shapes, not forecasts.</p>
          </div>
        </section>

        {/* 8. Security */}
        <section id="security" className="tr-section" aria-labelledby="security-title">
          <div className="tr-wrap">
            <Reveal>
              <span className="tr-eyebrow">Security</span>
              <h2 id="security-title" className="tr-h2">Assets held in your company's name.</h2>
              <p className="tr-lead">Your cash and instruments sit in accounts in the client's name. Baraka does not take ownership of your assets.</p>
            </Reveal>
            <div className="tr-security-grid">
              <Reveal>
                <div className="tr-vault" aria-hidden="true">
                  <div className="tr-vault-ring">
                    <div className="tr-vault-core">
                      <svg viewBox="0 0 48 48" fill="none"><path d="M24 5l15 6v11c0 10-6.4 17.6-15 21-8.6-3.4-15-11-15-21V11l15-6z" fill="rgba(45,121,211,.35)" stroke="#DCF445" strokeWidth="2.4" /><path d="M16.5 24l5.2 5.2 9.8-11" stroke="#F5F7FD" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </div>
                  </div>
                </div>
              </Reveal>
              <Reveal delay={120}>
                <ul className="tr-security-list">
                  {[
                    "Accounts and instruments are held in the client's name.",
                    "Every sweep above your limit needs two approvals.",
                    "Next-day recall gives you back control of the cash.",
                    "We do not promise a return. Capital is at risk.",
                  ].map((t) => <li key={t}><ShieldCheck size={18} aria-hidden="true" />{t}</li>)}
                </ul>
              </Reveal>
            </div>
          </div>
        </section>

        {/* 9. Pricing */}
        <section id="pricing" className="tr-section" aria-labelledby="pricing-title">
          <div className="tr-wrap">
            <Reveal>
              <span className="tr-eyebrow">Pricing</span>
              <h2 id="pricing-title" className="tr-h2">One simple annual fee.</h2>
              <p className="tr-lead">A sample annual fee of 0.25% of the average invested balance. No fee on cash that sits idle.</p>
            </Reveal>
            <div className="tr-price-grid">
              <Reveal>
                <div className="tr-big-number" aria-label="0.25 percent annual fee">0.25<small>%</small></div>
                <p style={{ marginTop: 12, fontSize: ".85rem", color: "rgba(245,247,253,.65)" }}>Sample annual fee. Illustrative only.</p>
              </Reveal>
              <Reveal delay={120} className="tr-card tr-card--gloss">
                <h3 style={{ color: "var(--tr-white)", fontSize: "1rem" }}>Worked example</h3>
                <div className="tr-price-example">
                  <div className="tr-price-row"><span>Average invested balance</span><span><CountValue value={4000000} prefix="RWF " /></span></div>
                  <div className="tr-price-row"><span>Annual fee at 0.25%</span><span><CountValue value={10000} prefix="RWF " /></span></div>
                  <div className="tr-price-row"><span>Sample gross return at 6.0%</span><span><CountValue value={240000} prefix="RWF " /></span></div>
                  <div className="tr-price-row tr-price-row--total"><span>Balance before tax after one year</span><span><CountValue value={4230000} prefix="RWF " /></span></div>
                </div>
                <p className="tr-legal" style={{ marginTop: 12 }}>Sample numbers. Returns are not guaranteed. Fees and returns are illustrative and may differ.</p>
              </Reveal>
            </div>
          </div>
        </section>

        <MonthlyNoteSection />

        {/* 11. Footer */}
        <footer className="tr-footer">
          <div className="tr-wrap">
            <div className="tr-footer-grid">
              <div>
                <h3>Baraka Treasury</h3>
                <p style={{ fontSize: ".88rem", color: "rgba(245,247,253,.68)", maxWidth: "36ch" }}>A sample treasury service for company cash. Calm, precise and built on clear controls.</p>
                <span className="tr-badge"><Landmark size={14} aria-hidden="true" /> Licence details: not yet published</span>
              </div>
              <div>
                <h3>Explore</h3>
                <ul>{NAV.slice(0, 4).map(([href, label]) => <li key={href}><a href={href}>{label}</a></li>)}</ul>
              </div>
              <div>
                <h3>More</h3>
                <ul>{NAV.slice(4).map(([href, label]) => <li key={href}><a href={href}>{label}</a></li>)}</ul>
              </div>
              <div>
                <h3>Risk warning</h3>
                <p style={{ fontSize: ".84rem", color: "rgba(245,247,253,.68)" }}>Capital is at risk. Sample figures on this page are illustrative only and are not a promise of return. Baraka is not a bank.</p>
              </div>
            </div>
            <div className="tr-wordmark" aria-hidden="true">Baraka</div>
            <p className="tr-legal">© {new Date().getFullYear()} Baraka Treasury. This is a concept page with sample data. All balances, returns and fees shown are illustrative. Nothing here is financial advice.</p>
            <RippleButton className="tr-btn tr-btn--ghost tr-btn--sm tr-top-btn" onClick={() => window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" })}>
              <ArrowUp size={16} aria-hidden="true" /> Back to top
            </RippleButton>
          </div>
        </footer>
      </main>

      {/* Sticky book bar */}
      <div className={`tr-sticky-book ${showSticky ? "is-show" : ""}`} role="region" aria-label="Book a call bar">
        <p><strong>0.25%</strong> sample annual fee · Sample figures</p>
        <RippleButton className="tr-btn tr-btn--primary tr-btn--sm" onClick={bookCall}>Book a call</RippleButton>
      </div>
    </div>
  );
}

function DashboardCard({ dashRef, chartRef, show3D }) {
  const [tab, setTab] = useState("3M");
  const [loading, setLoading] = useState(true);
  const data = CHART[tab];
  useEffect(() => {
    const t = window.setTimeout(() => setLoading(false), 500);
    return () => window.clearTimeout(t);
  }, []);
  const [ref, inView] = useInViewOnce({ threshold: 0.35 });
  const values = data.points;
  const max = Math.max(...values);
  const path = values.map((v, i) => {
    const x = (i / (values.length - 1)) * 600 + 10;
    const y = 178 - (v / max) * 150;
    return `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join(" ");
  const area = `${path} L610 190 L10 190 Z`;
  const tabIndex = ["3M", "YTD", "1Y"].indexOf(tab);

  return (
    <div ref={dashRef} className="tr-dash">
      <div ref={ref} className={`tr-card tr-card--gloss tr-dash-inner ${inView ? "tr-chart-ready" : ""}`}>
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <span className="tr-pill">Operating treasury · Sample</span>
            <span className="tr-pill tr-pill--lime"><TrendingUp size={13} aria-hidden="true" /> +{data.growth}% sample return</span>
          </div>
          <p style={{ marginTop: 18, fontSize: ".8rem", color: "rgba(245,247,253,.62)", textTransform: "uppercase", letterSpacing: ".06em", fontWeight: 600 }}>Invested balance</p>
          {loading ? (
            <div className="tr-skeleton" style={{ height: 46, width: "70%", marginTop: 8 }} aria-label="Loading balance" />
          ) : (
            <p className="tr-balance" aria-live="polite"><CountValue value={data.value} prefix="RWF " /></p>
          )}
          <div className="tr-tabs" role="tablist" aria-label="Balance period">
            <span className="tr-tab-indicator" style={{ transform: `translateX(${tabIndex * 100}%)` }} aria-hidden="true" />
            {["3M", "YTD", "1Y"].map((t) => (
              <button key={t} type="button" role="tab" id={`tab-${t}`} aria-selected={tab === t} aria-controls="balance-chart" onClick={() => setTab(t)}>{t}</button>
            ))}
          </div>
          <svg id="balance-chart" ref={chartRef} role="tabpanel" aria-labelledby={`tab-${tab}`} className="tr-chart" viewBox="0 0 620 195" fill="none">
            <defs>
              <linearGradient id="tr-area-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2D79D3" stopOpacity=".55" /><stop offset="100%" stopColor="#2D79D3" stopOpacity="0" /></linearGradient>
            </defs>
            <g className="tr-chart-bars" opacity=".35">
              {values.map((v, i) => <rect key={i} x={i * 52 + 18} y={186 - (v / max) * 40} width="10" height={(v / max) * 40} rx="3" fill="#2D79D3" />)}
            </g>
            <path className="tr-chart-area" d={area} fill="url(#tr-area-fill)" />
            <path className="tr-chart-line" d={path} stroke="#DCF445" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="610" cy={178 - (values[values.length - 1] / max) * 150} r="5" fill="#DCF445" />
          </svg>
          <p style={{ marginTop: 6, fontSize: ".78rem", color: "rgba(245,247,253,.58)" }}>Sample chart. Figures are illustrative only.</p>
        </div>
        <div>
          <p className="tr-control-label">Allocation</p>
          <div className="tr-alloc">
            <div className="tr-alloc-bar" aria-label="Allocation: 55% government bills, 35% money market funds, 10% overnight">
              <span style={{ width: "55%", background: "#DCF445" }} />
              <span style={{ width: "35%", background: "#2D79D3" }} />
              <span style={{ width: "10%", background: "#F5F7FD", opacity: 0.7 }} />
            </div>
            <div className="tr-alloc-legend">
              <span><i style={{ background: "#DCF445" }} />55% government bills</span>
              <span><i style={{ background: "#2D79D3" }} />35% money market funds</span>
              <span><i style={{ background: "rgba(245,247,253,.7)" }} />10% overnight</span>
            </div>
          </div>
          <hr className="tr-dots" />
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <div>
              <p className="tr-control-label">Sample return · {tab}</p>
              <p className="tr-control-value">{data.delta}</p>
            </div>
            <div>
              <p className="tr-control-label">Recall</p>
              <p className="tr-control-value">Next day</p>
            </div>
          </div>
          <p className="tr-legal" style={{ marginTop: 12 }}>Balances, returns and allocation are sample data for this concept page.</p>
        </div>
      </div>
    </div>
  );
}

function ControlsSection() {
  const items = [
    { label: "Minimum balance", value: <CountValue value={500000} prefix="RWF " />, hint: "Kept in the operating account", view: <div className="tr-bars3d" aria-hidden="true"><span /><span /><span /><span /></div> },
    { label: "Daily sweeps", value: "Every evening", hint: "Cash above the target moves to treasury", view: <div className="tr-cal" aria-hidden="true"><span>17</span><span>18</span><span>19</span><span>20</span><span>21</span></div> },
    { label: "Average days to cash", value: "1 day", hint: "Recall next day", view: <div className="tr-bars3d" aria-hidden="true"><span /><span /><span /><span /></div> },
    { label: "Two approval keys", value: "Two of two", hint: "Keys join to approve each sweep", view: <div className="tr-keys" aria-hidden="true"><span className="tr-key tr-key--left" /><span className="tr-key tr-key--right" /></div> },
  ];
  return (
    <section id="controls" className="tr-section" aria-labelledby="controls-title">
      <div className="tr-wrap">
        <Reveal>
          <span className="tr-eyebrow">Controls</span>
          <h2 id="controls-title" className="tr-h2">You set the rules. The cash follows them.</h2>
          <p className="tr-lead">Sample settings in the cards below show how the sweeps and approvals work.</p>
        </Reveal>
        <Stagger className="tr-controls-grid">
          {items.map((it) => (
            <div key={it.label} className="tr-card">
              <p className="tr-control-label">{it.label}</p>
              <p className="tr-control-value">{it.value}</p>
              <p style={{ fontSize: ".78rem", color: "rgba(245,247,253,.6)", marginTop: 4 }}>{it.hint}</p>
              {it.view}
            </div>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

function InstrumentsSection() {
  const items = [
    { name: "Government bills", share: "55%", rating: "Sample: AA", term: "91 days", speed: "Next day recall", dots: 0 },
    { name: "Money market funds", share: "35%", rating: "Sample: A", term: "Open-ended", speed: "1–2 day recall", dots: 1 },
    { name: "Overnight deposits", share: "10%", rating: "Sample: AA", term: "1 day", speed: "Same day", dots: 2 },
  ];
  const trackRef = useRef(null);
  const slideRefs = useRef([]);
  const [active, setActive] = useState(0);
  const scrollTo = useCallback((i) => {
    const idx = Math.max(0, Math.min(items.length - 1, i));
    setActive(idx);
    const el = slideRefs.current[idx];
    if (el) el.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  }, [items.length]);
  const onKey = (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); scrollTo(active + 1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); scrollTo(active - 1); }
  };
  return (
    <section id="instruments" className="tr-section" aria-labelledby="instruments-title">
      <div className="tr-wrap">
        <Reveal>
          <span className="tr-eyebrow">Instruments</span>
          <h2 id="instruments-title" className="tr-h2">Three short-term instruments.</h2>
          <p className="tr-lead">Swipe, use the arrow keys or the buttons. Ratings shown are sample labels.</p>
        </Reveal>
        <div className="tr-carousel-wrap">
          <ul ref={trackRef} className="tr-carousel" role="region" aria-label="Instruments carousel" tabIndex={0} onKeyDown={onKey}>
            {items.map((it, i) => (
              <li key={it.name} className="tr-slide" ref={(el) => { slideRefs.current[i] = el; }}>
                <article className="tr-card" aria-current={active === i ? "true" : undefined}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                    <h3 style={{ color: "var(--tr-white)", fontSize: "1.05rem" }}>{it.name}</h3>
                    <span className="tr-pill tr-pill--lime">{it.share}</span>
                  </div>
                  <div className="tr-dotmatrix" aria-hidden="true" style={{ backgroundPosition: `${it.dots * 18}px ${it.dots * 8}px` }} />
                  <div className="tr-spec">
                    <dl style={{ margin: 0 }}><dt>Rating</dt><dd>{it.rating}</dd></dl>
                    <dl style={{ margin: 0 }}><dt>Term</dt><dd>{it.term}</dd></dl>
                    <dl style={{ margin: 0 }}><dt>Return speed</dt><dd>{it.speed}</dd></dl>
                    <dl style={{ margin: 0 }}><dt>Share</dt><dd>{it.share}</dd></dl>
                  </div>
                </article>
              </li>
            ))}
          </ul>
          <div className="tr-carousel-nav">
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" className="tr-arrow" aria-label="Previous instrument" onClick={() => scrollTo(active - 1)}><ArrowLeft size={20} aria-hidden="true" /></button>
              <button type="button" className="tr-arrow" aria-label="Next instrument" onClick={() => scrollTo(active + 1)}><ArrowRight size={20} aria-hidden="true" /></button>
            </div>
            <p style={{ fontSize: ".78rem", color: "rgba(245,247,253,.6)" }}>{active + 1} / {items.length} · Sample instruments</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function MonthlyNoteSection() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [status, setStatus] = useState("idle"); // idle | sending | sent | error
  const [subscribed, setSubscribed] = useState(false);
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  const submit = async (e) => {
    e.preventDefault();
    if (!valid) { setError("Enter a valid email address, such as name@company.com"); setStatus("idle"); return; }
    setError("");
    setStatus("sending");
    try {
      // Demo endpoint: no real subscription service is connected on this concept page.
      await new Promise((resolve) => setTimeout(resolve, 700));
      setStatus("sent");
      setSubscribed(true);
    } catch {
      setStatus("error");
    }
  };

  return (
    <section id="note" className="tr-section" aria-labelledby="note-title">
      <div className="tr-wrap">
        <Reveal className="tr-card tr-card--gloss">
          <span className="tr-eyebrow">Monthly note</span>
          <h2 id="note-title" className="tr-h2">One short note each month.</h2>
          <p className="tr-lead">Sample rates, market notes and product changes. No spam. The envelope opens after you confirm.</p>
          <div className="tr-note-box">
            <form onSubmit={submit} noValidate>
              <div className="tr-field">
                <label htmlFor="tr-email">Work email</label>
                <div className="tr-input-row">
                  <input id="tr-email" type="email" inputMode="email" autoComplete="email" className="tr-input" placeholder="name@company.com" value={email}
                    onChange={(e) => { setEmail(e.target.value); if (error) setError(""); if (status === "error") setStatus("idle"); }}
                    aria-invalid={error ? "true" : "false"} aria-describedby={error ? "tr-email-error" : undefined} required />
                  <RippleButton type="submit" className="tr-btn tr-btn--primary" disabled={status === "sending"}>
                    {status === "sending" ? "Sending..." : status === "sent" ? "Sent" : "Subscribe"}
                  </RippleButton>
                </div>
                {valid && !error && <span className="tr-tick" role="status"><Check size={15} aria-hidden="true" /> Email looks good</span>}
                {error && <span id="tr-email-error" className="tr-error" role="alert"><Mail size={15} aria-hidden="true" /> {error}</span>}
                {status === "sent" && <span className="tr-tick" role="status"><Check size={15} aria-hidden="true" /> Confirmed. The envelope is open.</span>}
                {status === "error" && <span className="tr-error" role="alert">We could not confirm your email. Your address is kept. Try again.</span>}
              </div>
              <p className="tr-legal" style={{ marginTop: 10 }}>Concept page: the form does not send data to a server.</p>
            </form>
            <div className={`tr-envelope ${subscribed ? "is-open" : ""}`} aria-hidden={!subscribed}>
              <div className="tr-envelope-body">
                <span className="tr-envelope-flap" />
                <div className="tr-envelope-letter">
                  <Sparkles size={14} style={{ display: "inline", marginRight: 6, verticalAlign: "-2px" }} aria-hidden="true" />
                  Your first monthly note will arrive here.
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
