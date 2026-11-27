const TABS = ['Tirgus', 'Placis'];
const INTERVAL_MS = 10_000;
let i = 0;

setInterval(() => {
    const title = TABS[i % TABS.length];
    i++;
    chrome.runtime.sendMessage({ type: 'tick', title });
}, INTERVAL_MS);