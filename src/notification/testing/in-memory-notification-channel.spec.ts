import { InMemoryNotificationChannel } from './in-memory-notification-channel.js';
import { describeNotificationChannelContract } from './notification-channel.contract.js';

describeNotificationChannelContract('InMemoryNotificationChannel', () => {
  const channel = new InMemoryNotificationChannel();
  return {
    channel,
    simulate(mode) {
      if (mode === 'ok') channel.recover();
      else channel.failWith(`${mode}_failure`);
    },
  };
});
