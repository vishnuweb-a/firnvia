import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import PageLayout from "../components/PageLayout.jsx";
import NotFound from "./NotFound.jsx";

// Product slug -> demo page title. Video lives at /videos/<slug>-demo.mp4.
export const DEMOS = {
  "digital-security-ebook": "Digital Security & Anti-Fraud Ebook — Product Demo",
  "technical-website-audit": "Technical Website Audit — Product Demo",
};

export default function Demo() {
  const { slug } = useParams();
  const video = useRef(null);
  const [failed, setFailed] = useState(false);
  const src = `/videos/${slug}-demo.mp4`;

  // Try autoplay with sound; browsers that block it leave the video paused with controls.
  useEffect(() => {
    video.current?.play().catch(() => {});
  }, [slug]);

  if (!DEMOS[slug]) return <NotFound />;

  return (
    <PageLayout title={DEMOS[slug]}>
      {failed ? (
        <p className="notice err" role="alert">The demo video could not be loaded. Please try again later.</p>
      ) : (
        <video
          ref={video}
          className="demo-video"
          src={src}
          controls
          playsInline
          preload="metadata"
          onError={() => setFailed(true)}
        >
          Your browser cannot play this video. <a href={src}>Download the demo</a>.
        </video>
      )}
      <p className="demo-back"><Link className="btn btn-ghost" to="/shop">← Back to store</Link></p>
    </PageLayout>
  );
}
