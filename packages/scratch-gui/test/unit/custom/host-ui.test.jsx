import React from 'react';
import '@testing-library/jest-dom';
import {act, render} from '@testing-library/react';

import {HostSlot, hostUi} from '../../../src/custom/host-ui';

describe('host UI', () => {
    beforeEach(() => {
        act(() => hostUi.reset());
    });

    test('renders no slot and hides nothing until a host configures it', () => {
        const {container} = render(<HostSlot name="menu-start" />);
        expect(container).toBeEmptyDOMElement();
        expect(hostUi.hides('helpButtons')).toBe(false);
        expect(hostUi.getState().slots).toEqual({});
    });

    test('publishes a slot element for the host to fill once configured', () => {
        const {container} = render(<HostSlot name="menu-start" />);
        const onChange = jest.fn();
        const unsubscribe = hostUi.subscribe(onChange);

        act(() => hostUi.configure());

        const slot = container.querySelector('[data-host-slot="menu-start"]');
        expect(slot).toBeInTheDocument();
        expect(hostUi.getState().slots['menu-start']).toBe(slot);
        expect(onChange).toHaveBeenCalled();
        unsubscribe();
    });

    test('keeps what the host put in a slot when the editor re-renders', () => {
        act(() => hostUi.configure());
        const {rerender} = render(<HostSlot name="menu-end" />);
        const slot = hostUi.getState().slots['menu-end'];
        slot.appendChild(document.createElement('button'));

        rerender(<HostSlot name="menu-end" />);

        expect(hostUi.getState().slots['menu-end']).toBe(slot);
        expect(slot.querySelector('button')).toBeInTheDocument();
    });

    test('forgets a slot when it unmounts', () => {
        act(() => hostUi.configure());
        const {unmount} = render(<HostSlot name="menu-end" />);
        expect(hostUi.getState().slots['menu-end']).toBeInstanceOf(HTMLElement);

        unmount();

        expect(hostUi.getState().slots['menu-end']).toBeNull();
    });

    test('hides only the controls the host names', () => {
        act(() => hostUi.configure({hide: ['replaceProject']}));
        expect(hostUi.hides('replaceProject')).toBe(true);
        expect(hostUi.hides('helpButtons')).toBe(false);
    });
});
