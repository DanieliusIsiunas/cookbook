export function read(key: string) {
  try {
    return localStorage.getItem("chef:" + key) || "";
  } catch {
    return "";
  }
}
export function save(key: string, value: string) {
  try {
    localStorage.setItem("chef:" + key, value);
  } catch {
    /* Private browsing may disable storage. */
  }
}
