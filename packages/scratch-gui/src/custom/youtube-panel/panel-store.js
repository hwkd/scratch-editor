import {useSyncExternalStore} from 'react';

// The panel keeps its own small store instead of a reducer in the editor's redux state, so the
// fork does not have to change upstream reducer files. The menu button and the panel are in
// different parts of the GUI tree and share state through this module.

const initialState = Object.freeze({
    visible: false,
    expanded: true,
    videoId: null,
    position: null
});

let state = initialState;
const listeners = new Set();

const setState = patch => {
    state = {...state, ...patch};
    listeners.forEach(listener => listener());
};

const youtubePanel = {
    getState: () => state,

    subscribe: listener => {
        listeners.add(listener);
        return () => listeners.delete(listener);
    },

    open: () => setState({visible: true, expanded: true}),
    close: () => setState({visible: false}),
    toggle: () => (state.visible ? youtubePanel.close() : youtubePanel.open()),
    toggleExpanded: () => setState({expanded: !state.expanded}),
    setVideoId: videoId => setState({videoId}),
    setPosition: (x, y) => setState({position: {x, y}}),

    /**
     * Restore the initial state. Used by tests.
     * @returns {void}
     */
    reset: () => setState(initialState)
};

/**
 * Subscribe a component to the panel state.
 * @returns {{visible: boolean, expanded: boolean, videoId: ?string, position: ?{x: number, y: number}}} state
 */
const useYouTubePanel = () => useSyncExternalStore(youtubePanel.subscribe, youtubePanel.getState);

export {youtubePanel, useYouTubePanel};
