// Starter files saved in browser localStorage
const defaultFiles = {
  "index.html": `<!DOCTYPE html>
<html>
<head>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <h1>Hello from WebCodespace!</h1>
  <p>Edit this code and watch it update live.</p>
  <script src="script.js"></script>
</body>
</html>`,
  "style.css": `body {
  font-family: system-ui, sans-serif;
  background: #121212;
  color: #f5f5f5;
  padding: 2rem;
}`,
  "script.js": `console.log("WebCodespace is running!");`
};

let files = JSON.parse(localStorage.getItem("webcodespace_files")) || { ...defaultFiles };
let activeFile = Object.keys(files)[0] || "index.html";
let editor = null;
let lastHeartbeatTime = 0;

// Hackatime settings stored locally in browser
let hackatimeConfig = JSON.parse(localStorage.getItem("webcodespace_hackatime")) || {
  apiUrl: "https://hackclub.com",
  apiKey: "",
  project: "web-codespace"
};

function getLanguage(filename) {
  const ext = filename.split(".").pop().toLowerCase();
  const map = {
    html: "html",
    css: "css",
    js: "javascript",
    ts: "typescript",
    json: "json",
    py: "python",
    md: "markdown"
  };
  return map[ext] || "plaintext";
}

function saveFiles() {
  localStorage.setItem("webcodespace_files", JSON.stringify(files));
}

// Render Sidebar & Tabs
function renderUI() {
  const fileList = document.getElementById("file-list");
  const tabBar = document.getElementById("tab-bar");
  fileList.innerHTML = "";
  tabBar.innerHTML = "";

  Object.keys(files).forEach((filename) => {
    // Sidebar item
    const li = document.createElement("li");
    li.className = `file-item ${filename === activeFile ? "active" : ""}`;
    li.innerHTML = `<span>${filename}</span><span class="delete-file" title="Delete">✕</span>`;
    li.onclick = (e) => {
      if (e.target.classList.contains("delete-file")) {
        deleteFile(filename);
      } else {
        switchFile(filename);
      }
    };
    fileList.appendChild(li);

    // Tab item
    const tab = document.createElement("div");
    tab.className = `tab ${filename === activeFile ? "active" : ""}`;
    tab.textContent = filename;
    tab.onclick = () => switchFile(filename);
    tabBar.appendChild(tab);
  });

  document.getElementById("status-file").textContent = activeFile || "No file open";
}

function switchFile(filename) {
  if (!files[filename] && files[filename] !== "") return;
  activeFile = filename;
  if (editor) {
    const model = monaco.editor.createModel(files[filename], getLanguage(filename));
    editor.setModel(model);
  }
  renderUI();
}

function deleteFile(filename) {
  if (Object.keys(files).length <= 1) {
    alert("You must keep at least one file.");
    return;
  }
  if (!confirm(`Delete ${filename}?`)) return;
  delete files[filename];
  saveFiles();
  if (activeFile === filename) {
    activeFile = Object.keys(files)[0];
    switchFile(activeFile);
  } else {
    renderUI();
  }
}

// Live HTML/CSS/JS Preview
function updatePreview() {
  const frame = document.getElementById("preview-frame");
  let html = files["index.html"] || "<h3>Create an index.html file to preview</h3>";

  // Inject CSS and JS from workspace into preview
  const cssContent = files["style.css"] ? `<style>${files["style.css"]}</style>` : "";
  const jsContent = files["script.js"] ? `<script>${files["script.js"]}<\/script>` : "";

  html = html.replace("</head>", `${cssContent}</head>`);
  html = html.replace("</body>", `${jsContent}</body>`);
  frame.srcdoc = html;
}

