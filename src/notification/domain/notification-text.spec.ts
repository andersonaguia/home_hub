import { InvalidNotificationText } from './errors.js';
import { NotificationText } from './notification-text.js';

describe('NotificationText', () => {
  it('remove espaços das pontas', () => {
    expect(NotificationText.of('  Olá  ').value).toBe('Olá');
  });

  it('aceita o tamanho máximo', () => {
    const max = 'a'.repeat(NotificationText.MAX_LENGTH);
    expect(NotificationText.of(max).value).toHaveLength(4000);
  });

  it.each(['', '   ', 'a'.repeat(NotificationText.MAX_LENGTH + 1)])(
    'rejeita texto vazio ou longo demais',
    (text) => {
      expect(() => NotificationText.of(text)).toThrow(InvalidNotificationText);
    },
  );
});
