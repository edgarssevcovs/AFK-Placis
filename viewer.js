const list = document.getElementById('list');
const count = document.getElementById('count');
const time = document.getElementById('time');

function createCard(car) {
    const card = document.createElement('div');
    card.className = 'car';

    const header = document.createElement('div');
    header.className = 'car-header';

    const name = document.createElement('span');
    name.textContent = car.name ?? '';

    const price = document.createElement('span');
    price.className = 'car-price';
    price.textContent = car.price ?? '';

    header.append(name, price);
    card.appendChild(header);

    if (car.description) {
        const description = document.createElement('div');
        description.className = 'car-description';
        description.textContent = car.description;
        card.appendChild(description);
    }

    return card;
}

function render(cars) {
    list.textContent = '';

    // Ignore missing data or the old { names, time } shape
    if (!cars || !Array.isArray(cars.items)) {
        count.textContent = '0';
        time.textContent = 'Waiting for data...';
        return;
    }

    count.textContent = cars.items.length;
    time.textContent = 'Updated ' + new Date(cars.time).toLocaleTimeString();

    for (const car of cars.items) {
        list.appendChild(createCard(car));
    }
}

chrome.storage.session.get('cars', (data) => render(data.cars));

chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'session' && changes.cars) {
        render(changes.cars.newValue);
    }
});