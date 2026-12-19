export async function request(
  path,
  { token, method, body, signal, download } = {},
) {
  const form = body instanceof FormData;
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
  if (!response.ok || !json?.success || download)
    throw Error(
      json?.message || "Cannot reach CaseGPT. Please try again later.",
    );
  return json.data;
}
