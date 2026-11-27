(() => {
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
                key: item.id ?? item.car.id ?? JSON.stringify(item),
                name: item.car.name,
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