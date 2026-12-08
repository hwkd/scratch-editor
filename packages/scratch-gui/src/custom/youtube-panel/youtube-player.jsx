import PropTypes from 'prop-types';
import React, {useEffect, useRef} from 'react';

import loadYouTubeIframeApi from './youtube-api.js';

// Privacy-enhanced embed host: YouTube does not set cookies until the viewer plays the video.
const PLAYER_HOST = 'https://www.youtube-nocookie.com';

/** Error code passed to `onError` when the YouTube API script cannot be loaded. */
const API_LOAD_ERROR = 'api';

/**
 * Embedded YouTube player. It creates the player once and cues new videos into it, so changing
 * `videoId` does not rebuild the iframe.
 * @param {object} props - component props
 * @param {string} props.videoId - YouTube video ID to show
 * @param {boolean} props.paused - pause playback while true (e.g. when the panel is shrunk)
 * @param {function((number|string)): void} props.onError - called with a YouTube error code, or API_LOAD_ERROR
 * @param {string} props.className - class for the container
 * @param {string} props.title - accessible title for the player iframe
 * @returns {React.ReactElement} the player container
 */
const YouTubePlayer = ({videoId, paused, onError, className, title}) => {
    const containerRef = useRef(null);
    const playerRef = useRef(null);
    const readyRef = useRef(false);
    // Latest props, read by player callbacks that were created on mount.
    const videoIdRef = useRef(videoId);
    const onErrorRef = useRef(onError);
    videoIdRef.current = videoId;
    onErrorRef.current = onError;

    useEffect(() => {
        let cancelled = false;
        // YT.Player replaces the element it is given with an iframe. Give it an element React
        // does not manage, so React never tries to reconcile the replaced node.
        const mountPoint = document.createElement('div');
        containerRef.current.appendChild(mountPoint);
        const initialVideoId = videoIdRef.current;

        loadYouTubeIframeApi()
            .then(YT => {
                if (cancelled) return;
                playerRef.current = new YT.Player(mountPoint, {
                    host: PLAYER_HOST,
                    width: '100%',
                    height: '100%',
                    videoId: initialVideoId,
                    playerVars: {
                        playsinline: 1,
                        rel: 0,
                        origin: window.location.origin
                    },
                    events: {
                        onReady: event => {
                            readyRef.current = true;
                            event.target.getIframe().setAttribute('title', title);
                            if (videoIdRef.current !== initialVideoId) {
                                event.target.cueVideoById(videoIdRef.current);
                            }
                        },
                        onError: event => onErrorRef.current(event.data)
                    }
                });
            })
            .catch(() => {
                if (!cancelled) onErrorRef.current(API_LOAD_ERROR);
            });

        return () => {
            cancelled = true;
            readyRef.current = false;
            if (playerRef.current) {
                playerRef.current.destroy();
                playerRef.current = null;
            }
            mountPoint.remove();
        };
    }, []);

    useEffect(() => {
        if (readyRef.current) playerRef.current.cueVideoById(videoId);
    }, [videoId]);

    useEffect(() => {
        if (paused && readyRef.current) playerRef.current.pauseVideo();
    }, [paused]);

    return (
        <div
            className={className}
            ref={containerRef}
        />
    );
};

YouTubePlayer.propTypes = {
    className: PropTypes.string,
    onError: PropTypes.func.isRequired,
    paused: PropTypes.bool.isRequired,
    title: PropTypes.string.isRequired,
    videoId: PropTypes.string.isRequired
};

export {YouTubePlayer as default, API_LOAD_ERROR};
