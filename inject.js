(() => {
    // Make the page believe it is always visible
    Object.defineProperty(document, 'hidden', {
        configurable: true,
        get: () => false,
    });
    Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        get: () => 'visible',
    });
    document.addEventListener('visibilitychange', (e) => {
        e.stopImmediatePropagation();
    }, true);

    const origFetch = window.fetch;

    window.fetch = async function (...args) {
        const res = await origFetch.apply(this, args);

        try {
            const url = typeof args[0] === 'string' ? args[0] : args[0]?.url;
            if (url && url.includes('/api/game')) {
                res.clone().json().then((data) => {
                    const feed = data?.view?.feed;
                    if (!Array.isArray(feed)) return;

                    const cars = feed
                        .filter((item) => item?.car?.name)
                        .map((item) => ({
                            name: item.car.name,
                            price: item.car.price ?? null,
                            description: item.car.blurb?.lv ?? '',
                        }));

                    if (cars.length) {
                        window.postMessage({ source: 'perekupi-ext', cars }, '*');
                    }
                }).catch(() => {});
            }
        } catch {}

        return res;
    };
})();