import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { DEMOS } from "../pages/Demo.jsx";
import { TYPE_LABEL } from "../content/products.js";

const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// Plays every demo in DEMOS back to back. Adding a slug to DEMOS (plus its video) adds it here.
export default function OurWorkShowcase({ products = [] }) {
  const slugs = Object.keys(DEMOS);
  const n = slugs.length;
  const root = useRef(null);
  const videos = useRef([]);
  const [active, setActive] = useState(0);
  const [prev, setPrev] = useState(null); // outgoing slide, kept mounted for the crossfade
  const [near, setNear] = useState(false); // close to the viewport: start loading
  const [inView, setInView] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [tabVisible, setTabVisible] = useState(true);
  const [paused, setPaused] = useState(reducedMotion);
  const [blocked, setBlocked] = useState(false); // autoplay refused by the browser
  const [failed, setFailed] = useState({});
  const [progress, setProgress] = useState(0);
  const touchX = useRef(null);

  useEffect(() => {
    const el = root.current;
    if (!el || !("IntersectionObserver" in window)) { setNear(true); setInView(true); setRevealed(true); return; }
    const pre = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "300px 0px" });
    const vis = new IntersectionObserver(([e]) => {
      setInView(e.isIntersecting);
      if (e.isIntersecting) setRevealed(true);
    }, { threshold: 0.35 });
    pre.observe(el); vis.observe(el);
    const onVis = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => { pre.disconnect(); vis.disconnect(); document.removeEventListener("visibilitychange", onVis); };
  }, []);

  // New slide always starts from the beginning.
  useEffect(() => {
    const v = videos.current[active];
    if (v) v.currentTime = 0;
    setProgress(0);
  }, [active]);

  const canPlay = near && inView && tabVisible && !paused && !blocked;
  useEffect(() => {
    videos.current.forEach((v, i) => { if (v && (i !== active || !canPlay)) v.pause(); });
    const v = videos.current[active];
    if (!v || !canPlay) return;
    v.play().catch((err) => { if (err?.name === "NotAllowedError") setBlocked(true); });
  }, [active, canPlay, near]);

  const go = (i) => {
    const next = (i + n) % n;
    if (next === active) return;
    setPrev(active);
    setActive(next);
  };

  const playNow = () => {
    setBlocked(false);
    setPaused(false);
    videos.current[active]?.play().catch(() => setBlocked(true)); // inside the click gesture
  };

  if (!n) return null;

  const slug = slugs[active];
  const product = products.find((p) => p.id === slug);
  const title = product?.title || DEMOS[slug].split(" — ")[0];
  const next = (active + 1) % n;

  return (
    <section
      ref={root}
      className={`section our-work${revealed ? " is-revealed" : ""}`}
      id="our-work"
      aria-roledescription="carousel"
      aria-labelledby="our-work-title"
    >
      <div className="container">
        <span className="eyebrow">What we do</span>
        <h2 className="section-title" id="our-work-title">Our Work</h2>
        <p className="lead">Explore how we bring strategy, technology and creativity together.</p>

        <div className="ow-showcase">
          <div
            className="ow-stage"
            onTouchStart={(e) => { touchX.current = e.touches[0].clientX; }}
            onTouchEnd={(e) => {
              if (touchX.current == null) return;
              const dx = e.changedTouches[0].clientX - touchX.current;
              touchX.current = null;
              if (Math.abs(dx) > 50) go(active + (dx < 0 ? 1 : -1));
            }}
          >
            {slugs.map((s, i) => {
              const mounted = near && (i === active || i === next || i === prev);
              return (
                <video
                  key={s}
                  ref={(el) => { videos.current[i] = el; }}
                  className={`ow-video${i === active ? " is-active" : ""}`}
                  src={mounted ? `/videos/${s}-demo.mp4` : undefined}
                  muted
                  playsInline
                  preload={mounted ? (i === active ? "auto" : "metadata") : "none"}
                  aria-hidden={i !== active}
                  tabIndex={-1}
                  onTransitionEnd={() => i === prev && setPrev(null)}
                  onTimeUpdate={(e) => i === active && e.target.duration && setProgress(e.target.currentTime / e.target.duration)}
                  onEnded={(e) => { if (i === active) n === 1 ? e.target.play().catch(() => {}) : go(active + 1); }}
                  onError={() => setFailed((f) => ({ ...f, [s]: true }))}
                />
              );
            })}

            {failed[slug] && <p className="ow-overlay ow-msg" role="alert">This demo could not be loaded.</p>}
            {!failed[slug] && (blocked || paused) && (
              <button className="ow-overlay ow-bigplay" onClick={playNow}>
                <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg>
                <span className="sr-only">Play showcase</span>
              </button>
            )}
            <span className="ow-badge">Service demonstration</span>
            <button
              className="ow-toggle"
              onClick={() => (paused || blocked ? playNow() : setPaused(true))}
              aria-label={paused || blocked ? "Play showcase" : "Pause showcase"}
            >
              {paused || blocked
                ? <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg>
                : <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor" /></svg>}
            </button>
          </div>

          <div className="ow-info">
            <div className="ow-text" key={slug} aria-live={paused || blocked ? "polite" : "off"}>
              <span className="ow-count">{String(active + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}</span>
              <h3>{title}</h3>
              {product?.blurb && <p>{product.blurb}</p>}
            </div>
            <p className="ow-note">Illustrative demonstration of the service, not a client case study.</p>
            <div className="ow-controls">
              <button className="ow-nav" onClick={() => go(active - 1)} aria-label="Previous work">
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
              <div className="ow-dots">
                {slugs.map((s, i) => (
                  <button
                    key={s}
                    className={`ow-dot${i === active ? " is-active" : ""}`}
                    onClick={() => go(i)}
                    aria-label={`Show demo ${i + 1} of ${n}`}
                    aria-current={i === active ? "true" : undefined}
                  >
                    <span style={{ transform: `scaleX(${i === active ? progress : 0})` }} />
                  </button>
                ))}
              </div>
              <button className="ow-nav" onClick={() => go(active + 1)} aria-label="Next work">
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
            </div>
            <Link className="btn btn-accent ow-cta" to={`/product/${slug}`}>
              View {TYPE_LABEL[product?.type] || "Service"}<span className="sr-only">: {title}</span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
