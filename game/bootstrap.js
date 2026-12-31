// Eidemor update bootstrap.
// The version.json file is the single source of truth for release versions.
const VERSION_URL = new URL("../version.json", import.meta.url);

async function readPublishedVersion() {
  const url = new URL(VERSION_URL);
  url.searchParams.set("_", String(Date.now()));
  const response = await fetch(url, {
    cache: "no-store",
    headers: { "Cache-Control": "no-cache" },
  });
  if (!response.ok) throw new Error(`Version check failed: HTTP ${response.status}`);
  const data = await response.json();
  if (!data || typeof data.version !== "string" || !data.version.trim()) {
    throw new Error("version.json does not contain a valid version");
  }
  return data.version.trim();
}

function loadStyles(version) {
  const stylesheet = document.querySelector("[data-app-styles]");
  if (!stylesheet) return;
  const url = new URL("./game/quest.css", document.baseURI);
  if (version && version !== "offline") url.searchParams.set("v", version);
  stylesheet.href = url.href;
}

function showUpdateNotice(onReload) {
  if (document.getElementById("eidemor-update-notice")) return;
  const notice = document.createElement("div");
  notice.id = "eidemor-update-notice";
  notice.setAttribute("role", "status");
  notice.innerHTML = '<span>Доступно обновление игры.</span><button type="button">Обновить</button>';
  Object.assign(notice.style, {
    position: "fixed",
    zIndex: "99999",
    top: "max(10px, env(safe-area-inset-top))",
    left: "50%",
    transform: "translateX(-50%)",
    display: "flex",
    alignItems: "center",
    gap: "12px",
    padding: "10px 14px",
    maxWidth: "calc(100vw - 24px)",
    border: "1px solid rgba(212,162,83,.65)",
    borderRadius: "12px",
    background: "#171b27",
    color: "#efe8da",
    boxShadow: "0 8px 28px rgba(0,0,0,.4)",
    font: "14px/1.35 system-ui, sans-serif",
  });
  const button = notice.querySelector("button");
  Object.assign(button.style, {
    border: "0",
    borderRadius: "8px",
    padding: "8px 12px",
    background: "#d4a253",
    color: "#171108",
    font: "600 14px system-ui, sans-serif",
  });
  button.addEventListener("click", onReload);
  document.body.appendChild(notice);
}

function reloadToLatest() {
  const url = new URL(window.location.href);
  url.searchParams.set("updated", String(Date.now()));
  window.location.replace(url.href);
}

let currentVersion = "offline";

async function checkForUpdate() {
  try {
    const publishedVersion = await readPublishedVersion();
    if (currentVersion === "offline") {
      currentVersion = publishedVersion;
      document.documentElement.dataset.appVersion = currentVersion;
      return;
    }
    if (publishedVersion === currentVersion) return;

    // Never interrupt an active scene: offer a reload so the player can finish
    // the current moment first. At the title screen, reload automatically.
    if (document.body.dataset.state === "title") {
      reloadToLatest();
    } else {
      showUpdateNotice(reloadToLatest);
    }
  } catch (error) {
    // Offline play must continue even when the version endpoint is unreachable.
    console.warn("[Eidemor] Update check unavailable; continuing with cached files.", error);
  }
}

try {
  currentVersion = await readPublishedVersion();
} catch (error) {
  console.warn("[Eidemor] Could not read version.json; starting in offline mode.", error);
}

document.documentElement.dataset.appVersion = currentVersion;
loadStyles(currentVersion);
await import(currentVersion === "offline" ? "./app.js" : `./app.js?v=${encodeURIComponent(currentVersion)}`);

window.setInterval(checkForUpdate, 60_000);
window.addEventListener("focus", checkForUpdate);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") checkForUpdate();
});
