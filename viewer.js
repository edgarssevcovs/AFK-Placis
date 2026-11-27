const list = document.getElementById('list');
const count = document.getElementById('count');
const time = document.getElementById('time');

function render(cars) {
    list.textContent = '';
    if (!cars) return;

    count.textContent = cars.names.length;
    time.textContent = 'Updated ' + new Date(cars.time).toLocaleTimeString();

    for (const name of cars.names) {
        const li = document.createElement('li');
        li.textContent = name;
        list.appendChild(li);
    }
}

chrome.storage.session.get('cars', (data) => render(data.cars));

chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'session' && changes.cars) {
        render(changes.cars.newValue);
    }
});