// Send Heartbeat to Hackatime API
async function sendHackatimeHeartbeat(isWrite = false) {
  if (!hackatimeConfig.apiKey) return;

  const now = Date.now();
  // Throttle heartbeats to once every 30 seconds unless saving/explicit
  if (!isWrite && now - lastHeartbeatTime < 30000) return;
  lastHeartbeatTime = now;

  const statusEl = document.getElementById("status-hackatime");
  const endpoint = `${hackatimeConfig.apiUrl.replace(/\/$/, "")}/users/current/heartbeats`;

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${hackatimeConfig.apiKey}`
      },
      body: JSON.stringify({
        entity: `webcodespace/${activeFile}`,
        type: "file",
        category: "coding",
        time: Math.floor(now / 1000),
        project: hackatimeConfig.project || "web-codespace",
        language: getLanguage(activeFile),
        is_write: isWrite,
        editor: "WebCodespace"
      })
    });

    if (response.ok) {
      const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      statusEl.textContent = `Hackatime: Synced (${timeStr})`;
    } else {
      statusEl.textContent = `Hackatime: Error (${response.status})`;
    }
  } catch (err) {
    statusEl.textContent = "Hackatime: Network/CORS blocked";
  }
}

function updateHackatimeButton() {
  const btn = document.getElementById("hackatime-btn");
  const statusEl = document.getElementById("status-hackatime");
  if (hackatimeConfig.apiKey) {
    btn.textContent = "⏱ Hackatime: On";
    statusEl.textContent = "Hackatime: Ready";
  } else {
    btn.textContent = "⏱ Hackatime: Off";
    statusEl.textContent = "Hackatime: Not configured";
  }
}

// UI Button Event Listeners (attached immediately so buttons always work)
document.getElementById("new-file-btn").onclick = () => {
  const name = prompt("Enter new file name (e.g., about.html or main.py):");
  if (!name) return;
  if (files[name]) {
    alert("A file with that name already exists.");
    return;
  }
  files[name] = "";
  saveFiles();
  switchFile(name);
};

document.getElementById("run-btn").onclick = () => {
  document.getElementById("preview-pane").classList.remove("hidden");
  updatePreview();
};

document.getElementById("close-preview-btn").onclick = () => {
  document.getElementById("preview-pane").classList.add("hidden");
};

document.getElementById("download-btn").onclick = () => {
  const blob = new Blob([files[activeFile] || ""], { type: "text/plain" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = activeFile;
  a.click();
};

// Hackatime Modal Controls
const modal = document.getElementById("hackatime-modal");

document.getElementById("hackatime-btn").onclick = () => {
  document.getElementById("api-url-input").value = hackatimeConfig.apiUrl;
  document.getElementById("api-key-input").value = hackatimeConfig.apiKey;
  document.getElementById("project-input").value = hackatimeConfig.project;
  modal.classList.remove("hidden");
};

document.getElementById("cancel-hackatime-btn").onclick = () => {
  modal.classList.add("hidden");
};

document.getElementById("save-hackatime-btn").onclick = () => {
  hackatimeConfig = {
    apiUrl: document.getElementById("api-url-input").value.trim(),
    apiKey: document.getElementById("api-key-input").value.trim(),
    project: document.getElementById("project-input").value.trim() || "web-codespace"
  };
  localStorage.setItem("webcodespace_hackatime", JSON.stringify(hackatimeConfig));
  updateHackatimeButton();
  modal.classList.add("hidden");
  sendHackatimeHeartbeat(true);
};

// Render UI immediately
renderUI();
updatePreview();
updateHackatimeButton();

// Initialize Monaco Editor with full CDN path
if (typeof require !== "undefined") {
  require.config({
    paths: { vs: "https://cloudflare.com" }
  });

  require(["vs/editor/editor.main"], function () {
    editor = monaco.editor.create(document.getElementById("editor-container"), {
      value: files[activeFile],
      language: getLanguage(activeFile),
      theme: "vs-dark",
      automaticLayout: true,
      fontSize: 14,
      minimap: { enabled: false }
    });

    editor.onDidChangeModelContent(() => {
      files[activeFile] = editor.getValue();
      saveFiles();
      updatePreview();
      sendHackatimeHeartbeat(false);
    });
  });
} else {
  document.getElementById("status-file").textContent = "Error: Monaco CDN blocked or failed to load";
}
