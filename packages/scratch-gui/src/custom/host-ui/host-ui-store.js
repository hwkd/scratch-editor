import {useSyncExternalStore} from 'react';

// A page that hosts the editor (for example a lessons website) can put its own controls in the
// menu bar and hide editor controls that do not fit. The host is a different React tree, often a
// different React version, so it cannot pass components in. Instead the editor renders empty
// slots and publishes their DOM elements here, and the host fills them (for example with a
// portal). The store is separate from the editor's redux state so upstream reducers stay as
// they are.

const initialState = Object.freeze({
    hosted: false,
    hidden: Object.freeze([]),
    slots: Object.freeze({})
});

let state = initialState;
const listeners = new Set();

const setState = patch => {
    state = {...state, ...patch};
    listeners.forEach(listener => listener());
};

const hostUi = {
    getState: () => state,

    subscribe: listener => {
        listeners.add(listener);
        return () => listeners.delete(listener);
    },

    /**
     * Turn on the menu bar slots and hide editor controls. Call this before the editor renders:
     * the menu bar reads `hides()` while rendering and does not re-render when it changes.
     * @param {object} [options] - what the host wants
     * @param {string[]} [options.hide] - controls to hide: `helpButtons` (Tutorials, Video and
     *   Debug) and `replaceProject` (File > New and File > Load from your computer)
     * @returns {void}
     */
    configure: ({hide = []} = {}) => setState({hosted: true, hidden: Object.freeze([...hide])}),

    /**
     * @param {string} name - a control name, see `configure`
     * @returns {boolean} true if the host asked to hide that control
     */
    hides: name => state.hidden.includes(name),

    /**
     * Called by a slot when it mounts (with its element) and unmounts (with null).
     * @param {string} name - the slot's name
     * @param {?HTMLElement} element - the slot's element
     * @returns {void}
     */
    setSlotElement: (name, element) => {
        if ((state.slots[name] || null) === element) return;
        setState({slots: Object.freeze({...state.slots, [name]: element})});
    },

    /**
     * Restore the initial state. The hosting page calls it when the editor mounts and unmounts.
     * @returns {void}
     */
    reset: () => setState(initialState)
};

/**
 * Subscribe a component to the host UI state.
 * @returns {{hosted: boolean, hidden: string[], slots: Object<string, ?HTMLElement>}} state
 */
const useHostUi = () => useSyncExternalStore(hostUi.subscribe, hostUi.getState);

export {hostUi, useHostUi};
