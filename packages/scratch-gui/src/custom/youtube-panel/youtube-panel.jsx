import classNames from 'classnames';
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {defineMessages, useIntl} from 'react-intl';
import Draggable from 'react-draggable';

import parseVideoId from './parse-video-id.js';
import {useYouTubePanel, youtubePanel} from './panel-store.js';
import YouTubePlayer, {API_LOAD_ERROR} from './youtube-player.jsx';

import closeIcon from '../../components/cards/icon--close.svg';
import shrinkIcon from '../../components/cards/icon--shrink.svg';
import expandIcon from '../../components/cards/icon--expand.svg';
import videoIcon from './icon--video.svg';

import styles from './youtube-panel.css';

const messages = defineMessages({
    title: {
        id: 'custom.youtubePanel.title',
        defaultMessage: 'Video',
        description: 'Title of the floating YouTube video panel'
    },
    playerTitle: {
        id: 'custom.youtubePanel.playerTitle',
        defaultMessage: 'YouTube video player',
        description: 'Accessible title of the embedded YouTube player'
    },
    inputLabel: {
        id: 'custom.youtubePanel.inputLabel',
        defaultMessage: 'YouTube link or video ID',
        description: 'Label for the field where the user pastes a YouTube link'
    },
    inputPlaceholder: {
        id: 'custom.youtubePanel.inputPlaceholder',
        defaultMessage: 'Paste a YouTube link',
        description: 'Placeholder for the field where the user pastes a YouTube link'
    },
    load: {
        id: 'custom.youtubePanel.load',
        defaultMessage: 'Load',
        description: 'Button that loads the pasted YouTube video into the panel'
    },
    shrink: {
        id: 'custom.youtubePanel.shrink',
        defaultMessage: 'Shrink',
        description: 'Button that collapses the video panel to its title bar'
    },
    expand: {
        id: 'custom.youtubePanel.expand',
        defaultMessage: 'Expand',
        description: 'Button that expands the collapsed video panel'
    },
    close: {
        id: 'custom.youtubePanel.close',
        defaultMessage: 'Close',
        description: 'Button that closes the video panel'
    },
    empty: {
        id: 'custom.youtubePanel.empty',
        defaultMessage: 'Paste a YouTube link above to watch it here while you code.',
        description: 'Shown in the video panel before a video is loaded'
    },
    invalidInput: {
        id: 'custom.youtubePanel.invalidInput',
        defaultMessage: 'That isn\'t a YouTube video link. Paste a link from youtube.com or youtu.be.',
        description: 'Error when the pasted text is not a YouTube video link'
    },
    notFound: {
        id: 'custom.youtubePanel.notFound',
        defaultMessage: 'This video isn\'t available. It may be private or removed.',
        description: 'Error when the YouTube video does not exist or is private'
    },
    notEmbeddable: {
        id: 'custom.youtubePanel.notEmbeddable',
        defaultMessage: 'The owner of this video doesn\'t allow it to play on other sites.',
        description: 'Error when the YouTube video owner has disabled embedding'
    },
    cannotPlay: {
        id: 'custom.youtubePanel.cannotPlay',
        defaultMessage: 'This video can\'t be played here.',
        description: 'Error when YouTube cannot play the video for another reason'
    },
    apiUnavailable: {
        id: 'custom.youtubePanel.apiUnavailable',
        defaultMessage: 'YouTube couldn\'t be reached. Check your connection and press Load to try again.',
        description: 'Error when the YouTube player script cannot be loaded'
    }
});

// YouTube IFrame API error codes: https://developers.google.com/youtube/iframe_api_reference#onError
const PLAYER_ERROR_MESSAGES = {
    2: messages.invalidInput,
    5: messages.cannotPlay,
    100: messages.notFound,
    101: messages.notEmbeddable,
    150: messages.notEmbeddable,
    [API_LOAD_ERROR]: messages.apiUnavailable
};

// Used only to place the panel the first time it opens.
const DEFAULT_LEFT = 310; // just right of the block palette
const PANEL_WIDTH = 416; // matches .panel width (26rem)
const EXPECTED_PANEL_HEIGHT = 360;
const EDGE_MARGIN = 8;
const BOTTOM_MARGIN = 72; // keeps the panel clear of the backpack bar
const MENU_BAR_HEIGHT = 48; // matches $menu-bar-height (3rem)

const handleToggleExpanded = () => youtubePanel.toggleExpanded();
const handleClose = () => youtubePanel.close();

const defaultPosition = () => ({
    x: Math.max(0, Math.min(DEFAULT_LEFT, window.innerWidth - PANEL_WIDTH - EDGE_MARGIN)),
    y: Math.max(EDGE_MARGIN, window.innerHeight - MENU_BAR_HEIGHT - EXPECTED_PANEL_HEIGHT - BOTTOM_MARGIN)
});

