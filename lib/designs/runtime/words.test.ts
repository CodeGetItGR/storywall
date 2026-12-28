import { expect, it } from 'vitest';

import { wordsOf } from '@/lib/designs/runtime/words';

it('has a wagon’s words and pictures, without what is only looked at or pressed', () => {
    const item = document.createElement('div');
    item.innerHTML = `<b>20:00</b> <p>
        Χορός </p><p><span class="dz_sr">Τούρτα</span><span aria-hidden="true">Τ</span></p><img alt="Κλόουν"><img alt="">
        <img alt="Ρόδα" aria-hidden="true"><button aria-label="Τίγρης"><img alt="Τίγρης"></button><div class="dz_part">Χάρτης</div>`;
    expect(wordsOf(item)).toBe('20:00, Χορός, Τούρτα, Κλόουν');
});
