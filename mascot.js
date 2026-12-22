// mascot.js
// EcoBuddy the sprout, drawn as vector parts from the designer's artwork, so he stays sharp and can move and turn.
//   mascot({pose, view, wear})     returns Buddy as SVG
//   setPose(svg, {pose, view})     changes a Buddy already on the page
// Views: left (three-quarter), right, front, side (faces left), side-right, back
// Poses: hello, stand, cheer, dance, think, point, sleep, talk, listen, oops, walk (walk is drawn for the side views)
// Outfits: every item belongs to one spot (neck, back, head...). A spot holds one item, so a new one replaces the old one.
// See every view, pose and outfit together: mascot-sheet.html
(() => {
  const O = '#0b4f18', B = '#5b3603', G = '#d4f57a', SH = '#b8e85a', HI = '#f4ffce', FAR = '#c6ec6c', FARSH = '#a9da50'
  const lines = (color, width, body) => `<g stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round">${body}</g>`
  const mirror = body => `<g transform="matrix(-1 0 0 1 800 0)">${body}</g>`
  const both = body => body + mirror(body)

  // ---------- Shapes, one set per view (left = the designer's three-quarter view) ----------
  const SPREAD = 'M462 358C482 338 490 312 484 290C470 258 420 266 375 252C310 232 283 165 266 80C330 38 445 45 496 125C526 175 528 225 516 268C545 205 590 160 650 142C735 117 840 160 878 216C850 232 845 250 815 278C760 325 690 322 630 308C580 296 530 290 522 318C517 338 522 350 532 362Z'
  const PAIR = 'M380 362C390 340 392 316 384 296C330 302 262 288 212 242C174 206 150 158 138 102C200 80 288 88 342 140C380 176 396 226 400 274C404 226 420 176 458 140C512 88 600 80 662 102C650 158 626 206 588 242C538 288 470 302 416 296C408 316 410 340 420 362Z'
  const FRONTBODY = 'M310 655C240 690 194 830 200 930C202 960 206 975 206 992C176 1005 168 1032 186 1050C214 1072 290 1070 318 1052C334 1038 334 1008 340 986C366 994 434 994 460 986C466 1008 466 1038 482 1052C510 1070 586 1072 614 1050C632 1032 624 1005 594 992C594 975 598 960 600 930C606 830 560 690 490 655Z'
  const FRONTHEAD = 'M400 335C532 335 642 420 642 535C642 645 532 697 400 697C268 697 158 645 158 535C158 420 268 335 400 335Z'
  const SHAPES = {
    left: {head:'M183 505C183 400 290 335 410 335C560 335 672 450 672 552C672 640 570 697 440 697C300 697 183 620 183 505Z', headLight:[382,498,240,186,8], rim:'M200 560C176 450 280 352 430 350', spot:[336,374], stem:495, leaf:SPREAD,
      body:'M285 655C196 690 142 835 160 925C166 955 168 975 168 990C140 1005 132 1030 150 1048C180 1070 260 1066 286 1052C302 1040 300 1005 308 985C335 992 370 992 398 986C410 1010 418 1035 436 1052C470 1075 540 1072 562 1050C582 1025 562 1000 548 985C556 900 606 770 560 700Q540 670 500 655Z', bodyLight:'M120 640H540C566 780 520 900 508 1010Q500 1050 440 1040L400 985H300L262 1042Q190 1052 140 1030Z', bodyRim:'M178 800C164 866 172 910 178 944M160 1022Q168 1004 190 1002', mid:365},
    front: {head:FRONTHEAD, headLight:[376,496,240,190,0], rim:'M178 590C150 460 250 352 400 350', spot:[290,382], stem:400, leaf:PAIR,
      body:FRONTBODY, bodyLight:'M150 640H548C586 780 560 900 552 1000Q560 1050 500 1046L452 985H340L300 1046Q220 1056 170 1034Z', bodyRim:'M222 810C214 860 214 900 218 940M196 1024Q204 1006 226 1004', mid:400},
    side: {head:'M390 335C512 335 612 430 612 540C612 650 510 697 385 697C262 697 172 640 172 525C172 415 270 335 390 335Z', headLight:[360,496,224,188,0], rim:'M192 580C166 460 250 352 390 350', spot:[290,382], stem:408,
      leaf:'M384 360C398 338 398 314 386 292C336 292 258 262 230 190C218 158 222 130 236 106C304 104 392 152 410 262C430 190 490 140 568 138C592 192 540 300 428 302C416 318 420 342 434 362Z',
      body:'M330 655C258 700 226 830 248 920C266 985 330 1002 388 1002C460 1002 510 982 522 920C536 830 510 700 460 655Z', bodyLight:'M200 640H470C500 740 500 860 470 960Q430 990 380 990H220Z', bodyRim:'M264 800C254 850 256 890 266 930', mid:385},
    back: {head:FRONTHEAD, headLight:[376,496,240,190,0], rim:'M178 590C150 460 250 352 400 350', spot:[290,382], stem:400, leaf:PAIR, body:FRONTBODY, bodyLight:'M150 640H548C586 780 560 900 552 1000Q560 1050 500 1046L452 985H340L300 1046Q220 1056 170 1034Z', bodyRim:'M222 810C214 860 214 900 218 940M196 1024Q204 1006 226 1004', mid:400}
  }
  // Arms. Wide at the shoulder, narrow at the wrist, mitten hand. Open at the shoulder, so there is no line where the arm meets the body.
  const ARMS = {
    wave: ['M240 770L165 712C112 660 66 596 52 540C44 504 62 476 94 473C108 472 118 478 124 488C138 474 158 486 164 506C170 530 184 556 206 590L270 680Z', 'M124 490Q119 506 128 522', [106,520]],
    down: ['M250 700C178 712 114 762 94 832C80 878 90 914 118 922C142 928 160 914 166 894C178 886 182 870 176 856L250 800Z', 'M166 894Q158 884 160 872', [122,884]],
    point: ['M250 690C180 690 136 684 106 668C98 640 74 634 64 650C58 662 60 670 64 676L0 660C-24 656-32 688-10 696L34 708C30 730 48 748 72 746C90 760 110 754 120 746C152 772 190 790 250 800Z', 'M36 708Q56 706 66 692M72 746Q78 734 74 724', [80,704]],
    hold: ['M507 768C520 752 534 744 550 740C576 750 602 778 597 810C592 848 560 868 522 864C508 864 496 860 488 852C470 858 452 850 446 836C430 830 426 808 438 798C436 776 456 758 480 758C492 757 502 762 507 768Z', 'M507 767Q523 770 536 781', [496,808]],
    rest: ['M520 794C536 814 540 834 534 858C520 862 518 884 532 892C534 916 556 930 582 926C614 922 628 896 626 862C626 816 604 772 572 742', 'M533 890Q542 882 541 870', [580,886]],
    raise: ['M566 820C640 794 712 724 764 610C798 578 804 526 776 500C752 482 720 490 708 514C690 504 668 514 668 534C668 552 682 562 692 574C668 640 622 684 536 690', 'M708 514Q712 528 706 542', [740,536]],
    chin: ['M574 740C622 780 642 838 614 870C592 894 558 886 534 862C502 832 478 794 456 756C434 752 420 728 434 708C430 686 448 666 470 670C494 654 522 666 526 692C532 720 542 744 556 766', 'M458 754Q474 756 486 748M434 708Q448 704 456 712', [474,712]],
    swing: ['M350 746C344 790 346 826 350 850C334 852 330 874 344 882C346 912 372 926 398 922C428 918 442 892 442 860C444 820 440 780 430 746', 'M345 882Q356 876 356 864', [396,882]]
  }
  const LEG = 'M326 938C330 972 330 992 326 1010C296 1014 274 1032 284 1050C296 1071 398 1071 412 1050C422 1028 424 984 424 938'

  const clips = Object.entries({...Object.fromEntries(Object.entries(ARMS).map(([k,a])=>['A'+k,a[0]])), leg:LEG, ...Object.fromEntries(Object.entries(SHAPES).flatMap(([k,s])=>[['H'+k,s.head],['B'+k,s.body],['L'+k,s.leaf]])),
    mouth:'M312 520Q358 548 402 534Q409 538 406 552Q390 620 346 620Q304 612 307 534Q308 521 312 520Z', mouthside:'M184 562Q214 580 248 566Q246 624 214 628Q192 612 184 562Z'})
  const defs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${clips.map(([k,d])=>`<clipPath id="mc${k}"><path d="${d}"/></clipPath>`).join('')}
    <linearGradient id="mcSky" x2="0" y2="1"><stop stop-color="#c4f7f1"/><stop offset="1" stop-color="#e4fffa"/></linearGradient>
    <linearGradient id="mcGrass" x2="0" y2="1"><stop stop-color="#a9e24d"/><stop offset="1" stop-color="#7fce38"/></linearGradient></defs></svg>`

  // Light always comes from the top left, also on a mirrored limb.
  const limb = (id, d, tick, far, flip) => { const s = flip ? -1 : 1
    return `<path d="${d}" fill="${far?FARSH:SH}"/><g clip-path="url(#mc${id})"><path d="${d}" fill="${far?FAR:G}" transform="translate(${-11*s} -9)"/><path d="${d}" fill="none" stroke="${HI}" stroke-width="8" opacity="${far?.6:.9}" transform="translate(${10*s} 10)"/></g><path d="${d}" fill="none" stroke="${O}" stroke-width="15" stroke-linejoin="round" stroke-linecap="round"/>${tick?`<path d="${tick}" fill="none" stroke="${O}" stroke-width="9" stroke-linecap="round"/>`:''}` }
  const arm = (name, o={}) => limb('A'+name, ARMS[name][0], ARMS[name][1], o.far, o.flip)

  // Each leaf pair: shaded underside, veins, light edge, shiny spots.
  const QUARTERLEAF = ['M270 110C300 215 350 236 400 244C450 250 475 262 486 300C470 200 400 150 270 110ZM524 300C610 212 710 202 890 212V340H524Z', 'M322 98C420 130 478 200 494 330M512 300C565 228 650 196 778 204', 'M284 92C335 58 432 62 478 122M562 224C605 176 665 152 742 150', '<ellipse cx="345" cy="82" rx="31" ry="13" fill="#effcb0"/><ellipse cx="664" cy="174" rx="32" ry="14" fill="#effcb0" transform="rotate(-14 664 174)"/>']
  const PAIRLEAF = ['M138 102C196 196 310 214 392 300V320H120ZM662 102C604 196 490 214 408 300V320H680Z', 'M196 136C280 164 352 214 392 306M604 136C520 164 448 214 408 306', 'M158 116C214 102 286 114 328 156M474 154C516 114 582 102 640 116', '<ellipse cx="222" cy="122" rx="30" ry="12" fill="#effcb0" transform="rotate(4 222 122)"/><ellipse cx="548" cy="124" rx="30" ry="12" fill="#effcb0" transform="rotate(-16 548 124)"/>']
  const LEAFART = {left:QUARTERLEAF, front:PAIRLEAF, back:PAIRLEAF,
    side:['M236 120C250 220 320 262 400 290V310H220ZM570 140C580 200 520 280 420 290V320H600Z', 'M250 130C320 160 380 210 404 300M548 158C490 170 440 220 416 290', 'M250 116C310 122 360 158 388 206M450 182C486 154 524 148 556 148', '']}
  const leaves = view => { const s = SHAPES[view], [shade, veins, edge, shine] = LEAFART[view]
    return `<g class="mc-leaf" style="transform-origin:${s.stem}px 350px"><path d="${s.leaf}" fill="#99d911"/><g clip-path="url(#mcL${view})" fill="none" stroke-linecap="round"><path d="${shade}" fill="#7fca12"/><path d="${veins}" stroke="#43a311" stroke-width="9"/><path d="${edge}" stroke="#dff78c" stroke-width="9"/>${shine}</g><path d="${s.leaf}" fill="none" stroke="${O}" stroke-width="15" stroke-linejoin="round"/></g>` }

  // ---------- Faces ----------
  const eye = (x,y,rx,ry,r=12) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${r} ${x} ${y})" fill="#07430f"/><ellipse cx="${x-(r?0:5)}" cy="${y-17}" rx="${Math.min(12,rx*.4)}" ry="15" transform="rotate(${r+6} ${x} ${y-17})" fill="#fff"/>`
  const arc = (d, w=14) => `<path d="${d}" fill="none" stroke="${O}" stroke-width="${w}" stroke-linecap="round"/>`
  const FACE = {
    left: {open:eye(281,467,32,44)+eye(472,510,34,46), happy:'M250 480Q280 428 314 490M438 526Q470 470 508 536', shut:'M250 464Q276 492 313 474M438 508Q466 538 506 520', cheeks:[[226,524,30,28],[500,590,37,31]], mouth:''},
    front: {open:eye(308,506,34,46,0)+eye(492,506,34,46,0), happy:'M272 520Q308 462 344 520M456 520Q492 462 528 520', shut:'M272 502Q308 536 344 502M456 502Q492 536 528 502', cheeks:[[232,582,36,29],[568,582,36,29]], mouth:'translate(43 18) rotate(-9 357 565)'},
    side: {open:eye(252,500,26,45,0), happy:'M222 514Q250 458 284 514', shut:'M222 498Q250 530 284 498', cheeks:[[314,582,36,30]], mouth:''}
  }
  const cavity = (id,d,tongue) => `<g clip-path="url(#mc${id})"><path d="${d}" fill="#8a3a1c"/>${tongue}</g><path d="${d}" fill="none" stroke="${O}" stroke-width="12" stroke-linejoin="round"/>`
  const OPEN = cavity('mouth', 'M312 520Q358 548 402 534Q409 538 406 552Q390 620 346 620Q304 612 307 534Q308 521 312 520Z', '<ellipse cx="352" cy="598" rx="46" ry="38" fill="#ff9d8e"/>')
  const SMILE = arc('M322 552Q354 594 400 566', 13)
  const MOUTHS = {open:OPEN, big:`<g transform="translate(357 565) scale(1.18) translate(-357 -562)">${OPEN}</g>`, smile:SMILE, oh:`<ellipse cx="362" cy="572" rx="17" ry="20" fill="#8a3a1c" stroke="${O}" stroke-width="11"/>`,
    wobble:arc('M322 580Q338 562 356 574T398 578', 13), talk:`<g class="mc-t1">${OPEN}</g><g class="mc-t2">${SMILE}</g>`}
  const sideMouth = m => m === 'open' || m === 'big' ? cavity('mouthside','M184 562Q214 580 248 566Q246 624 214 628Q192 612 184 562Z','<ellipse cx="220" cy="616" rx="30" ry="24" fill="#ff9d8e"/>') : m === 'talk' ? `<g class="mc-t1">${sideMouth('open')}</g><g class="mc-t2">${sideMouth('smile')}</g>` : arc('M188 588Q212 610 240 592', 13)
  function face(view, p) {
    const f = FACE[view]; if (!f) return ''
    const [dx,dy] = p.look || [0,0]
    const eyes = p.eyes === 'happy' || p.eyes === 'shut' ? arc(f[p.eyes]) : `<g class="mc-open"><g transform="translate(${dx} ${dy})">${f.open}</g></g><g class="mc-blink">${arc(f.shut)}</g>`
    return `<g fill="#feb396">${f.cheeks.map(([x,y,a,b])=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}"/>`).join('')}</g>${eyes}<g transform="${f.mouth}">${view==='side' ? sideMouth(p.mouth) : MOUTHS[p.mouth]}</g>`
  }

  // ---------- Poses ----------
  // far = the arm on the left of the picture, behind the body (it holds things). near = the arm on the right, in front of the body. turn = extra rotation at the shoulder.
  const spark = `<g class="mc-pop" fill="#ffd62e" stroke="${B}" stroke-width="8" stroke-linejoin="round"><path d="M10 330l10 26 26 10-26 10-10 26-10-26-26-10 26-10ZM855 420l12 30 30 12-30 12-12 30-12-30-30-12 30-12Z"/></g>`
  const POSES = {
    hello: {far:'wave', near:'hold', eyes:'open', mouth:'open', tilt:-10},
    stand: {far:'down', near:'rest', eyes:'open', mouth:'smile', tilt:-16},
    cheer: {far:'wave', farTurn:-10, near:'raise', eyes:'happy', mouth:'big', tilt:-4, extra:spark},
    dance: {far:'wave', farTurn:-16, near:'rest', nearTurn:-16, eyes:'happy', mouth:'open', tilt:-4},
    think: {far:'down', near:'chin', eyes:'open', look:[8,-9], mouth:'oh', tilt:-16, lean:-4,
      extra:`<g class="mc-pop" fill="#fff" stroke="${O}" stroke-width="10"><circle cx="706" cy="500" r="13"/><circle cx="742" cy="462" r="20"/><path d="M780 350h100q38 0 38 40t-38 40H780q-38 0-38-40t38-40Z"/><g fill="${O}" stroke="none"><circle cx="792" cy="390" r="11"/><circle cx="830" cy="390" r="11"/><circle cx="868" cy="390" r="11"/></g></g>`},
    point: {far:'point', near:'hold', eyes:'open', look:[-7,2], mouth:'open', tilt:-20},
    sleep: {far:'down', near:'rest', eyes:'shut', mouth:'smile', tilt:-16, lean:6,
      extra:`<g class="mc-zzz" fill="none" stroke="${O}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"><path d="M712 470h40l-40 44h40"/><path d="M780 392h52l-52 56h52"/></g>`},
    talk: {far:'down', near:'hold', eyes:'open', mouth:'talk', tilt:-16},
    listen: {far:'wave', farTurn:9, near:'rest', eyes:'open', look:[-6,-4], mouth:'smile', tilt:-10, lean:-6,
      extra:`<g class="mc-pop" fill="none" stroke="${O}" stroke-width="13" stroke-linecap="round"><path d="M14 440Q-18 500 14 560M-34 408Q-84 500-34 592"/></g>`},
    oops: {far:'down', near:'chin', eyes:'open', look:[-5,8], mouth:'wobble', tilt:-16, lean:3,
      extra:`<path class="mc-pop" d="M700 380Q734 430 700 446Q666 430 700 380Z" fill="#7fd8ff" stroke="${O}" stroke-width="10" stroke-linejoin="round"/>`},
    walk: {far:'down', near:'rest', eyes:'open', mouth:'smile', tilt:-16}
  }

  // ---------- Things Buddy can wear ----------
  // Layers: behind = behind the body. under = on the body, below the head. over = above the head and scarf. on = on the head.
  const flower = (x,y,c) => `<g transform="translate(${x} ${y})"><g fill="${c}" stroke-width="8">${[0,72,144,216,288].map(a=>`<ellipse cy="-22" rx="17" ry="21" transform="rotate(${a})"/>`).join('')}</g><circle r="13" fill="#ffd62e" stroke-width="7"/></g>`
  const posy = (path, spots) => `<path d="${path}" fill="none" stroke="#3fae3a" stroke-width="22"/>${spots.map(([x,y],i)=>flower(x,y,['#ff9fc0','#fff','#ffb24d'][i%3])).join('')}`
  const band = (d,c,w) => `<g fill="none"><path d="${d}" stroke-width="${w+20}"/><path d="${d}" stroke="${c}" stroke-width="${w}"/></g>`
  const tie = (x,y,r,sx=1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${sx} 1)" fill="#ff5a4e"><path d="M-12 0C-55-78-118-66-114 0C-118 66-55 78-12 0Z"/><path d="M12 0C55-78 118-66 114 0C118 66 55 78 12 0Z"/><path d="M-88-8l40 6m136-6-40 6" stroke-width="8" fill="none"/><rect x="-27" y="-31" width="54" height="62" rx="20" fill="#ff8276"/></g>`
  const tiara = (x,r) => `<g transform="translate(${x} 352) rotate(${r})"><path d="M-112 18-130-84-62-38 0-118 62-38 130-84 112 18Q0 48-112 18Z" fill="#ffd62e"/><path d="M-104-10Q0 18 104-10" fill="none" stroke="#e79a00" stroke-width="9"/><g stroke-width="8"><circle cy="-118" r="15" fill="#ff5a4e"/><circle cx="-130" cy="-84" r="13" fill="#3aa8ff"/><circle cx="130" cy="-84" r="13" fill="#3aa8ff"/></g></g>`
  const NECK = {left:'M226 668Q300 740 400 736Q500 732 566 690', front:'M262 672Q330 736 400 736Q470 736 538 672', side:'M268 688Q390 744 518 688', back:'M262 672Q330 724 400 724Q470 724 538 672'}
  const drape = 'M290 640C170 780 110 930 90 1048Q160 1010 236 1064Q320 1012 400 1064Q480 1012 564 1064Q640 1010 710 1048C690 930 630 780 510 640Z'
  const strap = d => band(d,'#fd9418',30)
  // Drawn once for the front, then tilted or squeezed to sit on the head in the other views.
  const hat = art => ({front:{on:art}, back:{on:art}, left:{on:`<g transform="translate(446 500) rotate(10) translate(-400 -516)">${art}</g>`}, side:{on:`<g transform="translate(392 516) scale(.91 1) translate(-400 -516)">${art}</g>`}})
  const orchid = ([x,y]) => `<g transform="translate(${x} ${y}) scale(.82)" stroke-width="9"><g fill="#c58bff">${[36,108,180,252,324].map(a=>`<ellipse cy="-23" rx="17" ry="22" transform="rotate(${a})"/>`).join('')}</g><path d="M-13-4Q0-16 13-4Q12 20 0 24Q-12 20-13-4Z" fill="#ff5fa8" stroke-width="6"/><circle cy="-3" r="5" fill="#ffe04a" stroke="none"/></g>`
  const orchids = (path, spots) => `<path d="${path}" fill="none" stroke="#3fae3a" stroke-width="16"/>${spots.map(orchid).join('')}`
  const WING = `<path d="M306 772C250 580 70 520 14 618C-30 712 78 800 214 800C90 806 44 892 92 962C152 1024 280 944 316 830Z" fill="#ff9226"/><path d="M262 744C208 640 104 590 62 640C36 694 130 760 262 768Z" fill="#ffc24a" stroke-width="8"/><path d="M252 836C170 832 104 876 128 924C164 962 244 906 274 848Z" fill="#ffc24a" stroke-width="8"/><g fill="#fff" stroke="none"><circle cx="38" cy="640" r="10"/><circle cx="28" cy="676" r="8"/><circle cx="96" cy="944" r="9"/></g>`
  const wings = (l, r) => `<g class="mc-flap"><g transform="${l}">${WING}</g></g><g class="mc-flap mc-flap-r">${mirror(`<g transform="${r}">${WING}</g>`)}</g>`
  const star = (x,y,r,sx=1) => `<path transform="translate(${x} ${y}) rotate(${r}) scale(${sx} 1)" d="${[...Array(10)].map((_,i)=>{const a=i*Math.PI/5, q=i%2?66:100;return (i?'L':'M')+Math.round(q*Math.sin(a))+' '+Math.round(-q*Math.cos(a))}).join('')}Z"`
  const stars = (list, arms) => `<path d="${arms}" fill="none" stroke-width="20"/>${list.map(a=>star(...a)+' fill="none" stroke-width="34"/>'+star(...a)+' fill="#fff" fill-opacity=".25" stroke="#ff7ab8" stroke-width="16"/>').join('')}`
  // One front-view shoe. The side view has its own, which moves with the leg.
  const shoes = (one) => { const l = one, r = mirror(one); return {front:{shoes:l+r}, back:{shoes:l+r}, left:{shoes:`<g transform="translate(-42)">${l}</g><g transform="translate(-52)">${r}</g>`}} }
  const BOOT = '<path d="M196 962H340Q346 1000 340 1030Q336 1066 312 1068H206Q166 1068 166 1034Q170 1006 196 998Z" fill="#ffd62e"/><path d="M170 1044H338Q332 1068 312 1068H206Q174 1068 170 1044Z" fill="#f0a800"/><path d="M216 994v16Q198 1018 192 1030" fill="none" stroke="#fff3a8"/><rect x="186" y="946" width="164" height="30" rx="14" fill="#ffe873"/>'
  const SHOE = '<path d="M206 984H338Q346 1010 340 1034Q336 1068 312 1070H204Q162 1070 164 1036Q168 1010 206 984Z" fill="#ff5a4e"/><path d="M166 1040H340Q336 1070 312 1070H204Q166 1070 166 1040Z" fill="#fff"/><path d="M236 1004l44 8M226 1022l46 6" stroke="#fff"/><path d="M296 998q22 10 26 32" stroke="#ff9a92" fill="none"/>'
  const spray = (x,y,r,c,delay) => `<g transform="translate(${x} ${y})"><g class="mc-burst" style="animation-delay:${delay}s" stroke="${c}" stroke-width="15">${[...Array(10)].map((_,i)=>`<g transform="rotate(${i*36})"><path d="M0 ${-r*.36}V${-r*.74}"/><circle cy="${-r}" r="7" fill="${c}" stroke-width="8"/></g>`).join('')}<circle r="8" fill="${c}"/></g></g>`

  // Learning design: change names and prices here.
  window.SPOTS = [['neck','Scarves'],['back','Bags'],['head','Hats'],['eyes','Glasses'],['hand','Eco kit'],['feet','Shoes'],['pal','Friends'],['sky','Sky']]
  window.OUTFITS = [
    {id:'scarf', spot:'neck', name:'Yellow scarf', price:0, color:'#fff3b0', crop:'200 620 400 250', ink:B, icon:'front', art:{
      left:{over:`<path d="M306 752Q216 772 219 834Q286 840 314 768Z" fill="#fce700"/><path d="M322 764Q314 814 376 864Q414 802 348 752Z" fill="#fce700"/><path d="M206 676Q208 640 244 648Q292 676 316 708L298 752Q222 734 206 676Z" fill="#fce700"/><path d="M338 712Q440 688 566 690Q590 736 530 752Q430 768 342 746Z" fill="#fce700"/><g fill="none" stroke="#f0ad00" stroke-width="9"><path d="M250 694l34 22M400 726l-34 4M470 720l44 0M282 786l-24 24M342 788l12 28"/></g><circle cx="321" cy="730" r="30" fill="#ffe92e"/>`},
      front:{over:`<path d="M384 752Q300 774 304 838Q370 844 396 768Z" fill="#fce700"/><path d="M404 766Q398 822 462 862Q500 802 420 752Z" fill="#fce700"/>${both('<path d="M234 676Q238 642 274 652Q330 692 382 706L374 750Q284 742 234 676Z" fill="#fce700"/><path d="M286 692l40 18" stroke="#f0ad00" stroke-width="9"/>')}<path d="M366 786l-24 24M428 788l12 28" stroke="#f0ad00" stroke-width="9"/><circle cx="400" cy="730" r="30" fill="#ffe92e"/>`},
      side:{over:`<path d="M268 742Q196 762 204 828Q266 830 288 756Z" fill="#fce700"/><path d="M280 748Q276 810 330 838Q362 784 304 742Z" fill="#fce700"/><path d="M254 684Q270 660 302 676Q400 716 506 674Q536 688 522 714Q410 776 286 748Q256 726 254 684Z" fill="#fce700"/><path d="M340 716l50 8M430 716l44-10" stroke="#f0ad00" stroke-width="9"/><circle cx="272" cy="722" r="27" fill="#ffe92e"/>`},
      back:{over:`<path d="M250 672Q400 724 550 672Q568 700 540 724L416 852Q400 866 384 852L260 724Q232 700 250 672Z" fill="#fce700"/><path d="M290 716Q400 758 510 716M400 780v40" fill="none" stroke="#f0ad00" stroke-width="9"/>`}}},
    {id:'bow', spot:'neck', name:'Red bow', price:10, color:'#ffd0c9', crop:'230 620 340 220', ink:B, icon:'front', art:{
      left:{over:band(NECK.left,'#ff5a4e',14)+tie(330,742,6)}, front:{over:band(NECK.front,'#ff5a4e',14)+tie(400,742,0)}, side:{over:band(NECK.side,'#ff5a4e',14)+tie(266,722,0,.6)}, back:{over:band(NECK.back,'#ff5a4e',14)}}},
    {id:'orchids', spot:'neck', name:'Orchid necklace', price:35, color:'#ecd9ff', crop:'216 620 368 170', ink:O, icon:'front', art:{
      left:{over:orchids(NECK.left,[[228,672],[278,708],[334,730],[394,738],[454,732],[512,714],[562,690]])}, front:{over:orchids(NECK.front,[[262,674],[304,704],[351,725],[400,733],[449,725],[496,704],[538,674]])},
      side:{over:orchids(NECK.side,[[272,692],[326,712],[384,718],[442,712],[502,694]])}, back:{over:orchids(NECK.back,[[262,672],[304,698],[351,715],[400,721],[449,715],[496,698],[538,672]])}}},
    {id:'backpack', spot:'back', name:'Backpack', price:0, color:'#ffdcae', crop:'220 640 360 364', ink:B, icon:'back', art:{
      left:{behind:`<path d="M500 700H606Q690 692 698 772L707 928Q708 986 650 986H500Z" fill="#fd9418"/><path d="M560 696Q680 676 698 782Q702 818 664 816Q622 812 614 772Q604 724 548 716Z" fill="#fdb02a"/><path d="M654 812 656 846M684 812 686 842" fill="none"/><rect x="617" y="844" width="92" height="112" rx="20" fill="#fdb02a" transform="rotate(-2 663 900)"/><path d="M620 862Q620 844 640 844H690Q708 844 709 866Q710 892 686 894H636Q620 890 620 862Z" fill="#fec04a"/><circle cx="660" cy="786" r="10" fill="#fce700" stroke-width="8"/><circle cx="668" cy="884" r="12" fill="#fce700" stroke-width="8"/>`, under:strap('M212 700Q176 740 172 806'), over:strap('M572 714Q474 702 464 800Q466 880 556 916')},
      front:{behind:'<path d="M196 730Q196 684 246 684H554Q604 684 604 730V900Q604 950 554 950H246Q196 950 196 900Z" fill="#fd9418"/>', under:both(strap('M276 690Q246 760 232 852'))},
      side:{behind:'<path d="M470 700H596Q676 696 690 776L700 906Q700 968 640 968H470Z" fill="#fd9418"/><path d="M500 696Q650 676 690 780Q692 816 640 816Q560 812 500 780Z" fill="#fdb02a"/><path d="M646 846H706Q730 850 730 880V916Q730 946 700 948H646Z" fill="#fdb02a"/><circle cx="640" cy="792" r="11" fill="#fce700" stroke-width="8"/>', under:strap('M440 704Q352 760 400 860Q440 900 512 896')},
      back:{over:'<path d="M364 694Q364 664 400 664T436 694" fill="none" stroke-width="16"/><path d="M250 736Q250 690 300 690H500Q550 690 550 736V930Q550 984 500 984H300Q250 984 250 930Z" fill="#fd9418"/><rect x="296" y="868" width="208" height="92" rx="24" fill="#fdb02a"/><path d="M250 736Q250 690 300 690H500Q550 690 550 736V800Q400 866 250 800Z" fill="#fdb02a"/><path d="M400 838V900" stroke-width="16"/><circle cx="400" cy="826" r="14" fill="#fce700" stroke-width="8"/><circle cx="400" cy="906" r="14" fill="#fce700" stroke-width="8"/>'}}},
    {id:'cape', spot:'back', name:'Hero cape', price:60, color:'#ffc4b0', crop:'70 620 660 460', ink:B, icon:'back', art:{
      left:{behind:'<path d="M255 650C130 780 40 930 8 1052Q80 1008 156 1066Q280 1010 420 1066Q560 1010 690 1066Q760 1008 830 1040C790 880 710 740 580 660Z" fill="#ff5a4e"/><path d="M82 890 62 976M728 850l30 96" stroke="#c93228" fill="none"/>', under:band(NECK.left,'#ff5a4e',20)},
      front:{behind:`<path d="${drape}" fill="#ff5a4e"/><path d="M158 900 136 980M642 900 664 980" stroke="#c93228" fill="none"/>`, under:band(NECK.front,'#ff5a4e',20)},
      side:{behind:'<path d="M330 664C470 640 556 690 604 780C650 880 700 960 776 1006Q716 1060 646 1030Q590 1080 520 1036Q460 1070 420 1030Z" fill="#ff5a4e"/><path d="M596 850Q630 930 680 976" stroke="#c93228" fill="none"/>', under:band(NECK.side,'#ff5a4e',20)},
      back:{over:`<path d="${drape}" fill="#ff5a4e"/><path d="M300 780 264 1000M400 800V1010M500 780 536 1000" stroke="#c93228" fill="none"/><path d="M286 652Q400 712 514 652" fill="none" stroke-width="40"/><path d="M286 652Q400 712 514 652" fill="none" stroke="#ff8276" stroke-width="20"/>`}}},
    {id:'wings', spot:'back', name:'Butterfly wings', price:90, color:'#ffe0b0', crop:'-20 540 840 460', ink:B, icon:'front', art:{
      left:{behind:wings('translate(74 80) scale(.86 .9)','translate(-20 0)')}, front:{behind:wings('','')}, side:{behind:`<g class="mc-flap mc-flap-r" style="transform-origin:480px 780px">${mirror(`<g transform="translate(20 0)">${WING}</g>`)}</g>`}, back:{over:wings('translate(86 0)','translate(86 0)')+'<rect x="380" y="730" width="40" height="150" rx="20" fill="#8a4a1c"/>'}}},
    {id:'flowers', spot:'head', name:'Flower crown', price:20, color:'#ffe6a8', crop:'130 300 540 210', ink:O, icon:'front', art:{
      left:{on:posy('M206 436Q430 300 652 470',[[206,436],[300,386],[402,366],[490,372],[576,404],[646,462]])}, front:{on:posy('M184 452Q400 280 616 452',[[184,452],[262,396],[354,368],[446,368],[538,396],[616,452]])},
      side:{on:posy('M200 446Q390 290 586 452',[[200,446],[270,394],[352,368],[436,368],[516,398],[584,452]])}, back:{on:posy('M184 452Q400 280 616 452',[[184,452],[262,396],[354,368],[446,368],[538,396],[616,452]])}}},
    {id:'crown', spot:'head', name:'Gold crown', price:120, color:'#fff0a0', crop:'250 210 300 190', ink:B, icon:'front', art:{left:{on:tiara(486,7)}, front:{on:tiara(400,0)}, side:{on:tiara(400,0)}, back:{on:tiara(400,0)}}},
    {id:'buckethat', spot:'head', name:'Sunny hat', price:35, color:'#cdeeff', crop:'130 260 540 230', ink:O, icon:'front', art:hat(`<path d="M226 424Q232 286 336 282H464Q568 286 574 424Q400 352 226 424Z" fill="#4fc3f7"/><path d="M252 336Q262 304 306 300" fill="none" stroke="#c5f0ff"/><path d="M226 424Q228 392 236 366Q400 304 564 366Q572 392 574 424Q400 352 226 424Z" fill="#fff"/><path d="M226 420Q400 338 574 420Q640 446 652 474Q646 492 618 484Q400 392 182 484Q154 492 148 474Q160 446 226 420Z" fill="#4fc3f7"/><path d="M190 460Q400 372 610 460" fill="none" stroke="#2492c9" stroke-width="7" stroke-dasharray="18 18"/>${flower(500,366,'#ffe04a')}`)},
    {id:'headphones', spot:'head', name:'Headphones', price:50, color:'#ffd3e6', crop:'110 280 580 340', ink:O, icon:'front', art:{
      left:{on:band('M606 520C604 396 540 326 430 322C380 321 334 334 296 352','#ff7ab8',22)+'<ellipse cx="608" cy="562" rx="46" ry="64" transform="rotate(8 608 562)" fill="#7b5cff"/><ellipse cx="614" cy="562" rx="25" ry="40" transform="rotate(8 614 562)" fill="#b9a6ff"/>'},
      front:{on:band('M160 520C160 384 262 322 400 322C538 322 640 384 640 520','#ff7ab8',22)+both('<rect x="124" y="484" width="62" height="124" rx="30" fill="#7b5cff"/><path d="M144 516v44" stroke="#b9a6ff"/>')},
      side:{on:band('M432 500C436 430 430 370 414 324','#ff7ab8',22)+'<ellipse cx="434" cy="538" rx="56" ry="66" fill="#7b5cff"/><ellipse cx="434" cy="538" rx="32" ry="40" fill="#b9a6ff"/>'},
      back:{on:band('M160 520C160 384 262 322 400 322C538 322 640 384 640 520','#ff7ab8',22)+both('<rect x="124" y="484" width="62" height="124" rx="30" fill="#7b5cff"/>')}}},
    {id:'glasses', spot:'eyes', name:'Round glasses', price:15, color:'#d9f3c4', crop:'150 420 500 170', ink:'#d3401f', icon:'front', art:{
      left:{on:'<g fill="none" stroke-width="16"><circle cx="280" cy="468" r="64"/><circle cx="472" cy="512" r="66"/><path d="M342 480Q376 470 408 496M536 524Q600 520 660 502"/></g>'}, front:{on:'<g fill="none" stroke-width="16"><circle cx="308" cy="506" r="66"/><circle cx="492" cy="506" r="66"/><path d="M374 498Q400 484 426 498M242 498 170 488M558 498l72-10"/></g>'}, side:{on:'<g fill="none" stroke-width="16"><ellipse cx="250" cy="502" rx="44" ry="66"/><path d="M294 494Q420 476 560 500"/></g>'}, back:{}}},
    {id:'shades', spot:'eyes', name:'Cool sunglasses', price:30, color:'#bfe9ff', crop:'150 420 500 170', ink:O, icon:'front', art:{
      left:{on:'<path d="M532 526Q600 520 662 500M340 474Q376 462 408 490" fill="none" stroke-width="22"/><g fill="#24405c"><rect x="-68" y="-54" width="136" height="110" rx="46" transform="translate(281 468) rotate(12)"/><rect x="-70" y="-56" width="140" height="114" rx="48" transform="translate(472 512) rotate(12)"/></g><path d="M246 462l22-28m-6 48 40-50M434 506l22-28m-6 48 40-50" fill="none" stroke="#fff"/>'},
      front:{on:'<path d="M242 496 170 486M558 496l72-10M370 492Q400 478 430 492" fill="none" stroke-width="22"/><g fill="#24405c"><rect x="236" y="450" width="140" height="114" rx="48"/><rect x="424" y="450" width="140" height="114" rx="48"/></g><path d="M272 504l22-28m-6 48 40-50M460 504l22-28m-6 48 40-50" fill="none" stroke="#fff"/>'},
      side:{on:'<path d="M290 494Q420 476 560 500" fill="none" stroke-width="22"/><path d="M196 460Q250 436 300 460Q306 540 262 562Q206 562 196 460Z" fill="#24405c"/><path d="M226 508l18-28m-2 44 26-40" fill="none" stroke="#fff"/>'}, back:{}}},
    {id:'stars', spot:'eyes', name:'Star glasses', price:45, color:'#ffe0f0', crop:'186 390 428 220', ink:'#8a1f55', icon:'front', art:{
      left:{on:stars([[281,470,12],[472,514,12]],'M560 516Q612 512 662 504')}, front:{on:stars([[308,508,0],[492,508,0]],'M218 490 172 484M582 490l46-6')}, side:{on:stars([[254,504,0,.62]],'M312 494Q430 478 560 500')}, back:{}}},
    {id:'bottle', spot:'hand', name:'Water bottle', price:25, color:'#c6f1f7', crop:'-90 -190 180 260', ink:O, art:`<path d="M-46-104Q-46-128-24-130H24Q46-128 46-104V34Q46 54 26 54H-26Q-46 54-46 34Z" fill="#43c6e8"/><path d="M-46-66H46V-10H-46Z" fill="#fff" stroke-width="8"/><path d="M0-56Q22-34 0-20Q-22-34 0-56Z" fill="#43c6e8" stroke="none"/><rect x="-32" y="-168" width="64" height="40" rx="12" fill="#ff9a2b"/>`},
    {id:'bubbletea', spot:'hand', name:'My own cup', price:30, color:'#f6dcc0', crop:'-100 -230 200 300', ink:B, art:`<path d="M14-120 40-212" stroke-width="30"/><path d="M14-120 40-212" stroke="#5fd3c4" stroke-width="12"/><path d="M-54-112H54L40 44Q38 56 26 56H-26Q-38 56-40 44Z" fill="#fff"/><path d="M-48-78H48L38 40Q37 48 28 48H-28Q-37 48-38 40Z" fill="#e2a86f" stroke="none"/><g fill="#5b3603" stroke="none"><circle cx="-22" cy="34" r="9"/><circle cx="0" cy="38" r="9"/><circle cx="22" cy="33" r="9"/><circle cx="-12" cy="16" r="9"/><circle cx="12" cy="15" r="9"/></g><path d="M-34-64-30-20" stroke="#ffe2bd"/><path d="M-54-112H54L40 44Q38 56 26 56H-26Q-38 56-40 44Z" fill="none"/><path d="M-62-114Q-52-150-22-152H22Q52-150 62-114Z" fill="#5fd3c4"/>`},
    {id:'wateringcan', spot:'hand', name:'Watering can', price:35, color:'#d3efff', crop:'-262 -30 300 210', ink:O, front:true, art:`<g transform="translate(-42)">${band('M-58 50Q-14-42 32 50','#3aa8ff',15)}<path d="M-70 108-150 30-172 52-78 146Z" fill="#5cc6ff"/><path d="M-74 44H46L56 148Q56 160 44 160H-72Q-84 160-84 148Z" fill="#5cc6ff"/><path d="M-50 70-54 124" stroke="#d9f4ff"/><rect x="-190" y="18" width="62" height="28" rx="13" transform="rotate(-46 -159 32)" fill="#ffd62e"/><path d="M-12 86Q18 96 6 128Q-26 124-12 86Z" fill="#99d911" stroke-width="8"/><g fill="#3aa8ff" stroke="none"><path class="mc-drip" d="M-190 74q-14 24 0 28q14-4 0-28Z"/><path class="mc-drip" style="animation-delay:-.6s" d="M-166 88q-14 24 0 28q14-4 0-28Z"/></g></g>`},
    {id:'pinwheel', spot:'hand', name:'Pinwheel', price:40, color:'#d8ccff', crop:'-130 -310 260 340', ink:O, art:`<path d="M0 40V-186" stroke-width="28"/><path d="M0 40V-186" stroke="#fff" stroke-width="9"/><g transform="translate(0 -190)"><g class="mc-spin">${['#ff5a4e','#ffd62e','#3aa8ff','#ff9a2b'].map((c,i)=>`<path d="M0 0V-96Q72-84 58-32Z" fill="${c}" transform="rotate(${i*90})"/>`).join('')}<circle r="16" fill="#fff"/></g></g>`},
    {id:'snail', spot:'pal', name:'Snail pal', price:50, color:'#c9f2b8', crop:'690 890 260 200', ink:O, art:`<path d="M716 1072Q704 1076 712 1048L736 1010Q720 968 744 960Q772 958 776 1000L786 1038H900Q936 1046 930 1072Z" fill="#ffe08a"/><path d="M738 964 722 924M760 960 768 918" fill="none"/><circle cx="720" cy="920" r="8" fill="${O}"/><circle cx="769" cy="914" r="8" fill="${O}"/><circle cx="850" cy="990" r="66" fill="#ff9a2b"/><path d="M850 990q16-22 28 0q4 34-32 32q-40-8-32-48q18-40 62-22" fill="none" stroke-width="10"/><path d="M738 1010q8 10 18 2" fill="none" stroke-width="7"/>`},
    {id:'hornbill', spot:'pal', name:'Hornbill pal', price:70, color:'#ffeab0', crop:'690 790 260 296', ink:'#1c2840', art:`<g fill="none" stroke="#ff9a2b"><path d="M828 1040v30M812 1072h28M868 1040v30M852 1072h28"/></g><path d="M876 1010 934 1062 902 1074 858 1046Z" fill="#fff"/><path d="M800 1036C756 976 776 892 838 892C904 892 926 984 898 1040Q846 1064 800 1036Z" fill="#43527a"/><path d="M804 1034C786 996 796 962 830 954Q866 976 862 1050Q830 1054 804 1034Z" fill="#fff"/><path d="M866 938Q918 966 904 1030Q866 1010 866 938Z" fill="#2f3b5c"/><g class="mc-peck"><path d="M842 832Q856 806 878 812M856 838Q878 822 894 836" fill="none"/><circle cx="840" cy="872" r="48" fill="#43527a"/><path d="M806 846Q764 806 734 838Q742 858 800 870Z" fill="#ffb02e"/><path d="M804 862Q730 838 706 908Q764 916 812 902Z" fill="#ffe04a"/><path d="M724 890Q768 884 804 884" fill="none" stroke-width="7"/><circle cx="834" cy="866" r="19" fill="#cfeeff" stroke-width="7"/><circle cx="831" cy="866" r="9" fill="#1c2840" stroke="none"/><circle cx="828" cy="862" r="3.500" fill="#fff" stroke="none"/></g>`},
    {id:'otter', spot:'pal', name:'Otter pal', price:100, color:'#ffd9b8', crop:'700 796 256 292', ink:B, art:`<g class="mc-tail"><path d="M872 1034Q946 1052 944 984Q936 962 918 980Q914 1012 872 1004Z" fill="#8f5c39"/></g><path d="M772 1064Q742 966 790 912H862Q910 966 880 1064Z" fill="#b57a4f"/><path d="M794 1056Q774 986 826 954Q878 986 858 1056Z" fill="#ffe9cc" stroke="none"/><ellipse cx="792" cy="1064" rx="28" ry="13" fill="#b57a4f"/><ellipse cx="860" cy="1064" rx="28" ry="13" fill="#b57a4f"/><circle cx="766" cy="842" r="17" fill="#b57a4f"/><circle cx="886" cy="842" r="17" fill="#b57a4f"/><path d="M826 816C880 816 904 846 902 884C900 924 866 938 826 938C786 938 752 924 750 884C748 846 772 816 826 816Z" fill="#b57a4f"/><ellipse cx="826" cy="904" rx="44" ry="29" fill="#ffe9cc" stroke="none"/><path d="M826 892v10M808 904q8 12 18 0q10 12 18 0M750 900l-26-6M752 914l-24 6M902 900l26-6M900 914l24 6" fill="none" stroke-width="7"/><ellipse cx="826" cy="884" rx="14" ry="10" fill="${B}" stroke="none"/><g fill="${B}" stroke="none"><circle cx="792" cy="870" r="11"/><circle cx="860" cy="870" r="11"/></g><g fill="#fff" stroke="none"><circle cx="789" cy="866" r="4"/><circle cx="857" cy="866" r="4"/></g><g fill="#ff9d8e" stroke="none" opacity=".8"><ellipse cx="772" cy="894" rx="13" ry="9"/><ellipse cx="880" cy="894" rx="13" ry="9"/></g><path d="M826 1000Q800 968 812 952Q832 956 826 1000Q828 960 850 956Q856 978 826 1000Z" fill="#99d911" stroke="${O}" stroke-width="8"/><path d="M782 968Q790 1004 822 1004M870 968Q862 1004 830 1004" fill="none" stroke-width="34"/><path d="M782 968Q790 1004 822 1004M870 968Q862 1004 830 1004" fill="none" stroke="#b57a4f" stroke-width="14"/>`},
    {id:'sneakers', spot:'feet', name:'Red sneakers', price:30, color:'#ffd0c9', crop:'140 960 520 126', ink:B, icon:'front', art:{...shoes(SHOE), side:{foot:'<path d="M322 990H426Q434 1020 430 1046Q428 1074 404 1076H298Q264 1076 268 1044Q276 1016 322 990Z" fill="#ff5a4e"/><path d="M270 1046H430Q428 1076 404 1076H298Q268 1076 270 1046Z" fill="#fff"/><path d="M316 1012l26 18M298 1022l24 16" stroke="#fff"/>'}}},
    {id:'boots', spot:'feet', name:'Rain boots', price:40, color:'#fff0a0', crop:'140 930 520 156', ink:B, icon:'front', art:{...shoes(BOOT), side:{foot:'<path d="M318 976H430V1044Q430 1076 404 1076H296Q264 1076 266 1046Q272 1016 318 1008Z" fill="#ffd62e"/><path d="M268 1050H430Q428 1076 404 1076H296Q268 1076 268 1050Z" fill="#f0a800"/><rect x="308" y="960" width="132" height="30" rx="14" fill="#ffe873"/>'}}},
    {id:'rainbow', spot:'sky', name:'Rainbow', price:80, color:'#cfe4ff', crop:'-160 110 1120 640', ink:O, art:`<g fill="none" stroke-width="52">${[['#ff6b5e',540],['#ffa63d',490],['#ffe04a',440],['#5fd38a',390],['#5cb8ff',340]].map(([c,r])=>`<path d="M${400-r} 720A${r} ${r} 0 0 1 ${400+r} 720" stroke="${c}"/>`).join('')}</g>`},
    {id:'fireworks', spot:'sky', name:'Fireworks', price:110, color:'#d5d9ff', crop:'-180 60 1160 640', ink:O, art:`<g fill="none">${spray(20,330,170,'#ff5a7a',0)}${spray(800,250,190,'#7b5cff',-.8)}${spray(300,110,120,'#ffb02e',-1.5)}${spray(900,580,110,'#25b8a4',-2)}${spray(-70,650,100,'#3aa8ff',-1.1)}</g>`}
  ]
  const find = id => OUTFITS.find(o => o.id === id)
  const START = {neck:'scarf', back:'backpack'}
  // What Buddy has on. Older saves get the scarf and backpack he always had.
  window.wearing = () => {
    if (!state.kit) { state.wear = {...START, ...state.wear}; state.kit = 2 }
    return state.wear
  }
  const owns = item => !item.price || state.owned.includes(item.id)

  // ---------- Put Buddy together ----------
  function headPart(view, p, on='') {
    const s = SHAPES[view]
    const [lx,ly,la,lb,lr] = s.headLight, x = s.stem
    return `<g transform="rotate(${p.lean||0} ${s.mid+30} 690)"><g class="mc-head">${leaves(view)}<path d="${s.head}" fill="${SH}"/><g clip-path="url(#mcH${view})"><ellipse cx="${lx}" cy="${ly}" rx="${la}" ry="${lb}" fill="${G}" transform="rotate(${lr} ${lx} ${ly})"/><path d="${s.rim}" fill="none" stroke="${HI}" stroke-width="13" stroke-linecap="round"/><g fill="#f8ffdc"><ellipse cx="${s.spot[0]}" cy="${s.spot[1]}" rx="25" ry="13" transform="rotate(-18 ${s.spot.join(' ')})"/><ellipse cx="${s.spot[0]+27}" cy="${s.spot[1]-9}" rx="14" ry="9"/></g></g>
      <path d="${s.head}" fill="none" stroke="${O}" stroke-width="15"/><path d="M${x-22} 351Q${x} 360 ${x+22} 353L${x+17} 324H${x-9}Z" fill="#99d911"/>${face(view, p)}${on}</g></g>`
  }
  function parts(pose, want, wear) {
    const p = POSES[pose] || POSES.hello
    const flip = want === 'right' || want === 'side-right', view = want === 'right' ? 'left' : want === 'side-right' ? 'side' : SHAPES[want] ? want : 'left'
    const s = SHAPES[view], quarter = view === 'left', side = view === 'side'
    const items = SPOTS.map(([spot]) => find(wear[spot])).filter(Boolean)
    const layer = name => items.map(o => o.art[view]?.[name] ? lines(o.ink, 12, o.art[view][name]) : '').join('')
    const whole = spot => { const o = find(wear[spot]); return o ? lines(o.ink, 12, o.art) : '' }
    const held = (name, tilt) => wear.hand ? `<g transform="translate(${ARMS[name][2].join(' ')}) rotate(${tilt})">${whole('hand')}</g>` : ''
    const up = name => name === 'wave' || name === 'point'
    let behind = '', middle = '', top = ''
    if (side) {
      const swing = far => `<g class="mc-swing-${far?'b':'a'}"><g transform="translate(${far?-14:0} 0)">${far?arm('swing',{far}):held('swing',-24)+arm('swing')}</g></g>`
      const leg = far => `<g class="mc-leg-${far?'b':'a'}"><g transform="translate(${far?34:-6} ${far?-8:0})">${limb('leg', LEG, '', far)}${layer('foot')}</g></g>`
      behind = swing(true)+leg(true); middle = leg(false); top = swing(false)
    } else {
      // An up arm holds things behind the hand, a down arm in front of it.
      const far = (name, turn=0, hold=true) => { const h = hold ? held(name, p.tilt) : '', a = arm(name, {far:quarter}); return `<g transform="translate(${quarter?0:up(name)?-22:34} 0) rotate(${turn} 215 740)">${up(name) && !find(wear.hand)?.front ? h+a : a+h}</g>` }
      const near = (name, turn=0) => `<g class="mc-arm-r"><g transform="rotate(${turn} 555 750)">${arm(name)}</g></g>`
      behind = `<g class="mc-arm-l">${far(p.far, p.farTurn)}</g>`
      if (quarter) {
        const name = p.near === 'hold' && wear.back !== 'backpack' ? 'rest' : p.near
        if (name === 'raise') middle = near(name); else top = near(name, p.nearTurn)
      } else {
        const other = {hold:'down', rest:'down', raise:'wave', chin:'down'}[p.near]
        const a = `<g transform="translate(${up(other)?-22:34} 0) rotate(${p.near==='raise'?p.farTurn||0:p.nearTurn?14:0} 215 740)">${limb('A'+other, ARMS[other][0], ARMS[other][1], false, true)}</g>`
        if (p.near === 'chin' && view === 'front') top = `<g class="mc-arm-r"><g transform="translate(-6 4)">${arm('chin')}</g></g>`
        else behind += `<g class="mc-arm-r mc-mirror">${mirror(a)}</g>`
      }
    }
    const body = `<g class="mc-body"><path d="${s.body}" fill="${SH}"/><g clip-path="url(#mcB${view})"><path d="${s.bodyLight}" fill="${G}"/><path d="M140 640H650V700Q${s.mid} 796 140 700Z" fill="#a3d64e" opacity=".75"/><path d="${s.bodyRim}" fill="none" stroke="${HI}" stroke-width="10" stroke-linecap="round"/></g><path d="${s.body}" fill="none" stroke="${O}" stroke-width="15" stroke-linejoin="round"/></g>`
    const head = headPart(view, p, layer('on'))
    const all = `<ellipse class="mc-shadow" cx="${side?372:s.mid}" cy="1062" rx="${side?175:250}" ry="24" fill="#1d5c1f" opacity=".28"/><g class="mc-all">${layer('behind')}${behind}${body}${layer('shoes')}${side?middle:''}${layer('under')}${side?'':middle}${head}${layer('over')}${top}</g>`
    return `${whole('sky')}${flip ? mirror(all) : all}${whole('pal')}${p.extra||''}`
  }
  const attrs = (pose, view) => `mascot is-${pose} view-${view}`
  window.mascot = ({pose='hello', view='left', wear=wearing()} = {}) => `<svg class="${attrs(pose,view)}" data-view="${view}" viewBox="0 0 930 1110" aria-hidden="true">${parts(pose, view, wear)}</svg>`
  window.setPose = (svg, {pose='hello', view=svg.dataset.view||'left', wear=wearing(), bounce=true} = {}) => {
    svg.setAttribute('class', attrs(pose, view)); svg.dataset.view = view
    svg.innerHTML = parts(pose, view, wear)
    if (bounce && !calm()) svg.animate([{transform:'scale(1.05,.94)'},{transform:'scale(.98,1.03)',offset:.45},{transform:'none'}],{duration:320,easing:'ease-out'})
  }
  window.mascotHead = () => mascot({view:'right', pose:'stand', wear:{neck:'scarf'}}).replace('0 0 930 1110','-100 24 870 700').replace('class="mascot','class="mc-crop mascot')
  // Just his head, smiling at you. For small buttons.
  window.mascotFace = () => `<svg class="${attrs('hello','front')}" viewBox="120 60 560 652" aria-hidden="true">${headPart('front', POSES.hello)}</svg>`
  window.buddyName = () => (state.name || 'EcoBuddy').replace(/[&<>"']/g, c => '&#'+c.charCodeAt(0)+';')

  // ---------- Home scene (Marina Bay garden) ----------
  const puff = (list, fill, ink, w=6) => `<g fill="${ink}">${list.map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r+w}"/>`).join('')}</g><g fill="${fill}">${list.map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`
  const sprig = list => `<g fill="#93dc58">${list.map(([x,y,a])=>`<path d="M0 0Q8-14 24-10Q18 6 0 0Z" transform="translate(${x} ${y}) rotate(${a})"/>`).join('')}</g>`
  const daisy = (x,y,s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0V46M0 40Q-22 38-28 22Q-8 20 0 40Q8 20 28 22Q22 38 0 40" fill="#57b83a" stroke="#1f7a2c" stroke-width="4"/>${[0,60,120,180,240,300].map(a=>`<ellipse cy="-15" rx="9" ry="12" transform="rotate(${a})" fill="#fff" stroke="#c9a87a" stroke-width="2.500"/>`).join('')}<circle r="8" fill="#ffc927" stroke="#d98c00" stroke-width="2.500"/></g>`
  const frond = (x,y,len,a,c) => `<g transform="translate(${x} ${y}) rotate(${a})"><path d="M0 0C${len*.25} ${-len*.3} ${len*.7} ${-len*.28} ${len} 0C${len*.7} ${len*.2} ${len*.25} ${len*.22} 0 0Z" fill="${c}" stroke="#14692a" stroke-width="5" stroke-linejoin="round"/><path d="M0 0H${len*.86}M${len*.3} 0l${len*.14}-${len*.13}M${len*.5} 0l${len*.14}-${len*.12}M${len*.4} 0l${len*.12} ${len*.1}" stroke="#2f9133" stroke-width="3.500" fill="none"/></g>`
  const tower = x => `<path d="M${x} 232H${x+38}L${x+45} 338H${x-7}Z" fill="#62c3d3" stroke="#2f93a6" stroke-width="3"/><path d="M${x+10} 236L${x+6} 336M${x+20} 236V336M${x+29} 236l4 100M${x-2} 262h42M${x-3} 286h45M${x-5} 310h48" stroke="#b7ebf2" stroke-width="2"/>`
  const scene = () => `<svg class="mc-bg" viewBox="0 0 1430 573" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0H1430V573H0Z" fill="url(#mcSky)"/>
    <g class="mc-cloud" fill="#fff"><path d="M692 128Q740 118 752 98Q776 84 798 92Q806 44 850 26Q900 6 934 48Q982 52 994 96Q1040 100 1062 128Z" opacity=".95"/></g><path d="M1040 330Q1072 230 1150 214Q1166 150 1232 144Q1300 140 1314 196Q1392 186 1430 236V340H1040Z" fill="#fff" opacity=".85"/>
    <path d="M1086 338V300h14v-8h14v18h16v28ZM1300 338v-34h18v34Z" fill="#a8dfe8"/>${tower(1138)}${tower(1194)}${tower(1250)}
    <path d="M1094 230Q1196 196 1314 206Q1312 222 1290 226Q1190 230 1118 242Q1100 240 1094 230Z" fill="#e6fbff" stroke="#2f93a6" stroke-width="3.500"/><g fill="#5cb84a"><circle cx="1150" cy="216" r="6"/><circle cx="1172" cy="211" r="8"/><circle cx="1196" cy="207" r="6"/><circle cx="1232" cy="203" r="8"/><circle cx="1262" cy="203" r="6"/></g>
    <g fill="none" stroke="#4fafc2"><circle cx="1376" cy="282" r="52" stroke-width="7"/><circle cx="1376" cy="282" r="42" stroke-width="2.500"/><path d="M1376 230V334M1324 282H1428M1339 245l74 74M1413 245l-74 74" stroke-width="2"/><path d="M1376 282l-24 66M1376 282l24 66" stroke-width="5"/></g>
    <g fill="#fff" stroke="#6cbccb" stroke-width="3" stroke-linejoin="round"><path d="M1160 350Q1112 348 1106 306Q1140 312 1160 350ZM1160 350Q1210 348 1216 306Q1180 312 1160 350ZM1160 350Q1126 326 1134 294Q1158 312 1160 350ZM1160 350Q1194 326 1188 294Q1164 312 1160 350Z"/><path d="M1160 352Q1138 326 1160 300Q1182 326 1160 352Z"/><path d="M1134 350h52v10h-52Z"/></g>
    ${puff([[1060,352,16],[1084,356,14],[1108,360,10]],'#7ccf55','#3f9e45',3)}${puff([[1236,360,10],[1256,354,12],[1280,356,13],[1304,350,14],[1330,354,13]],'#ff9db4','#e0708d',3)}${puff([[1356,352,17],[1384,346,20],[1414,348,20]],'#7ccf55','#3f9e45',3)}
    <path d="M762 366H1430V384H762Z" fill="#bfe8a5"/><path d="M762 376H1430V510H762Z" fill="#a5ebf4"/><path d="M1090 398h70M1190 394h60M1290 404h90M1150 420h110M1300 428h60M1060 418h50M880 396h64M960 414h70M900 440h52M1000 392h40" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>
    ${puff([[1086,446,30],[1124,428,32],[1164,440,30],[1204,452,30],[1238,470,24],[1110,476,34],[1160,482,34]],'#7bd04a','#2f8a35')}${sprig([[1096,440,-20],[1136,426,10],[1190,448,30],[1120,470,-40],[1170,470,0]])}
    ${puff([[640,488,34],[676,452,36],[716,410,38],[762,390,38],[806,420,40],[746,446,50],[704,486,44],[790,480,50]],'#7bd04a','#2f8a35')}${sprig([[660,460,-20],[704,416,10],[752,398,30],[730,452,-30],[772,440,20],[690,490,0],[640,492,-30]])}
    <path d="M0 549Q300 556 540 522Q760 480 1000 488Q1250 482 1430 500V573H0Z" fill="url(#mcGrass)"/><path d="M0 551l8-14 6 12 9-18 6 18 10-12 4 12M84 552l6-12 7 12 8-16 5 16M220 550l7-14 7 14 8-20 7 19 9-12 4 12M384 543l7-14 7 12 9-18 5 16M520 527l7-18 9 14 9-20 7 16 10-10" fill="#8fd63f" stroke="#5fb436" stroke-width="3" stroke-linejoin="round"/>
    <path d="M620 548l6-12 6 11 7-15 6 14M1010 552l6-12 6 11 7-15 6 14M900 566l6-10 6 9" fill="none" stroke="#5fb436" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    ${daisy(735,462,1)}${daisy(678,492,.7)}${daisy(690,532,1.1)}${daisy(1160,456,.8)}${daisy(1112,530,1)}${daisy(1190,498,1.4)}
    ${frond(1430,470,150,-128,'#7ccb3a')}${frond(1420,520,190,-158,'#8fd63f')}${frond(1400,566,170,-176,'#6cbf38')}${frond(1430,590,200,-150,'#a2df4a')}
    <g class="mc-branch"><path d="M1190-10Q1300 40 1440 116" fill="none" stroke="#6b3d14" stroke-width="30"/><path d="M1190-10Q1300 40 1440 116" fill="none" stroke="#a9692c" stroke-width="19"/><path d="M1310 48Q1330 10 1320-10" fill="none" stroke="#8a5220" stroke-width="13"/>${[[1210,2,70,172],[1200,0,74,128],[1236,14,72,100],[1262,28,84,118],[1296,46,80,82],[1330,60,76,60],[1240,0,66,20],[1380,86,74,96],[1410,100,70,130],[1330,16,80,20],[1390,60,70,-20]].map(([x,y,l,a],i)=>frond(x,y,l,a,i%2?'#8fd63f':'#6cbf38')).join('')}</g>
    <g transform="translate(772 196) rotate(16)"><g class="mc-fly" stroke="#5a2a0a" stroke-width="5" stroke-linejoin="round"><path d="M0 0C-8-40-44-56-46-22C-46-4-22 6 0 4ZM0 4C-24 4-40 14-32 28C-20 38-4 22 0 8Z" fill="#ff9226"/><path d="M4 0C12-40 43-53 45-22C45-4 24 6 4 4ZM4 4C26 4 40 14 32 27C21 37 7 22 4 8Z" fill="#ffb03a"/><path d="M-30-22q8-6 14 4M-20 18l10-6M32-22q-8-6-13 4M22 18l-10-6" stroke="#ffe27a" fill="none"/></g><path d="M2-6 6 26" stroke="#5a2a0a" stroke-width="9" stroke-linecap="round"/><path d="M1-8Q0-24-8-34M3-8Q5-24 13-34" fill="none" stroke="#5a2a0a" stroke-width="3"/></g></svg>`

  const pencil = '<svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="m4 20 1-5L16 4l4 4L9 19ZM14 6l4 4"/></svg>'
  const tag = () => `<button class="mc-tag" aria-label="Change ${buddyName()}’s name" onclick="nameBuddy()">${buddyName()} ${pencil}</button>`
  // On the first visit Buddy walks in from the right, turns to the words and waves.
  const calm = () => state.still || matchMedia('(prefers-reduced-motion:reduce)').matches
  let arrived = false
  window.mascotScene = () => {
    const enter = !arrived && !calm() && !document.hidden; arrived = true
    if (enter) setTimeout(arrive, 2900)
    return `<div class="mc-scene">${scene()}<button class="mc-me${enter?' mc-enter':''}" aria-label="${buddyName()}. Open My Buddy" onclick="go('rewards')">${mascot(enter ? {view:'side', pose:'walk'} : {})}</button></div>`
  }
  const arrive = () => { const me = document.querySelector('.mc-enter'); if (me) { me.classList.remove('mc-enter'); setPose(me.firstElementChild, {view:'left', pose:'hello'}) } }
  document.addEventListener('animationend', e => { if (e.animationName === 'mcenter') arrive() })
  // Reach for a home button and Buddy reacts: he points at the missions, and listens for a question.
  const react = on => e => {
    const button = e.target.closest?.('.mc-hero .cta button'), me = document.querySelector('.mc-me:not(.mc-enter)')
    if (button && me && !button.contains(e.relatedTarget)) setPose(me.firstElementChild, {pose: !on ? 'hello' : button.matches('.ask') ? 'listen' : 'point'})
  }
  for (const [name, on] of [['pointerover',true],['focusin',true],['pointerout',false],['focusout',false]]) document.addEventListener(name, react(on))

  window.nameBuddy = () => {
    const box = document.querySelector('#info')
    box.innerHTML = `<form class="mc-name"><h2>Name your Buddy!</h2><p>Pick a fun name, not yours!</p>
      <input maxlength="12" aria-label="Buddy’s name" autocomplete="off" value="${buddyName()}">
      <div class="mc-ideas">${['Sprouty','Leafy','Kiwi','Beansprout'].map(n=>`<button type="button">${n}</button>`).join('')}</div>
      <button class="btn">Save</button><button type="button" class="mc-back">Go back</button></form>`
    const input = box.querySelector('input')
    box.querySelectorAll('.mc-ideas button').forEach(b => b.onclick = () => { input.value = b.textContent })
    box.querySelector('.mc-back').onclick = () => box.close()
    // A click also covers Enter, and works in previews that block form submission.
    box.querySelector('.btn').onclick = e => {
      e.preventDefault()
      state.name = input.value.trim().slice(0,12) || 'EcoBuddy'
      save(); box.close(); route()
    }
    box.showModal(); input.select()
  }

  const turnArrow = '<svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="M20 7q2 9-9 10H5m5-5-5 5 5 5"/></svg>'

  // ---------- My Buddy page ----------
  // Remembered while the app is open, so Buddy is as the child left him: open tab, move, direction.
  const last = {shelf:'head', mood:'hello', turn:0}
  window.rewards = root => {
    let trying = null, turn, timer, run = 0
    const VIEWS = ['front','left','side','back','side-right','right']
    // Back items need his back. Eye items need his face. Anything else stays the way the child turned him.
    const bestTurn = spot => spot === 'back' ? 3 : spot === 'eyes' && last.turn === 3 ? 0 : last.turn
    turn = bestTurn(last.shelf)
    // His usual move for this direction. A waving Buddy walks when seen from the side.
    const usual = () => last.mood === 'hello' && VIEWS[turn].startsWith('side') ? 'walk' : last.mood
    const month = today().slice(0,7)
    const label = new Date(month+'-01T00:00:00Z').toLocaleDateString('en-SG',{month:'long',timeZone:'Asia/Singapore'})
    const total = state.log.reduce((n,x)=> x.date.startsWith(month) ? n+x.coins : n, 0)
    const ranks = [['You',total],['Happy Hornbill',120],['Swift Turtle',85],['Little Gecko',45],['Bouncy Bee',20]].sort((a,b)=>b[1]-a[1])
    const icon = o => `<svg viewBox="${o.crop}" aria-hidden="true">${lines(o.ink, 12, o.icon ? Object.values(o.art[o.icon]).join('') : o.art)}</svg>`
    const card = o => `<button data-id="${o.id}" style="background:${o.color}">${icon(o)}<strong>${o.name}</strong><span></span></button>`
    root.innerHTML = `<section class="mb">
      <header><h1>My Buddy</h1><b class="mb-coins"></b></header>
      <div class="mb-layout">
        <div class="mb-side"><div class="mb-stage"><button class="mb-me">${mascot({view:VIEWS[turn], pose:usual()})}</button><button class="mb-turn" data-turn="-1" aria-label="Turn Buddy left">${turnArrow}</button><button class="mb-turn" data-turn="1" aria-label="Turn Buddy right">${turnArrow}</button>${tag()}<div class="mb-bar" role="status"></div></div>
          <div class="mb-moves" role="group" aria-label="Moves">${[['hello','Wave'],['cheer','Cheer'],['dance','Dance'],['think','Think'],['sleep','Nap']].map(([p,n])=>`<button data-pose="${p}">${n}</button>`).join('')}</div></div>
        <div class="mb-shop"><div class="mb-tabs" role="group" aria-label="Kinds of outfit">${SPOTS.map(([spot,name])=>`<button data-spot="${spot}">${icon(OUTFITS.find(o=>o.spot===spot))}${name}</button>`).join('')}</div>
          ${SPOTS.map(([spot,name])=>`<section class="mb-spot" data-shelf="${spot}" aria-label="${name}">${OUTFITS.filter(o=>o.spot===spot).map(card).join('')}</section>`).join('')}</div>
      </div>
      <aside class="mb-board"><h2>${label} champions</h2><p>Animal friends are pretend players. Spending coins never lowers your score.</p>
        <ol>${ranks.map(([name,n])=>`<li class="${name==='You'?'mb-you':''}"><span>#${1+ranks.findIndex(r=>r[1]===n)}</span>${name}<b>${n}</b></li>`).join('')}</ol></aside>
    </section>`
    const $ = q => root.querySelector(q), me = $('.mb-me'), bar = $('.mb-bar')
    me.setAttribute('aria-label', 'Say hi to '+(state.name||'EcoBuddy'))
    const look = () => trying ? {...wearing(), [trying.spot]:trying.id} : wearing()
    // A move from the buttons stays. A quick one (back = true) returns to the usual move.
    function move(next = usual(), back, bounce = true) {
      clearTimeout(timer); run++; me.classList.remove('is-turning')
      me.firstElementChild.getAnimations().forEach(a => a.cancel())
      setPose(me.firstElementChild, {pose:next, view:VIEWS[turn], wear:look(), bounce})
      root.querySelectorAll('[data-pose]').forEach(b => b.setAttribute('aria-pressed', b.dataset.pose === last.mood))
      if (back) timer = setTimeout(() => me.isConnected && move(), 2400)
    }
    // Turn the short way round: he narrows, shows his side on a big turn, then opens out in the new direction.
    async function turnTo(goal, next, back) {
      const svg = me.firstElementChild, from = VIEWS.indexOf(svg.dataset.view), way = (goal-from+6)%6 <= 3 ? 1 : -1
      turn = goal
      if (from === goal || calm()) return move(next, back)
      clearTimeout(timer)
      const mine = ++run, between = []
      for (let i = (from+way+6)%6; i !== goal; i = (i+way+6)%6) between.push(i)
      const squeeze = async (a, b, duration, easing) => {
        const motion = svg.animate([{transform:`scaleX(${a})`},{transform:`scaleX(${b})`}], {duration, easing, fill:'forwards'})
        await Promise.race([motion.finished.catch(()=>{}), new Promise(r => setTimeout(r, duration+150))])
        return mine === run && me.isConnected
      }
      me.classList.add('is-turning')
      if (!await squeeze(1, .62, 110, 'ease-in')) return
      if (between.length) {
        setPose(svg, {pose:'stand', view:VIEWS[between.find(i => i === 2 || i === 4) ?? between[0]], wear:look(), bounce:false})
        if (!await squeeze(.86, .86, 90, 'linear')) return
      }
      move(next ?? usual(), back, false)
      svg.animate([{transform:'scaleX(.62)'},{transform:'scaleX(1.03)',offset:.7},{transform:'none'}], {duration:240,easing:'ease-out'})
    }
    function draw(message = '') {
      const wear = wearing()
      $('.mb-coins').textContent = state.coins+' coins'
      root.querySelectorAll('[data-id]').forEach(b => {
        const item = find(b.dataset.id), on = wear[item.spot] === item.id
        b.classList.toggle('is-on', on); b.classList.toggle('is-try', trying === item)
        b.lastElementChild.textContent = on ? '✓ On' : owns(item) ? 'Put on' : item.price+' coins'
        b.setAttribute('aria-pressed', on)
      })
      root.querySelectorAll('[data-spot]').forEach(b => b.classList.toggle('is-worn', !!wear[b.dataset.spot]))
      if (!trying) { bar.innerHTML = message ? `<strong>${message}</strong>` : ''; return }
      const item = trying, short = item.price-state.coins
      bar.innerHTML = `<strong>${short>0 ? short+' more coins!' : item.name+'?'}</strong><button class="btn">${short>0?'Do a mission':'Buy · '+item.price}</button><button class="mb-no">No thanks</button>`
      bar.querySelector('.mb-no').onclick = () => { trying = null; draw(); move(); $(`[data-id="${item.id}"]`).focus({preventScroll:true}) }
      bar.querySelector('.btn').onclick = () => {
        if (short > 0) return go('missions')
        if (owns(item) || state.coins < item.price) return
        state.owned.push(item.id); state.coins -= item.price
        trying = null; putOn(item); $(`[data-id="${item.id}"]`).focus({preventScroll:true})
      }
    }
    // One item per spot: putting something on takes off whatever was there.
    function putOn(item) {
      const old = find(wearing()[item.spot])
      state.wear = {...wearing(), [item.spot]:item.id}
      save(); draw(old ? `${old.name} off, ${item.name.toLowerCase()} on!` : item.name+' on!')
      if (item.spot === 'back') last.turn = 0
      turnTo(item.spot === 'back' ? 0 : bestTurn(item.spot), 'cheer', true)
    }
    root.querySelectorAll('[data-id]').forEach(b => b.onclick = () => {
      const item = find(b.dataset.id)
      if (!owns(item)) { trying = trying === item ? null : item; draw(); return turnTo(bestTurn(item.spot)) }
      trying = null
      if (wearing()[item.spot] !== item.id) return putOn(item)
      const wear = {...wearing()}; delete wear[item.spot]
      state.wear = wear; save(); draw(item.name+' off!'); turnTo(bestTurn(item.spot))
    })
    function shelf(spot) {
      root.querySelectorAll('[data-spot]').forEach(b => b.setAttribute('aria-pressed', b.dataset.spot === spot))
      root.querySelectorAll('[data-shelf]').forEach(x => x.hidden = x.dataset.shelf !== spot)
      trying = null; last.shelf = spot; draw(); turnTo(bestTurn(spot))
    }
    root.querySelectorAll('[data-spot]').forEach(b => b.onclick = () => shelf(b.dataset.spot))
    root.querySelectorAll('[data-pose]').forEach(b => b.onclick = () => { last.mood = b.dataset.pose; move() })
    root.querySelectorAll('[data-turn]').forEach(b => b.onclick = () => { last.turn = (turn + Number(b.dataset.turn) + 6) % 6; turnTo(last.turn) })
    me.onclick = () => move(['cheer','dance'][Math.floor(Math.random()*2)], true)
    shelf(last.shelf)
  }

  document.body.insertAdjacentHTML('afterbegin', defs)
  document.head.insertAdjacentHTML('beforeend', `<style>
    .mascot{transform-origin:43% 96%;display:block;width:100%;height:100%;overflow:visible}.mc-crop{overflow:hidden}
    .mc-all{transform-origin:385px 1060px}.mc-shadow{transform-box:fill-box;transform-origin:center}
    .mc-arm-l{transform-origin:215px 740px}.mc-arm-r{transform-origin:555px 750px}.mc-mirror{transform-origin:585px 740px}
    /* Breathing: the body swells, the head rides on it, the leaves follow a little later. */
    .mc-body{transform-origin:385px 1060px;animation:mcbreathe 3s ease-in-out infinite}@keyframes mcbreathe{50%{transform:scale(1.008,1.014)}}
    .mc-head{animation:mcbob 3s ease-in-out infinite}@keyframes mcbob{50%{transform:translateY(-6px)}}
    .mc-leaf{animation:mcleaf 3s ease-in-out .25s infinite}@keyframes mcleaf{0%,100%{transform:rotate(-2deg)}50%{transform:rotate(3deg)}}
    .mc-blink{opacity:0;animation:mcblink 4.6s infinite}.mc-open{animation:mcopen 4.6s infinite}
    @keyframes mcblink{0%,95%{opacity:0}95.1%,98%{opacity:1}98.1%{opacity:0}}@keyframes mcopen{0%,95%{opacity:1}95.1%,98%{opacity:0}98.1%{opacity:1}}
    .is-hello .mc-arm-l{animation:mcwave 3.4s ease-in-out infinite}@keyframes mcwave{0%,52%,100%{transform:none}6%{transform:rotate(3deg)}16%,34%{transform:rotate(-15deg)}25%,43%{transform:rotate(2deg)}}
    /* Jump: crouch, push off, hang, land and squash, settle. The leaves drag behind. */
    .is-cheer .mc-all{animation:mcjump 1.15s infinite}@keyframes mcjump{0%,100%{transform:none;animation-timing-function:ease-out}16%{transform:scale(1.06,.9);animation-timing-function:cubic-bezier(.2,.7,.4,1)}32%{transform:translateY(-34px) scale(.95,1.07);animation-timing-function:cubic-bezier(.2,.6,.4,1)}48%{transform:translateY(-62px);animation-timing-function:cubic-bezier(.6,0,.9,.5)}68%{transform:scale(.97,1.03);animation-timing-function:ease-out}76%{transform:scale(1.07,.9);animation-timing-function:ease-in-out}88%{transform:scale(.99,1.02);animation-timing-function:ease-in-out}}
    .is-cheer .mc-leaf{animation:mcflop 1.15s ease-in-out infinite}@keyframes mcflop{0%,100%{transform:none}16%{transform:rotate(-3deg)}34%{transform:rotate(7deg) scale(1,.93)}50%{transform:rotate(-2deg)}70%{transform:rotate(-7deg) scale(1,1.05)}84%{transform:rotate(5deg)}}
    .is-cheer .mc-arm-l{animation:mcupl 1.15s ease-in-out infinite}@keyframes mcupl{0%,100%{transform:none}16%{transform:rotate(-16deg)}45%{transform:rotate(7deg)}76%{transform:rotate(-12deg)}}
    .is-cheer .mc-arm-r{animation:mcupr 1.15s ease-in-out infinite}@keyframes mcupr{0%,100%{transform:none}16%{transform:rotate(12deg)}45%{transform:rotate(-5deg)}76%{transform:rotate(9deg)}}
    .is-cheer .mc-shadow{animation:mcshade 1.15s ease-in-out infinite}@keyframes mcshade{0%,16%,72%,100%{transform:none;opacity:.28}48%{transform:scale(.72,.8);opacity:.16}}
    /* Dance: feet stay planted, the weight shifts from side to side, the head answers. */
    .is-dance .mc-all{animation:mcsway 1.2s ease-in-out infinite}@keyframes mcsway{0%,100%{transform:skewX(-6deg)}25%,75%{transform:scale(1.02,.965)}50%{transform:skewX(6deg)}}
    .is-dance .mc-head{transform-origin:400px 690px;animation:mcnod 1.2s ease-in-out .08s infinite}@keyframes mcnod{0%,100%{transform:rotate(-5deg)}50%{transform:rotate(5deg)}}
    .is-dance .mc-leaf{animation:mclag 1.2s ease-in-out .2s infinite}@keyframes mclag{0%,100%{transform:rotate(5deg)}50%{transform:rotate(-5deg)}}
    .is-dance .mc-arm-l{animation:mcgroove 1.2s ease-in-out infinite}.is-dance .mc-arm-r{animation:mcgroove 1.2s ease-in-out -.6s infinite}@keyframes mcgroove{0%,100%{transform:rotate(-9deg)}50%{transform:rotate(9deg)}}
    .is-point .mc-arm-l{animation:mcpoke 1.4s ease-in-out infinite}@keyframes mcpoke{0%,60%,100%{transform:none}15%{transform:translateX(6px)}32%{transform:translateX(-16px)}}
    .is-think .mc-head,.is-listen .mc-head{animation-name:mcmull;transform-origin:420px 690px}@keyframes mcmull{50%{transform:rotate(3deg)}}
    .is-talk .mc-t1{animation:mctalk .44s steps(1) infinite}.is-talk .mc-t2{animation:mctalk .44s steps(1) -.22s infinite}@keyframes mctalk{0%{opacity:1}50%,100%{opacity:0}}.mc-t2{opacity:0}
    .is-talk .mc-head{animation-duration:1.1s}
    .is-sleep .mc-body,.is-sleep .mc-head,.is-sleep .mc-leaf{animation-duration:5s}
    /* Walk: opposite arm and leg, the body rises as the legs pass. */
    .mc-leg-a,.mc-leg-b{transform-origin:380px 920px}.mc-swing-a,.mc-swing-b{transform-origin:390px 750px}
    .is-walk .mc-leg-a{animation:mcstep .84s ease-in-out infinite}.is-walk .mc-leg-b{animation:mcstep .84s ease-in-out -.42s infinite}@keyframes mcstep{0%,100%{transform:rotate(24deg)}25%{transform:translateY(0)}50%{transform:rotate(-24deg)}75%{transform:translateY(-22px)}}
    .is-walk .mc-swing-a{animation:mcswing .84s ease-in-out -.42s infinite}.is-walk .mc-swing-b{animation:mcswing .84s ease-in-out infinite}@keyframes mcswing{0%,100%{transform:rotate(30deg)}50%{transform:rotate(-30deg)}}
    .is-walk .mc-all{animation:mctread .42s ease-in-out infinite}@keyframes mctread{0%,100%{transform:translateY(5px)}50%{transform:translateY(-9px)}}
    .is-walk .mc-leaf{animation:mclag .84s ease-in-out infinite}
    .mc-enter{pointer-events:none;animation:mcenter 2.6s linear}@keyframes mcenter{from{transform:translateX(118%)}}
    .mc-enter .mc-leg-a,.mc-enter .mc-leg-b,.mc-enter .mc-swing-a,.mc-enter .mc-swing-b,.mc-enter .mc-leaf{animation-duration:.5s}.mc-enter .mc-leg-b,.mc-enter .mc-swing-a{animation-delay:-.25s}.mc-enter .mc-all{animation-duration:.25s}
    /* From the side, arms lift forward. */
    .view-side:is(.is-cheer,.is-dance) .mc-swing-b,.view-side-right:is(.is-cheer,.is-dance) .mc-swing-b{animation:mclift 1.15s ease-in-out infinite}
    .view-side:is(.is-hello,.is-cheer,.is-dance) .mc-swing-a,.view-side-right:is(.is-hello,.is-cheer,.is-dance) .mc-swing-a{animation:mclift 1.15s ease-in-out -.1s infinite}
    @keyframes mclift{0%,100%{transform:rotate(100deg)}50%{transform:rotate(122deg)}}
    .is-turning *{animation-play-state:paused!important}.is-turning svg{will-change:transform}
    .mc-pop{animation:mcpop 1.6s ease-in-out infinite}@keyframes mcpop{50%{transform:translateY(-10px)}}
    .mc-zzz{animation:mczzz 3s ease-in-out infinite}@keyframes mczzz{0%{opacity:.2;transform:translate(-14px,18px)}50%{opacity:1}100%{opacity:.2;transform:translate(16px,-18px)}}
    .mc-flap{transform-origin:310px 780px;animation:mcflap 1.5s ease-in-out infinite}.mc-flap-r{transform-origin:490px 780px}@keyframes mcflap{50%{transform:scaleX(.76)}}
    .mc-burst{animation:mcburst 2.6s ease-out infinite}@keyframes mcburst{0%{transform:scale(.1);opacity:0}15%{opacity:1}60%{transform:scale(1);opacity:1}100%{transform:scale(1.12) translateY(12px);opacity:0}}
    .mc-drip{animation:mcdrip 1.2s ease-in infinite}@keyframes mcdrip{0%{opacity:0}25%{opacity:1}100%{transform:translateY(56px);opacity:0}}
    .mc-tail{transform-origin:874px 1024px;animation:mctail 1.4s ease-in-out infinite}@keyframes mctail{50%{transform:rotate(-12deg)}}
    .mc-peck{transform-origin:842px 920px;animation:mcpeck 3.6s ease-in-out infinite}@keyframes mcpeck{0%,58%,100%{transform:none}68%,84%{transform:rotate(-9deg)}76%{transform:rotate(4deg)}}
    .mc-spin{animation:mcspin 5s linear infinite}@keyframes mcspin{to{transform:rotate(360deg)}}
    .mc-fly{animation:mcfly .5s ease-in-out infinite alternate}@keyframes mcfly{to{transform:scaleX(.62)}}
    .mc-cloud{animation:mccloud 26s ease-in-out infinite alternate}@keyframes mccloud{to{transform:translateX(-90px)}}
    .brand .mascot{width:58px;height:46px}
    .hero.mc-hero{background:#c4f7f1;aspect-ratio:1430/573;color:#0f4a22}.hero.mc-hero:before{display:none}
    .mc-hero h1{text-shadow:none}.mc-hero h1 span{color:#c2410c}.mc-hero .intro{padding-top:clamp(20px,3.6vw,54px)}
    .mc-hero .btn{background:#0f4a22;color:#fff}.mc-hero .ask{background:#fff;color:#0f4a22;border-color:#0f4a22}
    .mc-scene{position:absolute;inset:auto 0 0;aspect-ratio:1430/573}.mc-bg{position:absolute;left:0;top:0;width:100%;height:100%}
    .mc-me{position:absolute;left:53.2%;top:1.75%;width:28.9%;height:86%;border-radius:40%}
    button.mc-me:hover,button.mc-me:active,button.mb-me:hover,button.mb-me:active{transform:none}
    .mc-tag{position:absolute;left:50%;bottom:82px;min-height:44px;translate:-50% 0;background:#fff;color:#0f4a22;border:3px solid #0f4a22;border-radius:30px;padding:0 16px;display:flex;align-items:center;gap:8px;font:700 19px Fredoka,Nunito,sans-serif;white-space:nowrap}
    .mc-tag .ic{width:18px;height:18px}
    .mc-name{display:grid;gap:14px;text-align:center}.mc-name p{margin:0}
    .mc-name input{background:#fff;color:#101831;border:0;border-radius:18px;padding:14px;font:700 26px Fredoka,Nunito,sans-serif;text-align:center;width:100%}
    .mc-ideas{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}.mc-ideas button{background:#33446f;border-radius:22px;padding:0 16px}
    .mb header{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:18px}.mb-coins{color:#ffd664;font-size:22px}
    .mb-layout{display:grid;grid-template-columns:1fr 1.15fr;gap:24px;align-items:start}
    .mb-side{position:sticky;top:12px;z-index:5}
    .mb-stage{position:relative;height:min(560px,68vh,44vw);border-radius:32px;overflow:hidden;background:radial-gradient(ellipse 90% 46% at 50% 104%,#8fd43c 98%,transparent),linear-gradient(#a9ecff,#d9fff6)}
    .mb-me{position:absolute;top:28px;bottom:150px;left:50%;aspect-ratio:930/1110;translate:-50% 0}
    .mb-turn{position:absolute;top:44%;left:14px;width:56px;height:56px;border-radius:50%;background:#fff;color:#0f4a22;display:grid;place-items:center;border:3px solid #0f4a22}.mb-turn+.mb-turn{left:auto;right:14px}.mb-turn+.mb-turn .ic{transform:scaleX(-1)}.mb-turn .ic{width:28px;height:28px}
    .mb-bar{position:absolute;inset:auto 0 0;min-height:72px;display:flex;align-items:center;justify-content:center;text-align:center;gap:12px;color:#0f4a22;padding:8px 12px;font-size:20px}
    .mb-bar:has(button){background:#fff}.mb-bar .btn{background:#0f4a22;color:#fff;min-height:48px;padding:8px 20px;white-space:nowrap}.mb-no{color:#0f4a22;text-decoration:underline;font-size:16px;white-space:nowrap}
    .mb-moves{display:flex;gap:8px;margin-top:12px}.mb-moves button{flex:1;background:#26345d;border-radius:18px;font:700 17px Fredoka,Nunito,sans-serif;min-height:48px}.mb-moves [aria-pressed=true]{background:#bbff55;color:#101831}
    .mb-tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:16px}
    .mb-tabs button{position:relative;background:#26345d;color:#fff;border-radius:20px;padding:8px 4px;display:grid;justify-items:center;gap:2px;font:700 18px Fredoka,Nunito,sans-serif}.mb-tabs svg{height:38px;width:90%}
    .mb-tabs [aria-pressed=true]{background:#bbff55;color:#101831}.mb-tabs .is-worn:after{content:'';position:absolute;top:8px;right:8px;width:12px;height:12px;border-radius:50%;background:#ffd62e;border:2px solid #101831}
    .mb-spot{display:grid;grid-template-columns:1fr 1fr;gap:14px}.mb-spot[hidden]{display:none}
    .mb-spot button{color:#101831;border-radius:24px;padding:12px 10px;display:grid;justify-items:center;gap:3px;border:5px solid transparent}
    .mb-spot button svg{height:clamp(76px,9vw,124px);width:100%}.mb-shop strong{font-size:20px}.mb-spot span{font-size:17px}
    .mb-shop .is-on{border-color:#bbff55;box-shadow:0 0 0 3px #101831 inset}.mb-shop .is-try{border-color:#fff}
    .mb-board{background:#1b284d;border-radius:26px;padding:22px;margin-top:22px}.mb-board p{margin:8px 0;color:#d6dfff}
    .mb-board ol{list-style:none;display:grid;gap:4px;padding:0;margin:0}.mb-board li{padding:10px 12px;display:grid;grid-template-columns:auto 1fr auto;gap:12px}.mb-you{background:#bbff55;color:#101831;border-radius:16px}
    @media(max-width:930px){.mc-hero h1{font-size:7vw}
      .mb-layout{grid-template-columns:1fr;gap:16px}.mb-side{background:var(--navy);padding-bottom:10px;border-radius:0 0 26px 26px;top:0}.mb-stage{height:min(360px,40vh)}.mc-tag{bottom:62px;font-size:16px}.mb-bar{min-height:58px;font-size:18px}.mb-me{top:20px;bottom:114px}.mb-moves{gap:6px;margin-top:8px}.mb-moves button{font-size:15px;min-height:44px}}
    @media(max-width:680px){
      .hero.mc-hero{aspect-ratio:auto}.mc-hero .intro{padding:23px 10px 82vw}.mc-hero h1{font-size:clamp(46px,12.8vw,68px)}
      .mc-hero .cta{margin-top:14px;flex-wrap:wrap}.mc-scene{aspect-ratio:800/573;inset:auto -13% 0}.mc-bg{width:178.75%;left:-70%}.mc-branch{display:none}
      .mc-me{left:25.1%;width:51.6%}
      .brand .mascot{width:42px;height:34px}.mb-shop strong{font-size:17px}.mb-spot{gap:12px}.mb-tabs{gap:6px}.mb-tabs button{font-size:15px;border-radius:16px}.mb-tabs svg{height:30px}}
  </style>`)
})()
