import type { CSSProperties } from 'react';
import { expect, it } from 'vitest';

import { hostTextStyle } from '@/lib/designs/textStyle';
import type { TextStyle } from '@/lib/invitation/primitives';

it.each<[TextStyle | undefined, CSSProperties]>([
    [undefined, {}],
    [{}, {}],
    [{ font: 'Georgia' }, { fontFamily: 'Georgia' }],
    [{ size: 40 }, { fontSize: '40px' }],
    [{ color: '#123456' }, { color: '#123456' }],
    [{ align: 'right' }, { textAlign: 'right' }],
    [{ bold: true }, { fontWeight: 700 }],
    [{ bold: false }, { fontWeight: 400 }],
    [{ italic: true }, { fontStyle: 'italic' }],
    [{ italic: false }, { fontStyle: 'normal' }],
    [{ letterSpacing: 2 }, { letterSpacing: '2px' }],
    [{ letterSpacing: 0 }, { letterSpacing: '0px' }],
    [{ uppercase: true }, { textTransform: 'uppercase' }],
    [{ uppercase: false }, { textTransform: 'none' }],
    [{ lineHeight: 1.4 }, { lineHeight: 1.4 }],
    [{ marginTop: -8 }, { marginTop: '-8px' }],
    [{ marginTop: 0 }, { marginTop: '0px' }],
    [{ marginBottom: 12 }, { marginBottom: '12px' }],
    [{ marginBottom: 0 }, { marginBottom: '0px' }],
])('gives a text what the host chose, %j, and nothing else', (chosen, style) => {
    expect(hostTextStyle(chosen)).toEqual(style);
});
