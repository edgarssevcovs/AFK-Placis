const VIEWER_URL = chrome.runtime.getURL('viewer.html');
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
    if (id === 'perekupi-cars') {
        openViewer();
        chrome.notifications.clear(id);
    }
});

chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type !== 'cars') return;

    // Full list goes to the viewer window
    chrome.storage.session.set({
        cars: { names: msg.names, time: Date.now() },
    });

    // Notification only shows a short preview
    const PREVIEW = 3;
    const preview = msg.names.slice(0, PREVIEW).join('\n');
    const extra = msg.names.length - PREVIEW;
    const more = extra > 0 ? `\n...and ${extra} more (click to see all)` : '\n(click to open list)';

    chrome.notifications.create('perekupi-cars', {
        type: 'basic',
        iconUrl: 'icon.png',
        title: `Cars (${msg.names.length})`,
        message: preview + more,
        priority: 2,
    });
});