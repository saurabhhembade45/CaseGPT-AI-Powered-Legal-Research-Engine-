export async function request(
  path,
  { token, method, body, signal, download, page, limit = 20 } = {},
) {
  const form = body instanceof FormData;
  if (page) path += "?" + new URLSearchParams({ page, limit });
  const response = await fetch("/api/" + path, {
    method: method ?? (body ? "POST" : "GET"),
    signal,
    headers: {
      ...(body && !form && { "Content-Type": "application/json" }),
      ...(token && { Authorization: "Bearer " + token }),
    },
    body: form ? body : JSON.stringify(body),
  });
  if (
    download &&
    response.ok &&
    response.headers.get("Content-Type")?.startsWith("application/pdf")
  ) {
    const url = URL.createObjectURL(await response.blob());
    const link = document.createElement("a");
    link.href = url;
    link.download = download;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    return;
  }
  const json = await response.json().catch(() => null);
  if (
    response.status === 429 &&
    json?.usage &&
    json.usage.consumed >= json.usage.limit
  ) {
    const { resetAt, timeZone, label } = json.usage;
    const reset = new Date(resetAt).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
      timeZone,
    });
    throw Error(
      label +
        " limit reached. Your daily allowance resets on " +
        reset +
        " IST.",
    );
  }
  if (!response.ok || !json?.success || download) {
    const error = new Error(
      json?.message || "Cannot reach CaseGPT. Please try again later.",
    );
    error.status = response.status;
    throw error;
  }
  if (page) {
    if (
      !Array.isArray(json.data) ||
      json.pagination?.page !== page ||
      json.pagination.limit !== limit
    )
      throw Error("Unable to load this page. Please try again.");
    return { data: json.data, pagination: json.pagination };
  }
  return json.data;
}
