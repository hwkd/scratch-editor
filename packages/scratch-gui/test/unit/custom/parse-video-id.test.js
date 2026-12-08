import parseVideoId from '../../../src/custom/youtube-panel/parse-video-id.js';

describe('parseVideoId', () => {
    const id = 'dQw4w9WgXcQ';

    test.each([
        [id],
        [`  ${id}  `],
        [`https://www.youtube.com/watch?v=${id}`],
        [`https://www.youtube.com/watch?feature=share&v=${id}&t=42s`],
        [`https://m.youtube.com/watch?v=${id}`],
        [`youtube.com/watch?v=${id}`],
        [`https://youtu.be/${id}`],
        [`https://youtu.be/${id}?si=abc&t=10`],
        [`https://www.youtube.com/embed/${id}`],
        [`https://www.youtube-nocookie.com/embed/${id}?start=5`],
        [`https://www.youtube.com/shorts/${id}`],
        [`https://www.youtube.com/live/${id}`],
        [`HTTPS://WWW.YOUTUBE.COM/watch?v=${id}`]
    ])('finds the ID in %s', input => {
        expect(parseVideoId(input)).toBe(id);
    });

    test.each([
        [''],
        [null],
        ['not a video'],
        ['dQw4w9WgXc'], // 10 characters
        ['dQw4w9WgXcQQ'], // 12 characters
        [`https://vimeo.com/${id}`],
        [`https://youtube.com.evil.example/watch?v=${id}`],
        [`https://www.youtube.com/watch?v=${id}x`],
        ['https://www.youtube.com/watch'],
        ['https://www.youtube.com/channel/UC1234567890'],
        [`https://www.youtube.com/playlist?list=${id}`],
        ['javascript:alert(1)'] // eslint-disable-line no-script-url -- input the parser must reject
    ])('rejects %s', input => {
        expect(parseVideoId(input)).toBeNull();
    });
});
