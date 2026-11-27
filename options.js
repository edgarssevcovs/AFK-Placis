const textarea = document.getElementById('patterns');
const status = document.getElementById('status');

function showStatus(text, ok) {
    status.textContent = text;
    status.className = ok ? 'ok' : 'error';
}

chrome.storage.sync.get({ patterns: [] }, (data) => {
    textarea.value = data.patterns.join('\n');
});

document.getElementById('save').addEventListener('click', () => {
    const lines = textarea.value
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

    // Validate every regex before saving
    for (const line of lines) {
        try {
            new RegExp(line, 'i');
        } catch (err) {
            showStatus(`Invalid regex "${line}": ${err.message}`, false);
            return;
        }
    }

    chrome.storage.sync.set({ patterns: lines }, () => {
        showStatus(`Saved ${lines.length} pattern(s)`, true);
    });
});