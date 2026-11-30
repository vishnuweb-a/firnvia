import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext.jsx";
import { TYPE_LABEL, inr } from "../content/products.js";
import { DEMOS } from "../pages/Demo.jsx";

// One card for every listing (home sections and /shop). Detail lives on /product/:id.
export default function ProductCard({ product, onAdded }) {
  const { add } = useCart();
  const to = `/product/${product.id}`;
  return (
    <article className="card product">
      <span className="cat">{TYPE_LABEL[product.type]}</span>
      <h3><Link to={to}>{product.title}</Link></h3>
      <p>{product.blurb}</p>
      <div className="price">{inr(product.price)}</div>
      <div className="card-actions">
        <button className="btn btn-accent" onClick={() => { add(product); onAdded?.(); }}>
          Add to cart<span className="sr-only">: {product.title}</span>
        </button>
        <Link to={to} className="btn btn-ghost">
          Details<span className="sr-only">: {product.title}</span>
        </Link>
      </div>
      {DEMOS[product.id] && (
        <a className="demo-link" href={`/demo/${product.id}`} target="_blank" rel="noopener noreferrer">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <path d="M10 8.5v7l5.5-3.5z" fill="currentColor" />
          </svg>
          Watch demo<span className="sr-only"> (opens in a new tab)</span>
          <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
            <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </a>
      )}
    </article>
  );
}
