// ArmorTherm FB Copilot — Manifest V3 Service Worker (stateless)

chrome.runtime.onInstalled.addListener(async () => {
  try {
    await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
  } catch (err) {
    console.error('[ArmorTherm Copilot] Failed to set panel behavior:', err);
  }
});

// Ensure clicking the toolbar icon always opens the SidePanel
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((err) => console.error('[ArmorTherm Copilot] Panel behavior error:', err));
