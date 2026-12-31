import type { LinkRequestsRepository } from '../application/ports/link-requests-repository.js';
import { LinkRequest } from '../domain/link-request.js';

const now = new Date('2026-12-31T12:00:00Z');

const newRequest = (id: string, code: string, address: string) =>
  LinkRequest.create({
    id,
    code,
    channel: 'telegram',
    address,
    senderName: 'Maria',
    now,
  });

export function describeLinkRequestsRepositoryContract(
  name: string,
  createRepository: () =>
    LinkRequestsRepository | Promise<LinkRequestsRepository>,
): void {
  describe(`Contrato de LinkRequestsRepository: ${name}`, () => {
    let repository: LinkRequestsRepository;

    beforeEach(async () => {
      repository = await createRepository();
    });

    it('persiste e recupera pelo código', async () => {
      await repository.save(newRequest('r1', 'AAA111', '1001'));

      const found = await repository.findByCode('AAA111');

      expect(found?.id).toBe('r1');
      expect(found?.channel).toBe('telegram');
      expect(found?.address).toBe('1001');
      expect(found?.senderName).toBe('Maria');
      expect(found?.expiresAt).toEqual(new Date('2026-12-31T12:15:00Z'));
    });

    it('devolve null para código desconhecido', async () => {
      expect(await repository.findByCode('ZZZ999')).toBeNull();
    });

    it('remove pelo id', async () => {
      await repository.save(newRequest('r1', 'AAA111', '1001'));

      await repository.deleteById('r1');

      expect(await repository.findByCode('AAA111')).toBeNull();
    });

    it('remove todos os pedidos de uma conta, preservando os das outras', async () => {
      await repository.save(newRequest('r1', 'AAA111', '1001'));
      await repository.save(newRequest('r2', 'BBB222', '1001'));
      await repository.save(newRequest('r3', 'CCC333', '2002'));

      await repository.deleteByAddress('telegram', '1001');

      expect(await repository.findByCode('AAA111')).toBeNull();
      expect(await repository.findByCode('BBB222')).toBeNull();
      expect((await repository.findByCode('CCC333'))?.id).toBe('r3');
    });
  });
}
