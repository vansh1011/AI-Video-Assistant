let savedKey = "";

function adminKey(value) {
  try {
    if (value !== undefined) localStorage.setItem("adminKey", value);
    savedKey = localStorage.getItem("adminKey") || "";
  } catch {
    savedKey = value ?? savedKey;
  }
  return savedKey;
}

async function request(path, options = {}, mayAsk = true) {
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", "x-admin-key": encodeURIComponent(adminKey()) },
  }).catch(() => {
    throw new Error("Cannot reach the server. Check that it is running.");
  });
  if (response.status === 401 && mayAsk) {
    const entered = window.prompt("Enter the owner key");
    if (entered) {
      adminKey(entered.trim());
      return request(path, options, false);
    }
  }
  const isJson = response.headers.get("content-type")?.includes("application/json");
  const body = isJson ? await response.json() : null;
  if (!response.ok) throw new Error(body?.error || "Cannot reach the server. Check that it is running.");
  return body;
}

export const api = {
  list: () => request("/videos"),
  add: (url) => request("/videos", { method: "POST", body: JSON.stringify({ url }) }),
  get: (id) => request(`/videos/${id}`),
  retry: (id) => request(`/videos/${id}/retry`, { method: "POST" }),
  ask: (id, question) => request(`/videos/${id}/messages`, { method: "POST", body: JSON.stringify({ question }) }),
  remove: (id) => request(`/videos/${id}`, { method: "DELETE" }),
};
