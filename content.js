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

// Load patterns once, then keep them in sync when changed in the options page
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

// Receive cars from the page and notify every matching car, seen or not
window.addEventListener('message', async (e) => {
    if (e.source !== window || e.data?.source !== 'perekupi-ext') return;

    await ready;

    const names = [];
    for (const car of e.data.cars) {
        // No patterns set: accept every car. Otherwise require a match.
        const matches = matchers.length === 0
            || matchers.some((re) => re.test(car.name));
        if (!matches) continue;

        names.push(car.name);
    }

    if (names.length) {
        chrome.runtime.sendMessage({ type: 'cars', names });
    }
});

// Alternate between the two tabs every 10 seconds
const TABS = ['Tirgus'];
const INTERVAL_MS = 10_000;
let i = 0;

setInterval(() => {
    const title = TABS[i % TABS.length];
    const el = document.querySelector(`[title="${title}"]`);
    if (el) {
        el.click();
    } else {
        console.log(`[Perekupi Watcher] button "${title}" not found`);
    }
    i++;
}, INTERVAL_MS);