const PanelWindow = () => {
    const intl = useIntl();
    const {expanded, videoId, position} = useYouTubePanel();
    const [dragging, setDragging] = useState(false);
    const [input, setInput] = useState('');
    const [errorMessage, setErrorMessage] = useState(null);
    // Changing the key remounts the player, which retries loading the YouTube API.
    const [playerKey, setPlayerKey] = useState(0);
    const overlayRef = useRef(null);
    const panelRef = useRef(null);
    const inputRef = useRef(null);

    const {x, y} = position || defaultPosition();

    // Move focus into the panel when it opens and give it back when it closes.
    useEffect(() => {
        const previouslyFocused = document.activeElement;
        inputRef.current.focus();
        return () => {
            if (previouslyFocused && previouslyFocused.isConnected) previouslyFocused.focus();
        };
    }, []);

    // Keep the panel on screen when the window gets smaller.
    useEffect(() => {
        const clampToOverlay = () => {
            const current = youtubePanel.getState().position;
            if (!current) return;
            const maxX = Math.max(0, overlayRef.current.clientWidth - panelRef.current.offsetWidth);
            const maxY = Math.max(0, overlayRef.current.clientHeight - panelRef.current.offsetHeight);
            const clampedX = Math.min(Math.max(current.x, 0), maxX);
            const clampedY = Math.min(Math.max(current.y, 0), maxY);
            if (clampedX !== current.x || clampedY !== current.y) {
                youtubePanel.setPosition(clampedX, clampedY);
            }
        };
        window.addEventListener('resize', clampToOverlay);
        return () => window.removeEventListener('resize', clampToOverlay);
    }, []);

    const handleSubmit = useCallback(event => {
        event.preventDefault();
        const id = parseVideoId(input);
        if (!id) {
            setErrorMessage(messages.invalidInput);
            return;
        }
        if (errorMessage === messages.apiUnavailable) setPlayerKey(key => key + 1);
        setErrorMessage(null);
        youtubePanel.setVideoId(id);
    }, [input, errorMessage]);

    const handleInputChange = useCallback(event => setInput(event.target.value), []);

    const handlePlayerError = useCallback(code => {
        setErrorMessage(PLAYER_ERROR_MESSAGES[code] || messages.cannotPlay);
    }, []);

    const handleKeyDown = useCallback(event => {
        if (event.key === 'Escape') {
            event.stopPropagation();
            youtubePanel.close();
        }
    }, []);

    const handleDragStart = useCallback(() => setDragging(true), []);
    // Save the position only while dragging. react-draggable clamps the onDrag position to the
    // bounds, but the position it passes to onStop is not clamped.
    const handleDrag = useCallback((event, data) => youtubePanel.setPosition(data.x, data.y), []);
    const handleDragStop = useCallback(() => setDragging(false), []);

    return (
        <div
            className={styles.overlay}
            ref={overlayRef}
        >
            <Draggable
                bounds="parent"
                cancel="button, input"
                handle="[data-drag-handle]"
                position={{x, y}}
                onDrag={handleDrag}
                onStart={handleDragStart}
                onStop={handleDragStop}
            >
                <section
                    aria-label={intl.formatMessage(messages.title)}
                    className={classNames(styles.panel, {[styles.dragging]: dragging})}
                    ref={panelRef}
                    onKeyDown={handleKeyDown}
                >
                    <header
                        className={styles.header}
                        data-drag-handle
                    >
                        <img
                            alt=""
                            className={styles.headerIcon}
                            draggable={false}
                            src={videoIcon}
                        />
                        <h2 className={styles.title}>{intl.formatMessage(messages.title)}</h2>
                        <button
                            aria-expanded={expanded}
                            className={styles.headerButton}
                            type="button"
                            onClick={handleToggleExpanded}
                        >
                            <img
                                alt=""
                                draggable={false}
                                src={expanded ? shrinkIcon : expandIcon}
                            />
                            {intl.formatMessage(expanded ? messages.shrink : messages.expand)}
                        </button>
                        <button
                            className={styles.headerButton}
                            type="button"
                            onClick={handleClose}
                        >
                            <img
                                alt=""
                                draggable={false}
                                src={closeIcon}
                            />
                            {intl.formatMessage(messages.close)}
                        </button>
                    </header>
                    <div className={classNames(styles.body, {[styles.hidden]: !expanded})}>
                        <form
                            className={styles.form}
                            onSubmit={handleSubmit}
                        >
                            <input
                                aria-describedby={errorMessage ? 'youtube-panel-error' : null}
                                aria-invalid={errorMessage === messages.invalidInput}
                                aria-label={intl.formatMessage(messages.inputLabel)}
                                className={styles.input}
                                placeholder={intl.formatMessage(messages.inputPlaceholder)}
                                ref={inputRef}
                                spellCheck={false}
                                type="text"
                                value={input}
                                onChange={handleInputChange}
                            />
                            <button
                                className={styles.loadButton}
                                type="submit"
                            >
                                {intl.formatMessage(messages.load)}
                            </button>
                        </form>
                        {errorMessage ? (
                            <p
                                className={styles.error}
                                id="youtube-panel-error"
                                role="alert"
                            >
                                {intl.formatMessage(errorMessage)}
                            </p>
                        ) : null}
                        <div className={styles.screen}>
                            {videoId ? (
                                <YouTubePlayer
                                    className={styles.player}
                                    key={playerKey}
                                    paused={!expanded}
                                    title={intl.formatMessage(messages.playerTitle)}
                                    videoId={videoId}
                                    onError={handlePlayerError}
                                />
                            ) : (
                                <p className={styles.empty}>{intl.formatMessage(messages.empty)}</p>
                            )}
                        </div>
                    </div>
                </section>
            </Draggable>
        </div>
    );
};

/**
 * Floating, draggable panel with an embedded YouTube player. It renders nothing while closed;
 * closing it removes the player, which stops playback.
 * @returns {?React.ReactElement} the panel, or null when closed
 */
const YouTubePanel = () => {
    const {visible} = useYouTubePanel();
    return visible ? <PanelWindow /> : null;
};

export default YouTubePanel;
