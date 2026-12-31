import { InvalidNotificationText } from './errors.js';
import { NotificationText } from './notification-text.js';

describe('Notification Text', () => {
  it('should be able to trim the text', () => {
    expect(NotificationText.of('  Olá  ').value).toBe('Olá');
  });

  it('should be able to accept the maximum length', () => {
    const max = 'a'.repeat(NotificationText.MAX_LENGTH);
    expect(NotificationText.of(max).value).toHaveLength(4000);
  });

  it.each(['', '   ', 'a'.repeat(NotificationText.MAX_LENGTH + 1)])(
    'should not be able to accept an empty or too long text',
    (text) => {
      expect(() => NotificationText.of(text)).toThrow(InvalidNotificationText);
    },
  );
});
