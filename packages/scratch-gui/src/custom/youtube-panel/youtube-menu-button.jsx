import PropTypes from 'prop-types';
import React from 'react';
import {defineMessages, useIntl} from 'react-intl';

import {useYouTubePanel, youtubePanel} from './panel-store.js';
import videoIcon from './icon--video.svg';

const messages = defineMessages({
    video: {
        id: 'custom.youtubePanel.menuButton',
        defaultMessage: 'Video',
        description: 'Menu bar button that opens or closes the floating YouTube video panel'
    }
});

const handleClick = () => youtubePanel.toggle();

/**
 * Menu bar button that opens and closes the YouTube panel. Styling comes from the menu bar so
 * the button matches its neighbours.
 * @param {object} props - component props
 * @param {string} props.className - class for the button
 * @param {string} props.iconClassName - class for the icon
 * @param {string} props.labelClassName - class for the text label
 * @returns {React.ReactElement} the button
 */
const YouTubeMenuButton = ({className, iconClassName, labelClassName}) => {
    const intl = useIntl();
    const {visible} = useYouTubePanel();
    return (
        <button
            aria-label={intl.formatMessage(messages.video)}
            aria-pressed={visible}
            className={className}
            type="button"
            onClick={handleClick}
        >
            <img
                alt=""
                className={iconClassName}
                draggable={false}
                src={videoIcon}
            />
            <span className={labelClassName}>{intl.formatMessage(messages.video)}</span>
        </button>
    );
};

YouTubeMenuButton.propTypes = {
    className: PropTypes.string,
    iconClassName: PropTypes.string,
    labelClassName: PropTypes.string
};

export default YouTubeMenuButton;
