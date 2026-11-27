const VIEWER_URL = chrome.runtime.getURL('viewer/viewer.html');
const NOTIFICATION_ID = 'perekupi-cars';
let viewerWindowId = null;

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
        width: 420,
        height: 600,
    });
    viewerWindowId = win.id;
}

chrome.windows.onRemoved.addListener((id) => {
    if (id === viewerWindowId) viewerWindowId = null;
});

chrome.notifications.onClicked.addListener((id) => {
    if (id === NOTIFICATION_ID) {
        openViewer();
        chrome.notifications.clear(id);
    }
});

chrome.runtime.onMessage.addListener(async (msg) => {
    if (msg.type !== 'cars') return;

    // Full list goes to the viewer window
    await chrome.storage.session.set({
        cars: { names: msg.names, time: Date.now() },
    });

    // Notification only shows a short preview
    const PREVIEW = 3;
    const preview = msg.names.slice(0, PREVIEW).join('\n');
    const extra = msg.names.length - PREVIEW;
    const more = extra > 0
        ? `\n...and ${extra} more (click to see all)`
        : '\n(click to open list)';

    // Clear first, otherwise the OS just updates the old toast silently
    await chrome.notifications.clear(NOTIFICATION_ID);
    await chrome.notifications.create(NOTIFICATION_ID, {
        type: 'basic',
        iconUrl: 'icon.png',
        title: `Cars (${msg.names.length})`,
        message: preview + more,
        priority: 2,
    });
});