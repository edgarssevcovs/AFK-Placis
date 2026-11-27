let matchers = [];

function compile(patterns) {
    matchers = [];
    for (const pattern of patterns) {
        try {
            matchers.push(new RegExp(pattern, 'i'));
        } catch {
            // Ignore invalid patterns; the options page validates on save
        }
    }
}

const ready = new Promise((resolve) => {
    chrome.storage.sync.get({ patterns: [] }, (data) => {
        compile(data.patterns);
        resolve();
    });
});

chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'sync' && changes.patterns) {
        compile(changes.patterns.newValue || []);
    }
});

window.addEventListener('message', async (e) => {
    if (e.source !== window || e.data?.source !== 'perekupi-ext') return;

    await ready;

    const cars = e.data.cars.filter((car) => {
        return matchers.length === 0
            || matchers.some((re) => re.test(car.name));
    });

    if (cars.length) {
        chrome.runtime.sendMessage({ type: 'cars', cars });
    }
});

// Clicks are triggered by the background script (see offscreen.js)
chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type !== 'click') return;

    const el = document.querySelector(`[title="${msg.title}"]`);
    if (el) {
        el.click();
    } else {
        console.log(`[Perekupi Watcher] button "${msg.title}" not found`);
    }
});