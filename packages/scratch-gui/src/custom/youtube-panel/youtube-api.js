const API_SRC = 'https://www.youtube.com/iframe_api';

let apiPromise = null;

/**
 * Load the YouTube IFrame Player API once per page.
 * @returns {Promise<object>} resolves with `window.YT` when the API is ready
 */
const loadYouTubeIframeApi = () => {
    if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
    if (apiPromise) return apiPromise;

    apiPromise = new Promise((resolve, reject) => {
        // The API calls this global when it is ready. Keep any handler another script set.
        const previousHandler = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => {
            if (typeof previousHandler === 'function') previousHandler();
            resolve(window.YT);
        };

        const script = document.createElement('script');
        script.src = API_SRC;
        script.async = true;
        script.onerror = () => {
            // Allow a later call to retry, e.g. after the network comes back.
            apiPromise = null;
            script.remove();
            reject(new Error(`loadYouTubeIframeApi: failed to load ${API_SRC}`));
        };
        document.head.appendChild(script);
    });

    return apiPromise;
};

export default loadYouTubeIframeApi;
