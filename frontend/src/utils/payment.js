// Provider checkout handling. The backend owns every payment parameter —
// amounts, transaction ids, checksums and hashes. Nothing here recomputes,
// reorders or edits a value it was given; the helpers only move the signed
// payload into the browser navigation the provider expects.

export const PAYMENT_PROVIDERS = [
  { id: "airpay", name: "AirPay", blurb: "Secure hosted checkout" },
  { id: "airpay_2", name: "AirPay 2", blurb: "Secure hosted checkout" },
  { id: "sabpaisa", name: "SabPaisa", blurb: "UPI, cards and net banking" },
  // Hidden from checkout for now; uncomment to offer PayU again.
  // { id: "payu", name: "PayU", blurb: "UPI, cards and net banking" },
];

// Offered only when the backend reports it available (flag + config).
export const HDFC_UPI_PROVIDER = { id: "hdfc", name: "UPI — HDFC", blurb: "Pay with any UPI app" };

// Offered only when the backend reports it available (ISGPAY_ENABLED + config).
export const ISGPAY_PROVIDER = { id: "isgpay", name: "ISGPay (UAT)", blurb: "UPI via ISGPay hosted page" };
export const isgpayProvider = (env) => (env === "production" ? { ...ISGPAY_PROVIDER, name: "ISGPay" } : ISGPAY_PROVIDER);

/** Providers to show at checkout. */
// ISGPay is hidden from checkout for now; restore the commented lines to offer it again.
export const checkoutProviders = ({ hdfcEnabled = false /* , isgpayEnabled = false, isgpayEnv */ } = {}) => {
  if (!hdfcEnabled) return PAYMENT_PROVIDERS;
  return [...PAYMENT_PROVIDERS, HDFC_UPI_PROVIDER];
  // if (!hdfcEnabled && !isgpayEnabled) return PAYMENT_PROVIDERS;
  // return [...PAYMENT_PROVIDERS, ...(hdfcEnabled ? [HDFC_UPI_PROVIDER] : []), ...(isgpayEnabled ? [isgpayProvider(isgpayEnv)] : [])];
};

export const DEFAULT_PAYMENT_PROVIDER = "airpay";

const ALL_PROVIDERS = [...PAYMENT_PROVIDERS, HDFC_UPI_PROVIDER, ISGPAY_PROVIDER];

export const isValidProvider = (id) =>
  ALL_PROVIDERS.some((p) => p.id === id);

export const providerName = (id, isgpayEnv) =>
  (id === "isgpay" ? isgpayProvider(isgpayEnv) : ALL_PROVIDERS.find((p) => p.id === id))?.name || "";

/**
 * Build a hidden form from a signed gateway payload and submit it.
 *
 * Field values are written to the inputs exactly as received: a hosted
 * checkout rejects the request if any hashed field differs by a character.
 * Nothing is logged — the payload carries hashes, txn ids and buyer contact.
 */
export function submitHostedPaymentForm({ action, method, fields, target }) {
  if (!action || typeof action !== "string")
    throw new Error("Missing checkout action");
  if (!fields || typeof fields !== "object")
    throw new Error("Missing checkout fields");

  const form = document.createElement("form");
  form.method = (method || "POST").toUpperCase() === "GET" ? "GET" : "POST";
  form.action = action;
  // Only when the backend asks (ISGPay, as its kit's form); other gateways are unchanged.
  if (target === "_top") form.target = "_top";
  form.style.display = "none";

  for (const [name, value] of Object.entries(fields)) {
    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    // Preserved verbatim. null/undefined would stringify to "null"/"undefined".
    input.value = value == null ? "" : String(value);
    form.appendChild(input);
  }

  document.body.appendChild(form);
  form.submit();

  // The submit navigates away, so this normally never runs. It only matters
  // when navigation is blocked, where a stray form must not linger.
  const cleanup = setTimeout(() => form.remove(), 8000);
  cleanup?.unref?.(); // no-op in a browser; keeps a test runner from waiting

  return form;
}

/**
 * Route a provider initiate response to the right browser flow.
 * `type` is the only provider-specific thing the caller needs to know about.
 */
export function handleCheckoutResult(result, deps = {}) {
  const navigate = deps.navigate || ((url) => window.location.assign(url));
  const submitForm = deps.submitForm || submitHostedPaymentForm;

  if (!result || typeof result !== "object")
    throw new Error("Unsupported payment flow");

  if (result.type === "redirect") {
    if (!result.checkoutUrl || typeof result.checkoutUrl !== "string")
      throw new Error("Unsupported payment flow");
    // Used exactly as issued: the gateway signs the query it built.
    navigate(result.checkoutUrl);
    return "redirect";
  }

  if (result.type === "form") {
    submitForm({
      action: result.action,
      method: result.method,
      fields: result.fields,
      ...(result.target ? { target: result.target } : {}),
    });
    return "form";
  }

  throw new Error("Unsupported payment flow");
}

/** Statuses the backend can report. Only "paid" is a success. */
export const isPaid = (status) => status === "paid";
export const isFailed = (status) => status === "failed";
export const isSettled = (status) => isPaid(status) || isFailed(status);
