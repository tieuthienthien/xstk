/* 50 avatar bé xinh mặc áo hoodie động vật, phong cách kawaii mềm mại, vẽ bằng mã. window.AVATARS[i] = { n, svg(size) } */
(function () {
  const INK = '#7a4a3a';
  function shade(hex, p) {
    const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const t = Math.abs(p), f = p < 0 ? 0 : 255;
    r = Math.round(r + (f - r) * t); g = Math.round(g + (f - g) * t); b = Math.round(b + (f - b) * t);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }
  const sk = c => `stroke="${shade(c, -0.2)}" stroke-width="1.2" stroke-linejoin="round" stroke-linecap="round"`;
  const el = (cx, cy, rx, ry, c, x = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${c}" ${sk(c)} ${x}/>`;
  const ci = (cx, cy, r, c) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}" ${sk(c)}/>`;
  const PK = '#ffc0cc';

  /* ---------- tai, sừng, phụ kiện (vẽ phía sau mũ) ---------- */
  const EAR = {
    round: (c, i) => ci(21, 25, 11.5, c) + ci(79, 25, 11.5, c) + ci(21, 25, 6.2, i) + ci(79, 25, 6.2, i),
    roundHi: (c, i) => ci(24, 20, 11, c) + ci(76, 20, 11, c) + ci(24, 20, 6, i) + ci(76, 20, 6, i),
    small: (c, i) => ci(18, 32, 8.5, c) + ci(82, 32, 8.5, c) + ci(18, 32, 4.4, i) + ci(82, 32, 4.4, i),
    tri: (c, i) => `<path d="M12 40 Q8 14 14 11 Q26 12 38 22Z" fill="${c}" ${sk(c)}/><path d="M88 40 Q92 14 86 11 Q74 12 62 22Z" fill="${c}" ${sk(c)}/><path d="M16 33 Q14 20 17 17 Q24 18 30 24Z" fill="${i}"/><path d="M84 33 Q86 20 83 17 Q76 18 70 24Z" fill="${i}"/>`,
    tall: (c, i) => `<path d="M12 42 Q8 8 15 4 Q28 8 40 22Z" fill="${c}" ${sk(c)}/><path d="M88 42 Q92 8 85 4 Q72 8 60 22Z" fill="${c}" ${sk(c)}/><path d="M16 32 Q14 16 17 11 Q24 14 31 24Z" fill="${i}"/><path d="M84 32 Q86 16 83 11 Q76 14 69 24Z" fill="${i}"/>`,
    long: (c, i) => `<ellipse cx="34" cy="14" rx="8.5" ry="19" fill="${c}" ${sk(c)} transform="rotate(-10 34 14)"/><ellipse cx="66" cy="14" rx="8.5" ry="19" fill="${c}" ${sk(c)} transform="rotate(10 66 14)"/><ellipse cx="34" cy="15" rx="4.2" ry="13" fill="${i}" transform="rotate(-10 34 15)"/><ellipse cx="66" cy="15" rx="4.2" ry="13" fill="${i}" transform="rotate(10 66 15)"/>`,
    floppy: (c) => `<ellipse cx="11" cy="46" rx="11" ry="21" fill="${c}" ${sk(c)} transform="rotate(12 11 46)"/><ellipse cx="89" cy="46" rx="11" ry="21" fill="${c}" ${sk(c)} transform="rotate(-12 89 46)"/>`,
    big: (c, i) => `<ellipse cx="9" cy="44" rx="15" ry="20" fill="${c}" ${sk(c)} transform="rotate(14 9 44)"/><ellipse cx="91" cy="44" rx="15" ry="20" fill="${c}" ${sk(c)} transform="rotate(-14 91 44)"/><ellipse cx="10" cy="45" rx="8" ry="12.5" fill="${i}" transform="rotate(14 10 45)"/><ellipse cx="90" cy="45" rx="8" ry="12.5" fill="${i}" transform="rotate(-14 90 45)"/>`,
    bat: (c, i) => `<path d="M10 44 Q2 8 12 3 Q30 8 42 24Z" fill="${c}" ${sk(c)}/><path d="M90 44 Q98 8 88 3 Q70 8 58 24Z" fill="${c}" ${sk(c)}/><path d="M15 34 Q10 16 14 10 Q26 14 34 26Z" fill="${i}"/><path d="M85 34 Q90 16 86 10 Q74 14 66 26Z" fill="${i}"/>`,
    tuft: (c) => `<path d="M16 34 Q8 10 18 6 Q32 12 40 24Z" fill="${c}" ${sk(c)}/><path d="M84 34 Q92 10 82 6 Q68 12 60 24Z" fill="${c}" ${sk(c)}/>`,
    side: (c, i) => `<ellipse cx="9" cy="36" rx="12" ry="7.5" fill="${c}" ${sk(c)} transform="rotate(-28 9 36)"/><ellipse cx="91" cy="36" rx="12" ry="7.5" fill="${c}" ${sk(c)} transform="rotate(28 91 36)"/><ellipse cx="10" cy="36.5" rx="6.5" ry="3.6" fill="${i}" transform="rotate(-28 10 36.5)"/><ellipse cx="90" cy="36.5" rx="6.5" ry="3.6" fill="${i}" transform="rotate(28 90 36.5)"/>`
  };

  /* ---------- biểu cảm khuôn mặt bé ---------- */
  const EY = 58.5, EX = 12;
  const iris = (x, y, rx = 5.4, ry = 6.5) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#ir)"/><circle cx="${x - 1.7}" cy="${y - 2.2}" r="2.2" fill="#fff"/><circle cx="${x + 1.8}" cy="${y + 2.5}" r="1.1" fill="#fff" opacity=".85"/>`;
  const brow = (x, y) => `<path d="M${x - 5} ${y - 10.2} q5 -3 10 0" stroke="#b07a5e" stroke-width="1.5" fill="none" stroke-linecap="round"/>`;
  const arcUp = (x, y) => `<path d="M${x - 5.5} ${y + 1} q5.5 -6.5 11 0" stroke="${INK}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
  const smile = (y = 71) => `<path d="M44.5 ${y} q5.5 5 11 0" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  const MOUTH_OPEN = `<path d="M43.5 69 Q50 70 56.5 69 Q55 78 50 78 Q45 78 43.5 69Z" fill="#c9584f"/><ellipse cx="50" cy="75.4" rx="3.6" ry="2.2" fill="#ff8fa0"/>`;
  const EXPR = [
    () => iris(50 - EX, EY) + iris(50 + EX, EY) + brow(50 - EX, EY) + brow(50 + EX, EY) + smile(),
    () => iris(50 - EX, EY) + iris(50 + EX, EY) + brow(50 - EX, EY) + brow(50 + EX, EY) + MOUTH_OPEN,
    () => iris(50 - EX, EY) + arcUp(50 + EX, EY) + brow(50 - EX, EY) + smile(),
    () => iris(50 - EX, EY) + iris(50 + EX, EY) + brow(50 - EX, EY) + brow(50 + EX, EY) + `<ellipse cx="50" cy="72" rx="2.6" ry="3" fill="#e8756f"/>`,
    () => iris(50 - EX, EY) + iris(50 + EX, EY) + brow(50 - EX, EY) + brow(50 + EX, EY) + smile(70) + `<ellipse cx="50" cy="74.6" rx="2.6" ry="3" fill="#ff8fa0"/>`,
    () => arcUp(50 - EX, EY) + arcUp(50 + EX, EY) + smile(),
    () => iris(50 - EX, EY, 5.8, 7) + iris(50 + EX, EY, 5.8, 7) + brow(50 - EX, EY - 1) + brow(50 + EX, EY - 1) + `<ellipse cx="50" cy="73" rx="2.8" ry="3.6" fill="#c9584f"/>`,
    () => iris(50 - EX, EY + 1, 5.2, 5.2) + iris(50 + EX, EY + 1, 5.2, 5.2) + `<path d="M${50 - EX - 6} ${EY - 3} h12 M${50 + EX - 6} ${EY - 3} h12" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>` + `<path d="M44 70.5 q6 5 12 -1" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>`,
    () => iris(50 - EX, EY) + iris(50 + EX, EY) + brow(50 - EX, EY) + brow(50 + EX, EY) + `<path d="M44 70 q3 3.4 6 0 q3 3.4 6 0" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>`,
    () => iris(50 - EX, EY) + iris(50 + EX, EY) + brow(50 - EX, EY) + brow(50 + EX, EY) + `<path d="M43 69.5 Q50 71 57 69.5 Q56 76 50 76 Q44 76 43 69.5Z" fill="#fff" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/><path d="M50 70.2 V75.4" stroke="${INK}" stroke-width="1.1"/>`
  ];

  /* mõm / mũi nhỏ trên trán mũ */
  const snout = (c, nose = '#8a5a45', w = 9.5, h = 6, y = 24) => `<ellipse cx="50" cy="${y}" rx="${w}" ry="${h}" fill="${c}" ${sk(c)}/><ellipse cx="50" cy="${y - 0.6}" rx="2.8" ry="1.9" fill="${nose}"/>`;
  const beak = (c, y = 24, w = 8) => `<path d="M${50 - w} ${y - 3} Q50 ${y - 8} ${50 + w} ${y - 3} Q${50 + w - 1} ${y + 6} 50 ${y + 7} Q${50 - w + 1} ${y + 6} ${50 - w} ${y - 3}Z" fill="${c}" ${sk(c)}/><path d="M${50 - w + 3} ${y + 0.5} h${2 * w - 6}" stroke="${shade(c, -0.3)}" stroke-width="1" stroke-linecap="round"/>`;

  const L = [];
  const add = (n, bg, h, o) => L.push({ n, bg, h, o: o || {} });

  /* 1-10 */
  add('Mèo cam', '#ffe9d2', '#ffbd66', { ears: ['tri', '#ffbd66', PK], pat: `<path d="M44 14 v9 M50 13 v10 M56 14 v9" stroke="#f08f3a" stroke-width="3" stroke-linecap="round"/>`, front: snout('#fff3e2', '#ff8fa3'), ex: 8 });
  add('Mèo xám', '#e4eaf9', '#b5bdd4', { ears: ['tri', '#b5bdd4', PK], front: snout('#f3f5fb', '#ff9fb4'), ex: 0 });
  add('Mèo đen', '#e8e0f6', '#6d6784', { ears: ['tri', '#6d6784', '#a89fc4'], front: snout('#9a93b3', '#ffb3c4'), ex: 7 });
  add('Chó vàng', '#fff0d1', '#f3c681', { ears: ['floppy', '#c98c4b'], front: snout('#fff4de', '#5c4a45'), ex: 1 });
  add('Chó đốm', '#eeeef6', '#fbfbff', { ears: ['floppy', '#4f4a68'], pat: `<circle cx="28" cy="34" r="6" fill="#4f4a68"/><circle cx="72" cy="38" r="5" fill="#4f4a68"/><circle cx="62" cy="20" r="3.6" fill="#4f4a68"/>`, front: snout('#f1f1f8', '#4f4a68'), ex: 4 });
  add('Gấu nâu', '#f7e6d6', '#b98558', { ears: ['round', '#b98558', '#f0c9a8'], front: snout('#f4dcc0', '#5c4036'), ex: 2 });
  add('Gấu trúc', '#e2f4ea', '#fafaff', { ears: ['round', '#4f4a68', '#4f4a68'], pat: `<ellipse cx="22" cy="46" rx="8" ry="12" fill="#4f4a68" transform="rotate(-18 22 46)"/><ellipse cx="78" cy="46" rx="8" ry="12" fill="#4f4a68" transform="rotate(18 78 46)"/>`, front: snout('#f3f3fa', '#4f4a68'), ex: 0 });
  add('Gấu Bắc cực', '#def0fb', '#e8f4ff', { ears: ['round', '#e8f4ff', '#c9e1f4'], front: snout('#f9fcff', '#3b4a6b'), ex: 5 });
  add('Thỏ trắng', '#fde6ee', '#fff6f9', { ears: ['long', '#fff6f9', PK], front: snout('#ffe9ef', '#ff9fb4', 7, 5), ex: 3 });
  add('Thỏ nâu', '#f4e8dc', '#d8b28b', { ears: ['long', '#d8b28b', PK], front: snout('#f7e7d3', '#e58a9c', 7, 5), ex: 0 });

  /* 11-20 */
  add('Cáo', '#ffe4d1', '#ff9a52', { ears: ['tall', '#ff9a52', '#4f4a68'], pat: `<path d="M9 52 Q18 40 26 56 Q16 62 9 60Z M91 52 Q82 40 74 56 Q84 62 91 60Z" fill="#fff4e8"/>`, front: snout('#fff1e0', '#4f4a68'), ex: 7 });
  add('Sói', '#e1e6f3', '#a8b0c6', { ears: ['tall', '#a8b0c6', '#d6dbe8'], pat: `<path d="M9 52 Q18 42 26 56 Q16 62 9 60Z M91 52 Q82 42 74 56 Q84 62 91 60Z" fill="#e9edf6"/>`, front: snout('#eef1f8', '#3b4a6b'), ex: 0 });
  add('Sư tử', '#ffeccc', '#ffcf7e', { back: `<g fill="#e08a3c" ${sk('#e08a3c')}>${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(k => `<circle cx="${(50 + 43 * Math.cos(k * Math.PI / 6)).toFixed(1)}" cy="${(52 + 40 * Math.sin(k * Math.PI / 6)).toFixed(1)}" r="9"/>`).join('')}</g>`, ears: ['round', '#ffcf7e', '#ffe9c2'], front: snout('#fff1d6', '#a85a2a'), ex: 1 });
  add('Hổ', '#ffe9d0', '#ffae5a', { ears: ['round', '#ffae5a', '#fff0dc'], pat: `<path d="M44 14 v10 M50 13 v11 M56 14 v10 M13 40 l8 3 M12 48 l8 1 M87 40 l-8 3 M88 48 l-8 1" stroke="#7c4a2a" stroke-width="3.2" stroke-linecap="round"/>`, front: snout('#fff4e6', '#ff8fa3'), ex: 9 });
  add('Heo', '#ffe0ea', '#ffb7ca', { ears: ['side', '#ffb7ca', '#ff8fae'], front: `<ellipse cx="50" cy="24" rx="10" ry="6.5" fill="#ff9ab5" ${sk('#ff9ab5')}/><ellipse cx="46" cy="24" rx="1.8" ry="2.6" fill="#c4577a"/><ellipse cx="54" cy="24" rx="1.8" ry="2.6" fill="#c4577a"/>`, ex: 0 });
  add('Bò sữa', '#e8f1e0', '#ffffff', { back: `<path d="M26 24 Q16 6 28 4 Q28 14 36 20Z M74 24 Q84 6 72 4 Q72 14 64 20Z" fill="#f4dfa6" ${sk('#f4dfa6')}/>`, ears: ['side', '#ffffff', PK], pat: `<circle cx="30" cy="30" r="7" fill="#4f4a68"/><circle cx="72" cy="36" r="6" fill="#4f4a68"/>`, front: `<ellipse cx="50" cy="24" rx="12" ry="6.8" fill="#ffb9c9" ${sk('#ffb9c9')}/><ellipse cx="45" cy="24" rx="1.8" ry="2.6" fill="#c4577a"/><ellipse cx="55" cy="24" rx="1.8" ry="2.6" fill="#c4577a"/>`, ex: 2 });
  add('Cừu', '#e8f1ff', '#ffffff', { back: `<g fill="#ffffff" ${sk('#ffffff')}>${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => `<circle cx="${(50 + 40 * Math.cos(Math.PI + k * Math.PI / 9)).toFixed(1)}" cy="${(46 + 36 * Math.sin(Math.PI + k * Math.PI / 9)).toFixed(1)}" r="11"/>`).join('')}</g>`, ears: ['side', '#6d6385', '#a99cc4'], front: `<g fill="#ffffff" ${sk('#ffffff')}><circle cx="38" cy="22" r="8"/><circle cx="50" cy="19" r="9"/><circle cx="62" cy="22" r="8"/></g>`, ex: 5 });
  add('Ếch', '#e0f6dc', '#8fdc6a', { back: `<circle cx="32" cy="15" r="13" fill="#8fdc6a" ${sk('#8fdc6a')}/><circle cx="68" cy="15" r="13" fill="#8fdc6a" ${sk('#8fdc6a')}/>`, front: `<circle cx="32" cy="16" r="9.5" fill="#fff"/><circle cx="68" cy="16" r="9.5" fill="#fff"/><ellipse cx="32" cy="17" rx="5.4" ry="6.2" fill="url(#ir)"/><ellipse cx="68" cy="17" rx="5.4" ry="6.2" fill="url(#ir)"/><circle cx="30.4" cy="14.6" r="2" fill="#fff"/><circle cx="66.4" cy="14.6" r="2" fill="#fff"/>`, ex: 1 });
  add('Khỉ', '#f7e7d3', '#a8754b', { ears: ['round', '#a8754b', '#f0cfaa'], front: `<path d="M50 29 C40 20 34 18 36 26 C38 32 44 32 50 29 C56 32 62 32 64 26 C66 18 60 20 50 29Z" fill="#f4d6b4" ${sk('#f4d6b4')}/>`, ex: 4 });
  add('Koala', '#e3e8f1', '#b0b9c9', { ears: ['round', '#b0b9c9', '#f6f8fc'], front: `<ellipse cx="50" cy="24" rx="7.2" ry="8.6" fill="#4a4a62"/><ellipse cx="47.6" cy="20.6" rx="2" ry="1.4" fill="#fff" opacity=".6"/>`, ex: 5 });

  /* 21-30 */
  add('Chuột', '#efe6f5', '#cfccdc', { ears: ['round', '#cfccdc', PK], front: snout('#ffd8e2', '#ff8fa8', 6, 4.6), ex: 0 });
  add('Hamster', '#fff0da', '#f6d7a7', { ears: ['small', '#e9b878', PK], pat: `<path d="M30 20 Q50 8 70 20 Q60 34 50 30 Q40 34 30 20Z" fill="#dc9a5c"/>`, front: snout('#fff7e8', '#e58a9c', 6, 4.6, 27), ex: 1 });
  add('Cú mèo', '#ebe3f6', '#b58a63', { ears: ['tuft', '#b58a63'], pat: `<path d="M20 22 q4 6 8 0 q4 6 8 0 q4 6 8 0 q4 6 8 0 q4 6 8 0 q4 6 8 0 q4 6 8 0" stroke="#946a47" stroke-width="2" fill="none" stroke-linecap="round"/>`, front: beak('#ffb347', 27, 7), ex: 6 });
  add('Chim cánh cụt', '#dcf0fa', '#4a5578', { pat: `<path d="M50 30 C34 24 30 12 42 14 Q50 18 58 14 C70 12 66 24 50 30Z" fill="#fff"/>`, front: beak('#ffb347', 20, 6), ex: 0 });
  add('Gà con', '#fff6c9', '#ffe36e', { back: `<path d="M38 20 Q36 6 43 10 Q44 0 50 8 Q56 0 57 10 Q64 6 62 20Z" fill="#ff6f7c" ${sk('#ff6f7c')}/>`, front: beak('#ffa63d', 24, 6.5), ex: 1 });
  add('Vịt', '#e1f4ff', '#ffe880', { back: `<path d="M44 16 Q50 6 56 16Z" fill="#ffe880" ${sk('#ffe880')}/>`, front: `<ellipse cx="50" cy="25" rx="11" ry="5.8" fill="#ffae45" ${sk('#ffae45')}/><path d="M42 25 h16" stroke="#d98a1f" stroke-width="1.1" stroke-linecap="round"/>`, ex: 2 });
  add('Voi', '#e7edf5', '#a9bfdc', { ears: ['big', '#a9bfdc', '#d7e3f3'], front: `<ellipse cx="50" cy="24" rx="5" ry="3.8" fill="#8a5a45"/><ellipse cx="49" cy="23" rx="1.6" ry="1" fill="#fff" opacity=".6"/>`, ex: 3 });
  add('Hươu cao cổ', '#fff2d0', '#ffd986', { back: `<g stroke="#c58b4a" stroke-width="3.4" stroke-linecap="round"><path d="M36 18 L33 6"/><path d="M64 18 L67 6"/></g><circle cx="33" cy="5" r="4" fill="#c58b4a"/><circle cx="67" cy="5" r="4" fill="#c58b4a"/>`, ears: ['side', '#ffd986', PK], pat: `<circle cx="28" cy="32" r="5" fill="#d99a58"/><circle cx="70" cy="30" r="5.5" fill="#d99a58"/><circle cx="50" cy="19" r="4" fill="#d99a58"/><circle cx="14" cy="52" r="4" fill="#d99a58"/><circle cx="86" cy="54" r="4" fill="#d99a58"/>`, front: snout('#fff1cf', '#8a5a30', 8, 5.4, 25), ex: 0 });
  add('Ngựa vằn', '#eceaf6', '#ffffff', { back: `<path d="M42 14 Q50 0 58 14Z" fill="#4f4a68" ${sk('#4f4a68')}/>`, ears: ['tri', '#ffffff', '#4f4a68'], pat: `<path d="M44 14 v10 M56 14 v10 M13 40 l9 3 M12 48 l9 1 M87 40 l-9 3 M88 48 l-9 1 M30 20 l3 8 M70 20 l-3 8" stroke="#4f4a68" stroke-width="3" stroke-linecap="round"/>`, front: snout('#5a5470', '#ffc2cf', 9, 5.6, 25), ex: 7 });
  add('Hà mã', '#e9e3f6', '#bcaadc', { ears: ['small', '#bcaadc', PK], front: `<ellipse cx="50" cy="24" rx="14" ry="7.4" fill="#d3c5ec" ${sk('#d3c5ec')}/><ellipse cx="44" cy="23" rx="2.2" ry="2.8" fill="#6d5b94"/><ellipse cx="56" cy="23" rx="2.2" ry="2.8" fill="#6d5b94"/>`, ex: 5 });

  /* 31-40 */
  add('Gấu mèo', '#e8edf0', '#b3bbc4', { ears: ['round', '#b3bbc4', '#5f6672'], pat: `<path d="M10 40 Q50 22 90 40 L88 50 Q50 34 12 50Z" fill="#59606e"/>`, front: snout('#f3f5f7', '#3b4250'), ex: 7 });
  add('Hươu', '#f6ebda', '#d9a971', { back: `<g stroke="#a67842" stroke-width="3.4" fill="none" stroke-linecap="round"><path d="M32 22 L26 6 M29 14 L19 10 M26 6 L30 -1"/><path d="M68 22 L74 6 M71 14 L81 10 M74 6 L70 -1"/></g>`, ears: ['side', '#d9a971', PK], pat: `<circle cx="30" cy="30" r="2.6" fill="#fff3e0"/><circle cx="70" cy="32" r="2.6" fill="#fff3e0"/><circle cx="40" cy="18" r="2.4" fill="#fff3e0"/><circle cx="62" cy="18" r="2.4" fill="#fff3e0"/>`, front: snout('#f7e4c8', '#6a4630'), ex: 0 });
  add('Ngựa', '#f4e5d9', '#c98e5c', { back: `<path d="M34 16 Q50 -2 66 16 L62 32 Q50 20 38 32Z" fill="#6a4630" ${sk('#6a4630')}/>`, ears: ['tri', '#c98e5c', '#8a5a36'], front: snout('#e8bd92', '#6a4630', 8, 5.4, 25), ex: 1 });
  add('Kỳ lân', '#f6e7fb', '#fffaff', { back: `<path d="M30 18 Q18 28 20 52 Q26 36 36 26Z M70 18 Q82 28 80 52 Q74 36 64 26Z" fill="#c9a7f5" ${sk('#c9a7f5')}/>`, ears: ['tri', '#fffaff', PK], front: `<path d="M50 -2 L57 22 L43 22Z" fill="#ffd96a" ${sk('#ffd96a')}/><path d="M45.5 16 l9 -3 M47 9 l6 -2" stroke="#fff3b0" stroke-width="1.4"/><path d="M26 18 l1.3 3 3.2 .4 -2.4 2.1 .7 3.2 -2.8 -1.6 -2.8 1.6 .7 -3.2 -2.4 -2.1 3.2 -.4Z" fill="#ffd96a"/>`, ex: 5 });
  add('Dơi', '#e4def2', '#6d6290', { ears: ['bat', '#6d6290', '#c8b6f0'], pat: `<path d="M50 14 v8" stroke="#4d4470" stroke-width="3" stroke-linecap="round"/>`, front: snout('#8d82ad', '#2f2848', 7, 4.6), ex: 1 });
  add('Nhím', '#f2e7d9', '#e8c9a0', { back: `<g fill="#8a6a50" ${sk('#8a6a50')}><path d="M6 50 L-2 34 L16 38Z M12 30 L8 14 L26 24Z M26 18 L26 2 L40 14Z M44 12 L50 -4 L58 12Z M60 14 L74 2 L74 18Z M74 24 L92 14 L88 30Z M84 38 L102 34 L94 50Z"/></g>`, pat: `<path d="M12 30 Q50 6 88 30 Q70 14 50 12 Q30 14 12 30Z" fill="#8a6a50"/>`, front: snout('#fff1dc', '#4f3a30', 7, 5, 26), ex: 0 });
  add('Sóc', '#ffe9d4', '#d9824a', { back: `<path d="M84 70 Q112 60 100 22 Q84 28 84 50Z" fill="#b9622f" ${sk('#b9622f')}/>`, ears: ['tuft', '#d9824a'], front: snout('#fff0e0', '#5c4036', 8, 5.4, 25), ex: 4 });
  add('Rái cá', '#e8f0f2', '#a07a5c', { ears: ['small', '#a07a5c', '#d9b898'], front: snout('#f2dfc9', '#4f3a30'), ex: 2 });
  add('Hải cẩu', '#e3eef8', '#aab9cd', { front: snout('#e1e9f3', '#3b4a6b', 10, 6) + `<path d="M30 28 l-8 -2 M30 31 l-8 2 M70 28 l8 -2 M70 31 l8 2" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>`, ex: 0 });

  /* 41-50 */
  add('Cá voi', '#dff1fb', '#7ab8f0', { back: `<path d="M50 14 Q42 2 34 6 M50 14 Q58 2 66 6 M50 14 V0" stroke="#8fd3f4" stroke-width="3.4" fill="none" stroke-linecap="round"/>`, pat: `<path d="M12 56 Q50 74 88 56 L88 90 L12 90Z" fill="#e8f6ff" opacity=".0"/>`, front: snout('#e8f6ff', '#3b4a6b', 8, 5, 25), ex: 1 });
  add('Bạch tuộc', '#f3e3f6', '#c49af0', { back: `<g fill="#c49af0" ${sk('#c49af0')}><path d="M14 70 Q2 84 12 96 Q18 88 24 78Z"/><path d="M30 80 Q24 98 36 100 Q38 90 40 82Z"/><path d="M70 80 Q76 98 64 100 Q62 90 60 82Z"/><path d="M86 70 Q98 84 88 96 Q82 88 76 78Z"/></g>`, pat: `<circle cx="30" cy="26" r="3.4" fill="#e1caf9"/><circle cx="70" cy="28" r="3" fill="#e1caf9"/><circle cx="50" cy="18" r="3" fill="#e1caf9"/>`, ex: 6 });
  add('Rùa', '#e1f3e3', '#7ec88b', { pat: `<path d="M10 34 L24 24 L40 30 L50 18 L60 30 L76 24 L90 34 M24 24 V12 M76 24 V12 M50 18 V6" stroke="#4f9a5e" stroke-width="2" fill="none" stroke-linejoin="round"/>`, front: snout('#b6e6a2', '#4f9a5e', 8, 5.4, 25), ex: 0 });
  add('Cá sấu', '#e0f4dd', '#7ed39a', { back: `<circle cx="32" cy="16" r="10" fill="#7ed39a" ${sk('#7ed39a')}/><circle cx="68" cy="16" r="10" fill="#7ed39a" ${sk('#7ed39a')}/>`, pat: `<path d="M16 36 l4 6 l4 -6 M28 30 l4 6 l4 -6 M60 30 l4 6 l4 -6 M72 36 l4 6 l4 -6" stroke="#4aa86a" stroke-width="2.2" fill="none" stroke-linejoin="round"/>`, front: `<circle cx="32" cy="16" r="6.5" fill="#fff"/><circle cx="68" cy="16" r="6.5" fill="#fff"/><ellipse cx="32" cy="17" rx="3.6" ry="4.2" fill="url(#ir)"/><ellipse cx="68" cy="17" rx="3.6" ry="4.2" fill="url(#ir)"/><circle cx="31" cy="15.4" r="1.3" fill="#fff"/><circle cx="67" cy="15.4" r="1.3" fill="#fff"/>`, ex: 9 });
  add('Cá mập', '#dcebf8', '#8aa3c8', { back: `<path d="M50 -4 L64 22 L36 22Z" fill="#8aa3c8" ${sk('#8aa3c8')}/>`, pat: `<path d="M12 56 Q20 36 36 40" stroke="#7188ae" stroke-width="0"/>`, front: snout('#f0f5fb', '#3b4a6b', 8, 5, 26), ex: 9 });
  add('Cá heo', '#d9f0fb', '#8fcff0', { back: `<path d="M48 16 Q50 0 64 2 Q54 8 54 16Z" fill="#8fcff0" ${sk('#8fcff0')}/>`, front: `<ellipse cx="50" cy="25" rx="9" ry="5.4" fill="#bfe5f7" ${sk('#bfe5f7')}/><circle cx="50" cy="23" r="1.6" fill="#3b4a6b"/>`, ex: 3 });
  add('Ong', '#fff4c4', '#ffd84a', { back: `<ellipse cx="14" cy="20" rx="12" ry="7" fill="#e6f6ff" stroke="#9bd2ee" stroke-width="1.4" transform="rotate(-35 14 20)"/><ellipse cx="86" cy="20" rx="12" ry="7" fill="#e6f6ff" stroke="#9bd2ee" stroke-width="1.4" transform="rotate(35 86 20)"/><g stroke="#7a4a2a" stroke-width="2.4" fill="none" stroke-linecap="round"><path d="M40 16 Q34 4 26 4"/><path d="M60 16 Q66 4 74 4"/></g><circle cx="26" cy="4" r="3" fill="#7a4a2a"/><circle cx="74" cy="4" r="3" fill="#7a4a2a"/>`, pat: `<path d="M8 28 Q50 14 92 28 L92 35 Q50 21 8 35Z M7 46 Q50 32 93 46 L92 53 Q50 39 8 53Z" fill="#7a4a2a" opacity=".85"/>`, ex: 6 });
  add('Bọ rùa', '#ffe3e3', '#ff7a7a', { back: `<g stroke="#4f4a68" stroke-width="2.4" fill="none" stroke-linecap="round"><path d="M40 16 Q34 4 26 4"/><path d="M60 16 Q66 4 74 4"/></g><circle cx="26" cy="4" r="3" fill="#4f4a68"/><circle cx="74" cy="4" r="3" fill="#4f4a68"/>`, pat: `<path d="M50 12 V34" stroke="#5b3a3a" stroke-width="2.2"/><circle cx="30" cy="26" r="5.5" fill="#4f4a68"/><circle cx="70" cy="26" r="5.5" fill="#4f4a68"/><circle cx="14" cy="46" r="4.4" fill="#4f4a68"/><circle cx="86" cy="46" r="4.4" fill="#4f4a68"/>`, ex: 0 });
  add('Vẹt', '#e3f5e0', '#79d68a', { back: `<path d="M40 18 Q36 2 46 -2 Q44 10 50 14 Q54 2 64 0 Q58 10 62 18Z" fill="#ff7a8a" ${sk('#ff7a8a')}/>`, front: beak('#ffc84a', 25, 6.5), ex: 4 });
  add('Hồng hạc', '#ffe3ec', '#ffa8c2', { back: `<path d="M42 16 Q50 2 58 16Z" fill="#ffa8c2" ${sk('#ffa8c2')}/>`, front: `<path d="M41 22 Q50 18 59 22 Q59 32 52 36 Q54 28 48 26 Q43 26 41 22Z" fill="#fff0d6" stroke="#e58aa5" stroke-width="1.2" stroke-linejoin="round"/><path d="M52 36 Q55 31 55 28 Q54 31 48 28Z" fill="#4f4a68"/>`, ex: 5 });
  add('Lười', '#efe7da', '#cdb597', { ears: ['small', '#cdb597', '#e9d9c0'], pat: `<path d="M12 42 Q22 30 30 42 Q28 56 20 56 Q10 54 12 42Z M88 42 Q78 30 70 42 Q72 56 80 56 Q90 54 88 42Z" fill="#8a7358"/>`, front: snout('#f1e6d3', '#5a4636', 8, 5.4, 25), ex: 7 });

  function build(a, i) {
    const o = a.o, h = a.h;
    const hl = shade(h, 0.3), hd = shade(h, -0.14), rim = shade(h, -0.22);
    return `<defs>
      <clipPath id="av-c${i}"><circle cx="50" cy="50" r="50"/></clipPath>
      <clipPath id="av-h${i}"><ellipse cx="50" cy="50" rx="41" ry="37"/></clipPath>
      <linearGradient id="av-g${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hl}"/><stop offset=".55" stop-color="${h}"/><stop offset="1" stop-color="${hd}"/></linearGradient>
      <radialGradient id="av-b${i}" cx=".5" cy=".35" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset="1" stop-color="${shade(a.bg, -0.07)}"/></radialGradient>
      <radialGradient id="av-s${i}" cx=".42" cy=".3" r=".8"><stop offset="0" stop-color="#ffeed2"/><stop offset=".7" stop-color="#ffdcb4"/><stop offset="1" stop-color="#f7c498"/></radialGradient>
      <linearGradient id="ir" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a2f22"/><stop offset="1" stop-color="#8f5a3e"/></linearGradient>
    </defs>
    <g clip-path="url(#av-c${i})"><rect width="100" height="100" fill="url(#av-b${i})"/><g transform="translate(8 9) scale(.84)">
    ${o.back || ''}${o.ears ? EAR[o.ears[0]](o.ears[1], o.ears[2]) : ''}
    <ellipse cx="50" cy="50" rx="41" ry="37" fill="url(#av-g${i})" ${sk(h)}/>
    <g clip-path="url(#av-h${i})">${o.pat || ''}<ellipse cx="33" cy="22" rx="16" ry="6.5" fill="#fff" opacity=".3" transform="rotate(-22 33 22)"/></g>
    <ellipse cx="50" cy="58.5" rx="33" ry="29.5" fill="${rim}"/>
    <ellipse cx="50" cy="58.5" rx="31" ry="28" fill="url(#av-s${i})"/>
    <ellipse cx="50" cy="83" rx="17" ry="3.6" fill="#f0b588" opacity=".45"/>
    ${o.front || ''}
    <ellipse cx="31" cy="68" rx="5.6" ry="3.6" fill="#ff9aa8" opacity=".6"/><ellipse cx="69" cy="68" rx="5.6" ry="3.6" fill="#ff9aa8" opacity=".6"/>
    ${EXPR[o.ex || 0]()}
    </g></g>`;
  }
  window.AVATARS = L.map((a, i) => ({
    n: a.n,
    svg(size) {
      size = size || 64;
      return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${a.n}">${build(a, i)}</svg>`;
    }
  }));
})();
