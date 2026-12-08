import React from 'react';
import '@testing-library/jest-dom';
import {act, fireEvent, screen, waitFor} from '@testing-library/react';
import {renderWithIntl} from '../../helpers/intl-helpers.jsx';

import loadYouTubeIframeApi from '../../../src/custom/youtube-panel/youtube-api.js';
import {
    YouTubeMenuButton,
    YouTubePanel,
    youtubePanel
} from '../../../src/custom/youtube-panel';

jest.mock('../../../src/custom/youtube-panel/youtube-api.js', () => jest.fn());

// Minimal stand-in for window.YT.Player. It records calls and lets a test fire player events.
let players;
class FakePlayer {
    constructor (element, options) {
        this.element = element;
        this.options = options;
        this.iframe = document.createElement('iframe');
        this.cueVideoById = jest.fn();
        this.pauseVideo = jest.fn();
        this.destroy = jest.fn();
        players.push(this);
    }
    getIframe () {
        return this.iframe;
    }
    fireReady () {
        this.options.events.onReady({target: this});
    }
    fireError (code) {
        this.options.events.onError({data: code});
    }
}

const VIDEO_ID = 'dQw4w9WgXcQ';
const OTHER_ID = 'aqz-KE-bpKQ';

const renderEditorParts = () => renderWithIntl(
    <div>
        <YouTubeMenuButton />
        <YouTubePanel />
    </div>
);

const loadVideo = async text => {
    fireEvent.change(screen.getByRole('textbox', {name: 'YouTube link or video ID'}), {target: {value: text}});
    fireEvent.click(screen.getByRole('button', {name: 'Load'}));
    // Let the mocked API promise resolve.
    await act(() => Promise.resolve());
};

describe('YouTube panel', () => {
    beforeEach(() => {
        players = [];
        loadYouTubeIframeApi.mockReset();
        loadYouTubeIframeApi.mockResolvedValue({Player: FakePlayer});
        act(() => youtubePanel.reset());
    });

    test('is closed until the menu button opens it, then the button closes it', () => {
        renderEditorParts();
        const button = screen.getByRole('button', {name: 'Video'});
        expect(button).toHaveAttribute('aria-pressed', 'false');
        expect(screen.queryByRole('region', {name: 'Video'})).toBeNull();

        fireEvent.click(button);
        expect(screen.getByRole('region', {name: 'Video'})).toBeInTheDocument();
        expect(button).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getByRole('textbox')).toHaveFocus();

        fireEvent.click(button);
        expect(screen.queryByRole('region', {name: 'Video'})).toBeNull();
    });

    test('shows an error and loads nothing for text that is not a YouTube link', async () => {
        renderEditorParts();
        act(() => youtubePanel.open());

        await loadVideo('https://vimeo.com/12345');

        expect(screen.getByRole('alert')).toHaveTextContent('That isn\'t a YouTube video link.');
        expect(screen.getByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
        expect(players).toHaveLength(0);
        expect(loadYouTubeIframeApi).not.toHaveBeenCalled();
    });

    test('creates a privacy-enhanced player for a pasted link and cues later videos into it', async () => {
        renderEditorParts();
        act(() => youtubePanel.open());

        await loadVideo(`https://youtu.be/${VIDEO_ID}`);

        expect(players).toHaveLength(1);
        const player = players[0];
        expect(player.options.videoId).toBe(VIDEO_ID);
        expect(player.options.host).toBe('https://www.youtube-nocookie.com');
        expect(player.options.playerVars.origin).toBe(window.location.origin);

        act(() => player.fireReady());
        expect(player.getIframe()).toHaveAttribute('title', 'YouTube video player');

        await loadVideo(OTHER_ID);
        expect(players).toHaveLength(1);
        expect(player.cueVideoById).toHaveBeenCalledWith(OTHER_ID);
    });

    test('cues a video chosen before the player was ready once it becomes ready', async () => {
        renderEditorParts();
        act(() => youtubePanel.open());

        await loadVideo(VIDEO_ID);
        await loadVideo(OTHER_ID);
        expect(players[0].cueVideoById).not.toHaveBeenCalled();

        act(() => players[0].fireReady());
        expect(players[0].cueVideoById).toHaveBeenCalledWith(OTHER_ID);
    });

    test('pauses when shrunk and destroys the player when closed', async () => {
        renderEditorParts();
        act(() => youtubePanel.open());
        await loadVideo(VIDEO_ID);
        act(() => players[0].fireReady());

        fireEvent.click(screen.getByRole('button', {name: 'Shrink'}));
        expect(players[0].pauseVideo).toHaveBeenCalled();
        expect(screen.getByRole('button', {name: 'Expand'})).toHaveAttribute('aria-expanded', 'false');

        fireEvent.click(screen.getByRole('button', {name: 'Close'}));
        expect(players[0].destroy).toHaveBeenCalled();
    });

    test('Escape inside the panel closes it', () => {
        renderEditorParts();
        act(() => youtubePanel.open());

        fireEvent.keyDown(screen.getByRole('textbox'), {key: 'Escape'});

        expect(screen.queryByRole('region', {name: 'Video'})).toBeNull();
    });

    test.each([
        [100, 'This video isn\'t available.'],
        [101, 'doesn\'t allow it to play on other sites'],
        [150, 'doesn\'t allow it to play on other sites'],
        [5, 'This video can\'t be played here.']
    ])('explains YouTube error %i', async (code, text) => {
        renderEditorParts();
        act(() => youtubePanel.open());
        await loadVideo(VIDEO_ID);

        act(() => players[0].fireError(code));

        expect(screen.getByRole('alert')).toHaveTextContent(text);
    });

    test('retries loading the YouTube API on the next Load after it failed', async () => {
        loadYouTubeIframeApi.mockRejectedValueOnce(new Error('offline'));
        renderEditorParts();
        act(() => youtubePanel.open());

        await loadVideo(VIDEO_ID);
        await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('YouTube couldn\'t be reached.'));
        expect(players).toHaveLength(0);

        await loadVideo(VIDEO_ID);
        await waitFor(() => expect(players).toHaveLength(1));
        expect(loadYouTubeIframeApi).toHaveBeenCalledTimes(2);
        expect(screen.queryByRole('alert')).toBeNull();
    });
});
