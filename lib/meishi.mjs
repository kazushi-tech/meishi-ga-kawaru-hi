import { esc } from './html.mjs';
// 写真の名刺に載せる文字。from があれば前の肩書に線を引く。note は勤続の年数など
export const meishi = (c) => `<span class="m-org">${esc(c.org)}</span><span class="m-title">${c.from ? `<s>${esc(c.from)}</s>` : ''}${c.to ? `<b>${esc(c.to)}</b>` : ''}</span><span class="m-name">${esc(c.name)}</span>${c.note ? `<span class="m-note">${esc(c.note)}</span>` : ''}`;
