import PropTypes from 'prop-types';
import React, {useCallback} from 'react';

import {hostUi, useHostUi} from './host-ui-store.js';

import styles from './host-ui.css';

/**
 * An empty place in the editor that the hosting page fills with its own controls. It renders
 * nothing unless a host has called `hostUi.configure()`. The editor never renders children into
 * the slot, so the host is free to manage what is inside it.
 * @param {object} props - component props
 * @param {string} props.name - the name the host finds the slot by
 * @returns {?React.ReactElement} the slot, or null when the editor is not hosted
 */
const HostSlot = ({name}) => {
    const {hosted} = useHostUi();
    const setElement = useCallback(element => hostUi.setSlotElement(name, element), [name]);
    return hosted ? (
        <div
            className={styles.slot}
            data-host-slot={name}
            ref={setElement}
        />
    ) : null;
};

HostSlot.propTypes = {
    name: PropTypes.string.isRequired
};

export default HostSlot;
