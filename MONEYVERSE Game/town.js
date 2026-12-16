/* Coordinates describe the same town for drawing, collision, and interaction. */
const MoneyverseTown = (() => {
  const width = 2000;
  const height = 720;
  const spawn = { x: 362, y: 400 };
  const radius = 10;
  const range = 47;
  const speed = 178;
  const buildings = [
    { id: 'business', name: 'Business District', person: 'Business Owner', x: 62, y: 61, w: 180, h: 110, roof: '#a75e41', wall: '#ffe6bd', outfit: '#a04c37', skin: '#e8ad76' },
    { id: 'bank', name: 'Bank', person: 'Banker', x: 310, y: 61, w: 180, h: 110, roof: '#626998', wall: '#e9e3f8', outfit: '#544e8b', skin: '#b87c55' },
    { id: 'exchange', name: 'Stock Exchange', person: 'Investment Advisor', x: 558, y: 61, w: 180, h: 110, roof: '#2b7778', wall: '#c9efdf', outfit: '#226c65', skin: '#f2c49b' },
    { id: 'newsroom', name: 'Newsroom', person: 'Editor', x: 916, y: 61, w: 180, h: 110, roof: '#546b88', wall: '#e1edf6', outfit: '#435977', skin: '#d99d73' },
    { id: 'market', name: 'Market Hall', person: 'Market Manager', x: 1192, y: 61, w: 180, h: 110, roof: '#b16b36', wall: '#ffe9ad', outfit: '#83512b', skin: '#b58462' },
    { id: 'library', name: 'Community Library', person: 'Librarian', x: 866, y: 370, w: 184, h: 110, roof: '#687649', wall: '#f0e9c7', outfit: '#6d4e75', skin: '#ab6f4e' },
    { id: 'farmers', name: 'Farmers Market', person: 'Farmers Market Grower', x: 1490, y: 61, w: 186, h: 110, roof: '#477754', wall: '#f4dfac', outfit: '#587848', skin: '#b47b52', stall: true },
    { id: 'makers', name: 'Makers Market', person: 'Makers Market Organizer', x: 1776, y: 61, w: 186, h: 110, roof: '#925849', wall: '#eed5b0', outfit: '#565882', skin: '#daaa7d', stall: true },
  ].map(site => ({ ...site, doorX: site.x + site.w / 2, doorY: site.y + site.h + 6, npcY: site.y + site.h + 51 }));
  const center = { id: 'town', name: 'Town Center', x: 400, y: 360 };
  const trees = [
    [30, 70], [275, 89], [526, 99], [773, 72], [104, 380], [163, 415], [251, 369], [549, 372], [635, 414], [724, 376],
    [830, 118], [881, 204], [1146, 109], [1412, 112], [1409, 214], [775, 496],
    [184, 497], [246, 555], [110, 594], [45, 673], [318, 680], [496, 506], [579, 674],
    [817, 674], [1082, 673], [1264, 667], [1404, 652], [1171, 373], [1344, 365], [1400, 462],
    [1457, 103], [1727, 107], [1980, 156], [1481, 447], [1562, 523], [1745, 468], [1921, 440], [1979, 539],
    [1502, 672], [1741, 663], [1954, 671],
  ];
  const pool = { x: 1122, y: 400, w: 250, h: 124 };
  const coffeeStand = { id: 'coffee', name: 'Coffee Stand', x: 1047, y: 535 };
  const coffeeCounter = { x: coffeeStand.x - 24, y: coffeeStand.y - 27, w: 48, h: 19 };
  const paydayCounter = { id: 'payday', name: 'Payday Counter', x: 817, y: 225 };
  const paydayBooth = { x: paydayCounter.x - 45, y: paydayCounter.y - 61, w: 90, h: 54 };
  const wayfinding = [
    { x: 700, y: 322, text: 'Market Row & Square →' },
    { x: 1042, y: 340, text: '↓ Library & Pond Park' },
    { x: 1190, y: 548, text: 'Pool ↑' },
    { x: 676, y: 570, text: '← Town Center' },
    { x: 1354, y: 322, text: 'Market Square →' },
    { x: 1725, y: 320, text: '← Farmers   Makers →' },
  ];
  const secrets = [
    { id: 'acorn-ledger', secret: true, x: 133, y: 403, color: '#956c42', title: 'The Acorn Ledger', text: 'A squirrel’s ledger lists one acorn in, one acorn out, and a note: “Diversify into walnuts.”' },
    { id: 'money-tree', secret: true, x: 521, y: 127, color: '#4e7744', title: 'The Money Tree', text: 'A tiny plaque reads: “First official money tree.” It appears to grow leaves exactly like the other trees.' },
    { id: 'extra-month', secret: true, x: 765, y: 424, color: '#b49970', title: 'The Extra Month', text: 'You find a receipt dated Month 13. Someone penciled “one more round?” on the back.' },
    { id: 'duck-bond', secret: true, x: 1320, y: 547, color: '#597890', title: 'The Duck Bond', text: 'Someone issued a bond that pays in breadcrumbs. The ducks are asking for a better yield.' },
    { id: 'buried-budget', secret: true, x: 735, y: 656, color: '#9a6648', title: 'The Buried Budget', text: 'A time capsule holds a budget with three lines: snacks, more snacks, and emergency snacks.' },
  ];
  const guide = { id: 'guide', name: 'Town Guide', x: 490, y: 436 };
  const places = Object.fromEntries([center, guide, paydayCounter, coffeeStand,
    ...buildings.map(site => ({ id: site.id, name: site.name, x: site.doorX, y: site.npcY, roof: site.y })),
  ].map(place => [place.id, place]));
  const targets = [center, coffeeStand, paydayCounter, ...buildings.map(site => ({ id: site.id, name: site.person, x: site.doorX, y: site.npcY, doorY: site.doorY })), ...secrets];
  const testLocations = Object.fromEntries([
    { ...center, position: { x: center.x, y: center.y + 30 } },
    { ...paydayCounter, position: { x: paydayCounter.x, y: paydayCounter.y + 30 } },
    { ...coffeeStand, position: { x: coffeeStand.x, y: coffeeStand.y + 26 } },
    ...buildings.map(site => ({ id: site.id, name: site.name, position: { x: site.doorX, y: site.npcY + 30 } })),
    { id: 'pool', name: 'Pool entrance', position: { x: pool.x + pool.w / 2, y: pool.y - 14 } },
  ].map(({ id, name, position }) => [id, { name, position }]));
  const solids = [
    coffeeCounter,
    paydayBooth,
    ...buildings,
    ...buildings.map(({ doorX: x, npcY: y }) => ({ x: x - 11, y: y - 11, w: 22, h: 16 })),
    ...trees.map(([x, y]) => ({ x: x - 17, y: y - 14, w: 34, h: 20 })),
    { x: center.x - 26, y: center.y - 14, w: 52, h: 15 },
  ];
  const directions = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const movement = { w: 'up', a: 'left', s: 'down', d: 'right', arrowup: 'up', arrowleft: 'left', arrowdown: 'down', arrowright: 'right' };

  // The main road has two branches, one to the square and one to Library Walk.
  // Every stop leaves the normal entrance and its conversation range clear.
  const mainY = 270;
  const walkY = 584;
  const crossingX = 830;
  const stops = {
    welcome: { x: spawn.x + 40, y: spawn.y },
    town: { x: guide.x, y: guide.y },
    payday: { x: paydayCounter.x - 60, y: mainY },
    coffee: { x: coffeeStand.x + 45, y: walkY },
    ...Object.fromEntries(buildings.map(site => [site.id, site.id === 'library'
      ? { x: site.doorX - 55, y: walkY }
      : { x: site.doorX + 60, y: mainY }])),
  };

  function guidePosition(point) {
    const { x, y } = point ?? {};
    const valid = Number.isFinite(x) && Number.isFinite(y) && (
      (y === mainY && x >= stops.business.x && x <= stops.makers.x) ||
      (x === guide.x && y >= mainY && y <= guide.y) ||
      (y === spawn.y && x >= stops.welcome.x && x <= guide.x) ||
      (x === crossingX && y >= mainY && y <= walkY) ||
      (y === walkY && x >= crossingX && x <= stops.coffee.x)
    );
    return valid ? { x, y } : { x: guide.x, y: guide.y };
  }

  function guidePath(from, end) {
    const path = [];
    let { x, y } = from;
    function leg(nextX, nextY) {
      if (x === nextX && y === nextY) return;
      x = nextX;
      y = nextY;
      path.push({ x, y });
    }
    // Enter and leave the meeting spot from the right, clear of the Town Center sign.
    if (y === spawn.y && x < guide.x) {
      if (end === stops.welcome) {
        leg(end.x, end.y);
        return path;
      }
      leg(guide.x, y);
    }
    // A skipped step or a new pin can change the route halfway down any road.
    if (y === walkY && end.y !== walkY) leg(crossingX, walkY);
    const turn = end === stops.welcome ? guide.x : end.y === walkY ? crossingX : end.x;
    if (x !== turn && !(y === walkY && end.y === walkY)) {
      leg(x, mainY);
      leg(turn, mainY);
    }
    leg(x, end.y);
    leg(end.x, end.y);
    return path;
  }

  function createWalker(saved) {
    const actor = { ...guide, ...guidePosition(saved), facing: 'down', stop: null, walking: false };
    let path = [];
    let goalSite;

    function setRoute(site) {
      if (site === goalSite) return;
      goalSite = site;
      // Marking the guide on the map asks them to wait where they are.
      path = site === 'guide' ? [] : guidePath(actor, stops[site] ?? stops.town);
      actor.walking = path.length > 0;
      actor.stop = actor.walking || site === 'guide' ? null : site;
      if (!actor.walking) actor.facing = 'down';
    }

    function advance(seconds) {
      if (!actor.walking) return;
      let distance = seconds * (goalSite === 'welcome' ? 82 : 148);
      while (path.length && distance > 0) {
        const goal = path[0];
        const dx = goal.x - actor.x;
        const dy = goal.y - actor.y;
        const remaining = Math.abs(dx) + Math.abs(dy);
        actor.facing = dx ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
        if (distance < remaining) {
          actor.x += Math.sign(dx) * distance;
          actor.y += Math.sign(dy) * distance;
          return;
        }
        actor.x = goal.x;
        actor.y = goal.y;
        path.shift();
        distance -= remaining;
      }
      if (!path.length) {
        actor.walking = false;
        actor.stop = goalSite;
        actor.facing = goalSite === 'welcome' ? 'left' : 'down';
      }
    }

    return { actor, setRoute, advance };
  }

  function inPool({ x, y }) {
    return x >= pool.x && x < pool.x + pool.w && y >= pool.y && y < pool.y + pool.h;
  }

  function touches(x, y, rect) {
    const nearestX = Math.max(rect.x, Math.min(x, rect.x + rect.w));
    const nearestY = Math.max(rect.y, Math.min(y, rect.y + rect.h));
    return (x - nearestX) ** 2 + (y - nearestY) ** 2 < radius ** 2;
  }

  function walkable(x, y) {
    if (x < radius || x > width - radius || y < radius || y > height - radius) return false;
    return !solids.some(rect => touches(x, y, rect));
  }

  function positionOrSpawn(position) {
    if (!Number.isFinite(position?.x) || !Number.isFinite(position?.y)) return { ...spawn };
    const { x, y } = position;
    if (walkable(x, y)) return { x, y };
    // Move older saves that land inside a newer storefront to its entrance.
    if (touches(x, y, coffeeCounter)) return { x: coffeeStand.x, y: coffeeStand.y + 8 };
    if (touches(x, y, paydayBooth)) return { x: paydayCounter.x, y: paydayCounter.y + 8 };
    return { ...spawn };
  }

  function move(position, dx, dy, distance, actor) {
    const length = Math.hypot(dx, dy);
    if (!length || distance <= 0) return position;
    const steps = Math.ceil(distance / (radius / 2));
    const stepX = dx * distance / (length * steps);
    const stepY = dy * distance / (length * steps);
    let { x, y } = position;
    function canStep(nx, ny) {
      if (!walkable(nx, ny)) return false;
      // A passing guide must never pin the player against a wall.
      if (!actor || actor.walking) return true;
      const gap = Math.hypot(nx - actor.x, ny - actor.y);
      return gap >= 22 || gap > Math.hypot(x - actor.x, y - actor.y);
    }
    for (let step = 0; step < steps; step++) {
      if (canStep(x + stepX, y)) x += stepX;
      if (canStep(x, y + stepY)) y += stepY;
    }
    return { x, y };
  }

  function nearby({ x, y }, actor = guide) {
    const distanceToGuide = Math.hypot(x - actor.x, y - actor.y);
    let nearest = distanceToGuide < range ? actor : null;
    let best = Math.min(range, distanceToGuide);
    for (const target of targets) {
      const byNpc = Math.hypot(x - target.x, y - target.y);
      // Doors are also service entrances when approached from outside, in front.
      const byDoor = target.doorY && y >= target.doorY ? Math.hypot(x - target.x, y - target.doorY) : Infinity;
      const distance = Math.min(byNpc, byDoor);
      if (distance < best && (!target.secret || distance < 23)) {
        best = distance;
        nearest = target;
      }
    }
    return nearest;
  }

  function districtAt({ x, y }) {
    if (x >= 1440) return 'Market Square';
    if (x < 800) return y < 460 ? 'Downtown' : 'South Walk';
    if (y < 350) return 'Market Row';
    return x < 1100 ? 'Library Walk' : 'Pond Park';
  }

  function guideLabelY(actor, player) {
    if (actor.y >= spawn.y && actor.x >= stops.welcome.x && actor.x <= guide.x) return actor.y + 6;
    const close = Math.abs(player.x - actor.x) < 56 && Math.abs(player.y - actor.y) < 56;
    return close ? Math.min(player.y - 70, actor.y - 54) : actor.y - 54;
  }

  function draw(ctx, terrain, view, player, facing, stride, target, deliveryTo, actor = guide, guideStep = 0) {
    const box = (color, x, y, w, h) => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), w, h);
    };
    const label = (text, x, y, color, size = 14) => {
      ctx.fillStyle = color;
      ctx.font = `700 ${size}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(text, x, y);
    };
    const shadow = (x, y, w, h) => {
      ctx.beginPath();
      ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#28442d32';
      ctx.fill();
    };

    ctx.save();
    ctx.translate(-view.x, -view.y);
    ctx.drawImage(terrain, 0, 0);

    function house(site) {
      const { x, y, w, h, roof, wall, doorX } = site;
      box('#28442d32', x + 5, y + h - 6, w, 15);
      box(wall, x + 6, y + 44, w - 12, h - 44);
      box('#00000014', x + 6, y + 48, w - 12, 8);
      box(roof, x + 8, y, w - 16, 43);
      box(roof, x - 3, y + 7, w + 6, 42);
      box('#00000019', x - 3, y + 42, w + 6, 7);
      box('#ffffff27', x + 13, y + 8, w - 26, 3);
      box('#fff8e9', x + 16, y + 59, w - 32, 22);
      label(site.name, doorX, y + 75, '#213729', 13);
      for (const side of [-1, 1]) {
        box('#43655c', doorX + side * 45 - 11, y + 89, 22, 14);
        box('#c9e4da', doorX + side * 45 - 9, y + 91, 18, 10);
        box('#43655c', doorX + side * 45, y + 89, 2, 14);
        if (site.id === 'market') {
          const crateX = doorX + side * 45 - 15;
          for (const dx of [3, 11, 19]) {
            box(side < 0 ? '#b74432' : '#57823d', crateX + dx, y + 99, 7, 5);
            box('#51713e', crateX + dx + 3, y + 97, 2, 3);
          }
          box('#986638', crateX, y + 104, 30, 5);
        }
      }
      box('#3a4841', doorX - 10, y + 87, 20, 23);
      box('#e7cf88', doorX + 4, y + 99, 2, 2);
    }

    function marketStall(site) {
      const { x, y, w, h, doorX, roof, wall } = site;
      shadow(doorX, y + h, w / 2, 8);
      box('#926f48', x + 12, y + 30, w - 24, 68);
      box(wall, x + 16, y + 34, w - 32, 57);
      for (const offset of [12, w - 17]) box('#725639', x + offset, y + 32, 5, 73);
      box(roof, x + 8, y + 5, w - 16, 13);
      box(roof, x + 3, y + 14, w - 6, 14);
      for (let i = 0; i < 10; i++) {
        const stripe = i % 2 ? '#fff2ca' : roof;
        box(stripe, x + 3 + i * 18, y + 21, 18, 15);
        box(stripe, x + 5 + i * 18, y + 36, 14, 5);
      }
      box('#fff8e9', x + 22, y + 45, w - 44, 18);
      label(site.name, doorX, y + 58, '#27392d', 13);
      if (site.id === 'farmers') {
        for (const dx of [26, 43, 60]) {
          box('#a56847', x + dx, y + 75, 12, 10);
          box('#55844f', x + dx + 4, y + 65, 4, 11);
          box('#739858', x + dx, y + 68, 12, 4);
        }
        for (const dx of [109, 124, 139]) {
          box('#b67e47', x + dx, y + 72, 10, 14);
          box('#f4ca80', x + dx + 2, y + 69, 7, 13);
          box('#c89456', x + dx + 3, y + 73, 5, 2);
        }
      } else {
        for (const dx of [31, 55]) {
          ctx.strokeStyle = '#424c52';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(x + dx, y + 78, 7, 0, Math.PI * 2);
          ctx.stroke();
        }
        box('#557f83', x + 31, y + 74, 24, 3);
        box('#435864', x + 50, y + 68, 4, 8);
        for (const [dx, color] of [[111, '#5c8989'], [125, '#b86455'], [139, '#b58e43']]) {
          box(color, x + dx, y + 68, 12, 17);
          box('#f5e9c9', x + dx + 2, y + 72, 8, 3);
        }
      }
      box('#755537', x + 10, y + 85, w - 20, 7);
      box('#ae8055', x + 15, y + 92, w - 30, 13);
      box('#d7b787', x + 22, y + 96, w - 44, 3);
    }

    function parcel(x, y) {
      box('#694526', x, y, 14, 11);
      box('#cd935c', x + 1, y + 1, 12, 8);
      box('#f6db91', x + 6, y + 1, 3, 8);
    }

    function drawPaydayCounter() {
      const { x, y, w, h } = paydayBooth;
      const centerX = paydayCounter.x;
      shadow(centerX, y + h, 46, 8);
      box('#f1e5c9', x, y + 11, w, h - 11);
      box('#5f6052', x + 3, y, w - 6, 15);
      box('#b1a57d', x - 2, y + 10, w + 4, 5);
      box(target?.id === paydayCounter.id ? '#173b2e' : '#fff8e9', x + 4, y + 18, w - 8, 16);
      label(paydayCounter.name, centerX, y + 29, target?.id === paydayCounter.id ? '#fff8e9' : '#213729', 10);
      box('#486157', centerX - 23, y + 37, 46, 12);
      box('#b6d2c1', centerX - 20, y + 39, 40, 7);
      box('#486157', centerX - 1, y + 37, 2, 12);
      box('#765b3b', centerX - 25, y + 47, 50, 5);
    }

    function drawCoffeeStand() {
      const { x, y } = coffeeStand;
      shadow(x, y - 4, 27, 7);
      box('#77523f', x - 24, y - 41, 3, 31);
      box('#77523f', x + 21, y - 41, 3, 31);
      box('#ab754f', x - 24, y - 23, 48, 15);
      box('#5f3a2d', x - 26, y - 27, 52, 5);
      box('#f6d58e', x - 26, y - 47, 52, 12);
      for (const stripe of [-26, -10, 6, 22]) box('#bf7558', x + stripe, y - 47, stripe === 22 ? 4 : 8, 12);
      box('#e9dac4', x + 9, y - 34, 5, 7);
      box('#e9dac4', x + 14, y - 32, 2, 3);
      if (target?.id === coffeeStand.id) {
        box('#173b2e', x - 32, y - 65, 64, 14);
        label('Coffee Stand', x, y - 55, '#fff8e9', 9);
      }
    }

    function tree(x, y) {
      shadow(x, y + 2, 20, 7);
      box('#74543a', x - 4, y - 11, 8, 12);
      box('#4e7744', x - 14, y - 38, 28, 29);
      box('#4e7744', x - 19, y - 32, 38, 15);
      box('#729652', x - 12, y - 36, 21, 12);
      box('#9ab56a', x - 7, y - 34, 11, 4);
    }

    function person(x, y, outfit, skin, direction = 'down', step = 0, you = false) {
      if (you && inPool({ x, y })) {
        box('#c5e8df', x - 13, y - 4, 26, 2);
        box('#aed9d1', x - 8 + step, y + 1, 16, 2);
      } else {
        shadow(x, y, 12, 5);
        box('#293a31', x - 7, y - 5 + step, 5, 5);
        box('#293a31', x + 2, y - 5 - step, 5, 5);
      }
      box('#234239', x - 10, y - 18, 20, 13);
      box(outfit, x - 8, y - 18, 16, 12);
      box(skin, x - 7, y - 31, 14, 13);
      box(you ? '#2c4352' : '#564331', x - 8, y - 33, 16, direction === 'up' ? 12 : 5);
      if (direction !== 'up') {
        const offset = direction === 'left' ? -3 : direction === 'right' ? 3 : 0;
        box('#263331', x - 4 + offset, y - 24, 2, 2);
        box('#263331', x + 2 + offset, y - 24, 2, 2);
      }
      if (you) {
        if (deliveryTo) parcel(x + 3, y - 14);
        const besideGuide = Math.abs(x - actor.x) < 28 && y >= actor.y && y - actor.y < 56;
        const nearSign = Math.abs(x - center.x) < 66 && y >= center.y && y <= center.y + 54;
        const tagY = besideGuide || nearSign ? y + 5 : y - 51;
        box('#204156', x - 15, tagY, 30, 14);
        label('YOU', x, tagY + 11, '#ffffff', 9);
      }
    }

    const layer = [
      ...buildings.map(site => ({ y: site.y + site.h, paint: () => site.stall ? marketStall(site) : house(site) })),
      ...trees.map(([x, y]) => ({ y, paint: () => tree(x, y) })),
      ...buildings.map(site => ({ y: site.npcY, paint: () => {
        person(site.doorX, site.npcY, site.outfit, site.skin);
        const active = target?.id === site.id;
        const w = site.person.length * 6 + 15;
        box(active ? '#173b2e' : '#fff8e9', site.doorX - w / 2, site.npcY - 51, w, 15);
        label(site.person, site.doorX, site.npcY - 40, active ? '#ffffff' : '#213729', 10);
        if (site.id === deliveryTo) {
          box('#664c32', site.doorX + 20, site.npcY - 30, 3, 23);
          box('#fff1bc', site.doorX + 20, site.npcY - 32, 22, 16);
          parcel(site.doorX + 24, site.npcY - 30);
        }
      } })),
      ...wayfinding.map(({ x, y, text }) => ({ y, paint: () => {
        const w = text.length * 6 + 14;
        box('#70583c', x - 2, y - 12, 4, 15);
        box('#f3e5bf', x - w / 2, y - 29, w, 17);
        label(text, x, y - 17, '#453922', 10);
      } })),
      { y: actor.y, paint: () => {
        const { x, y, facing = 'down' } = actor;
        const side = facing === 'left' ? -1 : facing === 'right' ? 1 : 0;
        person(x, y, '#eeb643', '#ba8057', facing, guideStep);
        box('#174a41', x - 8, y - 35, 16, 6);
        box('#174a41', x - 10 + side * 3, y - 30, 20, 3);
        if (facing !== 'up') box('#ffde69', x - 1 + side * 4, y - 34, 3, 3);
        if (actor.stop === 'welcome') {
          box('#eeb643', x - 14, y - 17, 6, 4);
          box('#ba8057', x - 15, y - 22, 4, 6);
        }
      } },
      { y: center.y, paint: () => {
        box('#70583c', center.x - 18, center.y - 9, 5, 11);
        box('#70583c', center.x + 13, center.y - 9, 5, 11);
        box(target?.id === 'town' ? '#173b2e' : '#765b3b', center.x - 50, center.y - 28, 100, 22);
        label(center.name, center.x, center.y - 13, '#fff8e9', 12);
      } },
      { y: coffeeCounter.y + coffeeCounter.h, paint: drawCoffeeStand },
      { y: paydayBooth.y + paydayBooth.h, paint: drawPaydayCounter },
      { y: player.y, paint: () => person(player.x, player.y, '#337eb6', '#f2bf91', facing, stride, true) },
    ];
    layer.sort((a, b) => a.y - b.y).forEach(item => item.paint());
    // Keep the name visible when the player comes alongside the guide.
    const labelY = guideLabelY(actor, player);
    const talking = target?.id === 'guide';
    const nextToPlayer = labelY > actor.y && Math.abs(player.y - actor.y) < 18 && Math.abs(player.x - actor.x) < 58;
    const labelX = nextToPlayer ? player.x + (actor.x < player.x ? -58 : 58) : actor.x;
    box(talking ? '#173b2e' : '#ffe585', labelX - 38, labelY, 76, 16);
    label(guide.name, labelX, labelY + 12, talking ? '#ffffff' : '#23352c', 10);
    ctx.restore();
  }

  function createTerrain() {
    const terrain = document.createElement('canvas');
    terrain.width = width;
    terrain.height = height;
    const ctx = terrain.getContext('2d');
    const box = (color, x, y, w, h) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    };
    const path = (x, y, w, h) => {
      box('#cdbd89', x, y, w, h);
      box('#e9dbb3', x + 3, y + 3, w - 6, h - 6);
    };

    box('#cfdfa9', 0, 0, width, height);
    box('#bfd5a0', 0, 463, width, height - 463);
    box('#dce5ae', 794, 22, width - 794, 298);
    box('#b5d1a2', 1094, 353, 318, 215);
    box('#c4c594', 1440, 37, width - 1458, 308);
    box('#e8ddbb', 1445, 42, width - 1468, 298);
    for (let x = 1455; x < width - 30; x += 46) {
      for (let y = 56; y < 340; y += 34) box('#ddd0aa', x + (y % 3) * 5, y, 15, 2);
    }
    box('#b9ce97', 0, 0, width, 22);
    box('#abc695', 0, height - 16, width, 16);
    for (let i = 0; i < 235; i++) {
      const x = (i * 173 + 29) % width;
      const y = (i * 281 + 41) % height;
      box(i % 4 === 0 ? '#ecedb9' : '#bbd397', x, y, 6, 2);
    }

    path(0, 247, width, 73);
    path(369, 415, 62, 191);
    path(369, 568, width - 369, 57);
    path(paydayCounter.x - 22, paydayBooth.y + paydayBooth.h, 44, 33);
    path(803, 317, 54, 254);
    path(1085, 317, 34, 254);
    path(1699, 317, 48, 255);
    for (const site of buildings) {
      const { doorX, y, h, id } = site;
      const roadY = id === 'library' ? 571 : 251;
      path(doorX - 27, y + h - 1, 54, roadY - y - h + 1);
    }
    path(303, 317, 194, 119);
    box('#f1e6c6', 307, 320, 186, 112);
    for (let x = 16; x < width; x += 52) box('#dfcea8', x, 279, 27, 3);
    for (let x = 392; x < width; x += 70) box('#dfcea8', x, 596, 28, 2);

    const { x, y, w, h } = pool;
    box('#9ab78e', x - 6, y - 6, w + 12, h + 12);
    box('#5b9b9d', x, y, w, h);
    box('#79b2b0', x + 7, y + 7, w - 14, h - 14);
    for (let i = 0; i < 7; i++) {
      box('#a9d5c7', x + 23 + i * 29, y + 24 + (i * 17) % 66, 19, 2);
    }
    const poolSteps = x + w / 2 - 12;
    for (let step = 0; step < 3; step++) {
      box('#cce4d7', poolSteps, y + h - 17 + step * 6, 24, 3);
    }
    for (const [benchX, benchY] of [[1155, 549], [765, 639], [1387, 390], [1517, 327], [1880, 327]]) {
      box('#795f3f', benchX - 14, benchY - 6, 28, 8);
      box('#c09463', benchX - 14, benchY - 7, 28, 3);
      box('#795f3f', benchX - 11, benchY + 2, 4, 4);
      box('#795f3f', benchX + 7, benchY + 2, 4, 4);
    }

    for (const { x: secretX, y: secretY, color } of secrets) {
      box(color, secretX - 4, secretY - 5, 8, 6);
      box('#ede0b9', secretX - 2, secretY - 4, 4, 2);
    }
    return terrain;
  }

  function overview(canvas, position, actor = guide) {
    canvas.width = width;
    canvas.height = height;
    const player = positionOrSpawn(position);
    draw(canvas.getContext('2d'), createTerrain(), { x: 0, y: 0 }, player, 'down', 0, null, null, actor);
    return { ...player, district: districtAt(player) };
  }

  function mount(stage, { position, guideAt, deliveryTo, active, speedMultiplier, onInteract, onPosition, onEnterPool }) {
    const canvas = stage.querySelector('canvas');
    const arrow = stage.querySelector('.route-arrow');
    const hello = stage.querySelector('.guide-hello');
    const walker = createWalker(guideAt);
    const actor = walker.actor;
    let destination;
    let guideSite;
    let previousGuideStatus;
    let greeting;
    let lastGuide = { x: actor.x, y: actor.y };
    const prompt = stage.querySelector('#town-prompt');
    const district = stage.querySelector('#town-district');
    const interactButton = stage.querySelector('[data-action="interact"]');
    const touch = window.matchMedia('(pointer: coarse)');
    const ctx = canvas.getContext('2d');
    const terrain = createTerrain();
    let viewWidth = canvas.width;
    let viewHeight = canvas.height;
    const controls = new AbortController();
    const { signal } = controls;
    const held = new Map();
    let player = positionOrSpawn(position);
    let checkpoint = player;
    let target;
    let facing = 'down';
    let frame = 0;
    let lastTime = 0;
    let lastCheckpoint = 0;

    function updateTarget(refreshPrompt = false) {
      if (greeting) return;
      const next = nearby(player, actor);
      const status = !guideSite || guideSite === 'guide' ? '' : actor.walking ? 'Follow the Town Guide' : 'Talk to the Town Guide';
      if (status !== previousGuideStatus || refreshPrompt) {
        const indicator = stage.querySelector('[data-guide-status]');
        if (indicator) indicator.textContent = status;
        previousGuideStatus = status;
        refreshPrompt = true;
      }
      if (target === next && !refreshPrompt) return;
      target = next;
      interactButton.disabled = !target;
      const action = touch.matches ? 'Tap Interact' : 'Press E';
      prompt.textContent = !target ? 'Walk up to a person, door or sign.'
        : target === actor && actor.stop ? `${action} · Town Guide at ${places[actor.stop].name}`
        : target.secret ? `Something catches your eye. ${action} to inspect.` : `${action} · ${target.name}`;
    }

    function savePosition() {
      if (player.x === checkpoint.x && player.y === checkpoint.y &&
          actor.x === lastGuide.x && actor.y === lastGuide.y) return;
      checkpoint = player;
      lastGuide = { x: actor.x, y: actor.y };
      onPosition({ x: player.x, y: player.y }, lastGuide);
    }

    function positionArrow(view) {
      if (!destination) return;
      const { x, y, roof, id } = destination;
      const inset = 22;
      // Use the roof when it fits. On smaller screens point at the entrance instead.
      let marker = y - (id === 'town' ? 51 : 88);
      if (id === 'guide') {
        const labelY = guideLabelY(actor, player);
        marker = labelY > actor.y ? actor.y - 92 : labelY - 24;
      } else if (roof !== undefined) marker = roof - view.y > 46 ? roof - 24 : roof + 27;
      let left = x - view.x;
      let top = marker - view.y;
      let angle = 90;
      if (left < inset || left > viewWidth - inset || top < inset || top > viewHeight - inset) {
        const dx = x - player.x;
        const dy = y - player.y;
        const px = player.x - view.x;
        const py = player.y - view.y;
        const scale = Math.min(
          dx ? ((dx > 0 ? viewWidth - inset : inset) - px) / dx : Infinity,
          dy ? ((dy > 0 ? viewHeight - inset : inset) - py) / dy : Infinity,
        );
        // A nearby person may be visible even when the space above them isn't.
        if (scale >= 1) {
          left = x - view.x;
          top = Math.max(inset, y - view.y - 93);
        } else {
          left = px + dx * scale;
          top = py + dy * scale;
          angle = Math.atan2(dy, dx) * 180 / Math.PI;
        }
      }
      arrow.style.left = Math.max(inset, Math.min(viewWidth - inset, left)) / viewWidth * 100 + '%';
      arrow.style.top = Math.max(inset, Math.min(viewHeight - inset, top)) / viewHeight * 100 + '%';
      arrow.style.transform = 'translate(-50%, -50%) rotate(' + angle + 'deg)';
    }

    function paint(now = 0) {
      updateTarget();
      const currentDistrict = districtAt(player);
      if (district.textContent !== currentDistrict) district.textContent = currentDistrict;
      const clamp = (value, min, max) => Math.max(min, Math.min(value, max));
      let left = player.x - viewWidth / 2;
      let top = player.y - viewHeight / 2 - Math.max(0, (viewHeight - 340) * 0.6);
      // Frame both characters on small screens without losing sight of the player.
      if (guideSite && viewWidth < 600) {
        left = clamp(left, actor.x + 45 - viewWidth, actor.x - 45);
        left = clamp(left, player.x - viewWidth + 80, player.x - 80);
        top = clamp(top, actor.y + 22 - viewHeight, actor.y - 100);
        top = clamp(top, player.y - viewHeight + 22, player.y - 72);
      }
      const view = {
        x: Math.round(clamp(left, 0, width - viewWidth)),
        y: Math.round(clamp(top, 0, height - viewHeight)),
      };
      if (greeting && !actor.walking) {
        if (hello.hidden) {
          hello.hidden = false;
          prompt.textContent = 'Hi! I’m your Town Guide.';
        }
        hello.style.left = (actor.x - view.x + 23) / viewWidth * 100 + '%';
        hello.style.top = (actor.y - view.y - 20) / viewHeight * 100 + '%';
      }
      positionArrow(view);
      const stride = Math.floor(now / 110) % 2 ? 2 : -2;
      draw(ctx, terrain, view, player, facing, held.size ? stride : 0, target, deliveryTo,
        actor, actor.walking && now ? stride : 0);
    }

    function resize() {
      const { clientWidth, clientHeight } = canvas;
      if (!clientWidth || !clientHeight) return;
      const unitsPerPixel = Math.min(width / clientWidth, height / clientHeight, Math.max(1, 360 / clientWidth));
      viewWidth = Math.round(clientWidth * unitsPerPixel);
      viewHeight = Math.round(clientHeight * unitsPerPixel);
      const scale = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(clientWidth * scale);
      canvas.height = Math.round(clientHeight * scale);
      ctx.setTransform(canvas.width / viewWidth, 0, 0, canvas.height / viewHeight, 0, 0);
      paint();
    }

    function pause() {
      cancelAnimationFrame(frame);
      frame = 0;
      held.clear();
      savePosition();
      paint();
    }

    function resume() {
      const moving = greeting || ((held.size || actor.walking) && active());
      if (moving && !frame && !document.hidden && !signal.aborted) {
        lastTime = 0;
        frame = requestAnimationFrame(tick);
      }
    }

    function tick(now) {
      frame = 0;
      const seconds = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0;
      lastTime = now;
      // During the opening only the guide moves. The simulation and player are paused.
      if (greeting) {
        if (actor.walking) walker.advance(seconds);
        else greeting.elapsed += seconds;
        paint(now);
        if (greeting.elapsed >= 1.4) greeting.done();
        else frame = requestAnimationFrame(tick);
        return;
      }
      if (!active()) {
        pause();
        return;
      }
      let dx = 0;
      let dy = 0;
      for (const direction of new Set(held.values())) {
        dx += directions[direction][0];
        dy += directions[direction][1];
      }
      const wasWalking = actor.walking;
      if (wasWalking) walker.advance(seconds);
      if (dx || dy) {
        facing = dx < 0 ? 'left' : dx > 0 ? 'right' : dy < 0 ? 'up' : 'down';
        const wasInPool = inPool(player);
        player = move(player, dx, dy, seconds * speed * speedMultiplier(), actor);
        if (!wasInPool && inPool(player) && onEnterPool(player)) {
          checkpoint = player;
          pause();
          return;
        }
      }
      paint(now);
      if ((wasWalking && !actor.walking) || now - lastCheckpoint >= 500) {
        savePosition();
        lastCheckpoint = now;
      }
      if (held.size || actor.walking) frame = requestAnimationFrame(tick);
    }

    function press(key, direction) {
      if (!active() || held.has(key)) return;
      held.set(key, direction);
      resume();
    }

    function release(key) {
      if (held.delete(key) && !held.size) {
        savePosition();
        paint();
      }
    }

    function interact() {
      if (!active() || !target) return;
      pause();
      onInteract(target);
    }

    window.addEventListener('keydown', event => {
      if (!active() || event.ctrlKey || event.altKey || event.metaKey || event.target.closest?.('input,textarea,select,[contenteditable]')) return;
      const key = event.key.toLowerCase();
      if (Object.hasOwn(movement, key)) {
        event.preventDefault();
        if (!event.repeat) press(key, movement[key]);
      } else if (key === 'e' && !event.repeat) {
        event.preventDefault();
        interact();
      }
    }, { signal });
    window.addEventListener('keyup', event => release(event.key.toLowerCase()), { signal });
    window.addEventListener('blur', pause, { signal });
    window.addEventListener('pagehide', pause, { signal });
    window.addEventListener('focus', resume, { signal });
    window.addEventListener('pageshow', resume, { signal });
    document.addEventListener('visibilitychange', () => document.hidden ? pause() : resume(), { signal });

    for (const button of stage.querySelectorAll('[data-move]')) {
      button.addEventListener('pointerdown', event => {
        if (event.button !== 0) return;
        event.preventDefault();
        button.setPointerCapture(event.pointerId);
        press(event.pointerId, button.dataset.move);
      }, { signal });
      for (const eventName of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        button.addEventListener(eventName, event => release(event.pointerId), { signal });
      }
    }

    touch.addEventListener('change', () => updateTarget(true), { signal });
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    resize();
    return {
      pause,
      resume,
      interact,
      guide: actor,
      greet(done) {
        greeting = { done, elapsed: 0 };
        guideSite = 'welcome';
        destination = null;
        arrow.hidden = true;
        interactButton.disabled = true;
        prompt.textContent = 'Your Town Guide is coming to say hello.';
        facing = 'right';
        walker.setRoute('welcome');
        canvas.scrollIntoView({ block: 'nearest' });
        paint();
        resume();
      },
      setDestination({ site, walkTo }) {
        greeting = null;
        hello.hidden = true;
        guideSite = walkTo;
        walker.setRoute(guideSite);
        destination = guideSite ? actor : places[site];
        arrow.hidden = !destination;
        updateTarget(true);
        paint();
        resume();
      },
      setDeliveryDestination(site) {
        if (site === deliveryTo) return;
        deliveryTo = site;
        paint();
      },
      focus: () => canvas.focus({ preventScroll: true }),
      dispose() {
        // Callers save or reset state before replacing the play surface.
        cancelAnimationFrame(frame);
        observer.disconnect();
        controls.abort();
      },
    };
  }

  return { spawn, width, height, places, createWalker, overview, secretCount: secrets.length + 1, testLocations, positionOrSpawn, move, nearby, mount };
})();
