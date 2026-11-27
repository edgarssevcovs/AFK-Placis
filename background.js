const VIEWER_URL = chrome.runtime.getURL('viewer.html');
const NOTIFICATION_PREFIX = 'perekupi-cars-';
const PREVIEW_COUNT = 3;

// Set to true only after filling in the real request in poll()
const ENABLE_POLLING = false;

let viewerWindowId = null;

// ---- Viewer window ----

async function openViewer() {
    if (viewerWindowId !== null) {
        try {
            await chrome.windows.update(viewerWindowId, { focused: true });
            return;
        } catch {
            viewerWindowId = null;
        }
    }

    const win = await chrome.windows.create({
        url: VIEWER_URL,
        type: 'popup',
        width: 480,
        height: 640,
    });
    viewerWindowId = win.id;
}

chrome.windows.onRemoved.addListener((id) => {
    if (id === viewerWindowId) viewerWindowId = null;
});

chrome.notifications.onClicked.addListener((id) => {
    if (id.startsWith(NOTIFICATION_PREFIX)) {
        openViewer();
        chrome.notifications.clear(id);
    }
});

// ---- Store cars and show the notification ----

async function publishCars(cars) {
    console.log('[Perekupi Watcher] publishCars', cars.length, 'cars');

    // Full car objects go to the viewer
    await chrome.storage.session.set({
        cars: { items: cars, time: Date.now() },
    });

    // Notification shows a short preview of names only
    const preview = cars
        .slice(0, PREVIEW_COUNT)
        .map((car) => car.name)
        .join('\n');
    const extra = cars.length - PREVIEW_COUNT;
    const more = extra > 0
        ? `\n...and ${extra} more (click to see all)`
        : '\n(click to open list)';

    // Remove old toasts (the service worker may have restarted, so ask Chrome)
    const existing = await chrome.notifications.getAll();
    for (const id of Object.keys(existing)) {
        if (id.startsWith(NOTIFICATION_PREFIX)) {
            await chrome.notifications.clear(id);
        }
    }

    // Unique ID and title, so the OS always shows a new toast
    const id = NOTIFICATION_PREFIX + Date.now();
    const time = new Date().toLocaleTimeString();

    chrome.notifications.create(id, {
        type: 'basic',
        iconUrl: 'icon.png',
        title: `Cars (${cars.length}) - ${time}`,
        message: preview + more,
        priority: 2,
    }, (createdId) => {
        if (chrome.runtime.lastError) {
            console.log(
                '[Perekupi Watcher] notification error:',
                chrome.runtime.lastError.message
            );
        } else {
            console.log('[Perekupi Watcher] notification shown', createdId);
        }
    });
}

// ---- Messages from the content script (site tab) ----

chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type !== 'cars') return;
    console.log('[Perekupi Watcher] message received', msg.cars?.length);

    if (!Array.isArray(msg.cars) || msg.cars.length === 0) return;

    publishCars(msg.cars);
});

// ---- Direct polling (no tab needed) ----

async function getMatchers() {
    const { patterns = [] } = await chrome.storage.sync.get({ patterns: [] });
    const matchers = [];

    for (const pattern of patterns) {
        try {
            matchers.push(new RegExp(pattern, 'i'));
        } catch {
            // Ignore invalid patterns
        }
    }

    return matchers;
}

async function poll() {
    try {
        const res = await fetch('https://perekupi.eu/api/game', {
            method: 'POST',                         // replace with the real method
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ /* real payload here */ }),
        });
        if (!res.ok) return;

        const data = await res.json();
        const feed = data?.view?.feed;
        if (!Array.isArray(feed)) return;

        const matchers = await getMatchers();
        const cars = feed
            .filter((item) => item?.car?.name)
            .map((item) => ({
                name: item.car.name,
                price: item.car.price ?? null,
                description: item.car.blurb?.lv ?? '',
            }))
            .filter((car) => {
                return matchers.length === 0
                    || matchers.some((re) => re.test(car.name));
            });

        if (cars.length) await publishCars(cars);
    } catch (err) {
        console.log('[Perekupi Watcher] poll failed:', err.message);
    }
}

// ---- Schedule: alarms wake the service worker (minimum 30 seconds) ----

function setupAlarm() {
    if (ENABLE_POLLING) {
        chrome.alarms.create('poll', { periodInMinutes: 0.5 });
    } else {
        chrome.alarms.clear('poll');
    }
}

chrome.runtime.onInstalled.addListener(setupAlarm);
chrome.runtime.onStartup.addListener(setupAlarm);

chrome.alarms.onAlarm.addListener((alarm) => {
    if (alarm.name === 'poll' && ENABLE_POLLING) poll();
});

// ---- Offscreen timer: drives the clicks without tab throttling ----

async function ensureOffscreen() {
    const contexts = await chrome.runtime.getContexts({
        contextTypes: ['OFFSCREEN_DOCUMENT'],
    });
    if (contexts.length > 0) return;

    await chrome.offscreen.createDocument({
        url: 'offscreen.html',
        reasons: ['WORKERS'],
        justification: 'Timer for periodic clicks on the site tab',
    });
}