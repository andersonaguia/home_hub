import { ValueObject } from '../../shared/domain/index.js';
import { InvalidNotificationText } from './errors.js';

export class NotificationText extends ValueObject<{ value: string }> {
  static readonly MAX_LENGTH = 4000;

  static of(raw: string): NotificationText {
    const value = raw.trim();
    if (value.length === 0 || value.length > NotificationText.MAX_LENGTH) {
      throw new InvalidNotificationText(NotificationText.MAX_LENGTH);
    }
    return new NotificationText({ value });
  }

  get value(): string {
    return this.props.value;
  }
}
