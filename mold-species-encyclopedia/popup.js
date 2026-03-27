document.addEventListener("DOMContentLoaded", () => {
  const toggle = document.getElementById("newtabToggle");
  const openBtn = document.getElementById("openFull");

  chrome.storage.local.get(["newtabOverride"], (result) => {
    toggle.checked = result.newtabOverride !== false;
  });

  toggle.addEventListener("change", () => {
    chrome.storage.local.set({ newtabOverride: toggle.checked });
  });

  openBtn.addEventListener("click", () => {
    chrome.tabs.create({ url: chrome.runtime.getURL("newtab.html") });
  });
});