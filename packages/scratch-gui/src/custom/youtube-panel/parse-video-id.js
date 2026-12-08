const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;

const YOUTUBE_HOSTS = new Set([
    'youtube.com',
    'www.youtube.com',
    'm.youtube.com',
    'music.youtube.com',
    'youtube-nocookie.com',
    'www.youtube-nocookie.com',
    'youtu.be'
]);

// Path prefixes whose next segment is the video ID, e.g. /embed/<id> or /shorts/<id>.
const ID_PATH_PREFIXES = new Set(['embed', 'shorts', 'live', 'v']);

/**
 * Extract a YouTube video ID from what a user pastes: a bare 11-character ID or any common
 * YouTube URL form (watch, youtu.be, embed, shorts, live, youtube-nocookie).
 * @param {string} input - text typed or pasted by the user
 * @returns {string|null} the video ID, or null when the input is not a YouTube video
 */
const parseVideoId = input => {
    const text = (input || '').trim();
    if (VIDEO_ID_PATTERN.test(text)) return text;

    let url;
    try {
        url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
    } catch {
        return null;
    }

    const host = url.hostname.toLowerCase();
    if (!YOUTUBE_HOSTS.has(host)) return null;

    let candidate = null;
    if (host === 'youtu.be') {
        candidate = url.pathname.split('/')[1];
    } else if (url.pathname === '/watch') {
        candidate = url.searchParams.get('v');
    } else {
        const [, prefix, id] = url.pathname.split('/');
        if (ID_PATH_PREFIXES.has(prefix)) candidate = id;
    }

    return candidate && VIDEO_ID_PATTERN.test(candidate) ? candidate : null;
};

export default parseVideoId;
