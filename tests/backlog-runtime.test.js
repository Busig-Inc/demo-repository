import { expect, it, vi } from 'vitest';
import { createEndpointPublisher } from '../backlog/publisher.mjs';

it('после смены туннеля во время публикации публикует новый адрес и не объявляет старый готовым', async () => {
  let candidate = 'old', release;
  const ready = vi.fn(), publish = vi.fn(async value => { if (value === 'old') await new Promise(resolve => { release = resolve; }); return true; });
  const tick = createEndpointPublisher({ current: () => candidate, publish, ready });
  const first = tick(); await Promise.resolve();
  expect(publish).toHaveBeenCalledWith('old'); candidate = 'new'; release(); await first;
  expect(ready).not.toHaveBeenCalled(); await tick(); expect(publish).toHaveBeenLastCalledWith('new'); expect(ready).toHaveBeenCalledWith('new');
  await tick(); expect(publish).toHaveBeenCalledTimes(2);
});
it('повторяет неудавшуюся публикацию, не выполняя две одновременно', async () => {
  let release;
  const publish = vi.fn(async () => { await new Promise(resolve => { release = resolve; }); return false; });
  const tick = createEndpointPublisher({ current: () => 'url', publish, ready: vi.fn() });
  const first = tick(); await Promise.resolve(); await tick(); expect(publish).toHaveBeenCalledTimes(1); release(); await first;
  const retry = tick(); await Promise.resolve(); expect(publish).toHaveBeenCalledTimes(2); release(); await retry;
});
