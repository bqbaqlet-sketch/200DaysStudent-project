const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const { browserOptions, startTester } = require('./test-runtime.cjs');

const root = path.resolve(__dirname, '..');
const game = fs.readdirSync(root).find(name => name.endsWith('.html') && name !== 'index.html');
const gameUrl = pathToFileURL(path.join(root, game)).href;
const output = path.join(__dirname, 'sprint-qa');
const checkAudio = !process.argv.includes('--movement-only');

function playedCount(state, prefix) {
  return Object.entries(state.played)
    .filter(([name]) => name.startsWith(prefix))
    .reduce((count, [, plays]) => count + plays, 0);
}

async function setup(browser, options) {
  const page = await browser.newPage(options);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/three.min.js', route => route.fulfill({
    path: require.resolve('three/build/three.min.js'),
    contentType: 'application/javascript',
  }));
  await page.addInitScript(() => {
    window.sprintTestTime = 1000;
    Object.defineProperty(performance, 'now', { configurable: true, value: () => sprintTestTime });
    requestAnimationFrame = () => 0;
    Element.prototype.requestFullscreen = () => Promise.reject();
  });
  await page.goto(gameUrl, { waitUntil: 'load', timeout: 60000 });
  await startTester(page);
  await page.evaluate(() => gameAudio.unlock());
  await page.waitForFunction(() => gameAudio.debug.unlocked &&
    Object.keys(GAME_AUDIO_ASSETS)
      .filter(name => name.startsWith('player_'))
      .every(name => gameAudio.debug.decoded.includes(name)),
  null, { polling: 100, timeout: 15000 });
  await page.evaluate(() => {
    // Run the game loop and avatar poses without redrawing the whole world for
    // hundreds of ticks. Screenshots use the real renderer again.
    const render = R.render.bind(R);
    R.render = (scene, camera) => {
      if (camera === C && scene === activeWorld.scene) playerAvatar.update();
    };
    window.drawSprintTest = () => render(activeWorld.scene, C);
    window.advanceSprintTest = seconds => {
      const end = sprintTestTime + seconds * 1000;
      while (sprintTestTime < end) loop(sprintTestTime = Math.min(end, sprintTestTime + 25));
    };
    window.getSprintTestState = () => ({
      x: C.position.x,
      z: C.position.z,
      stamina: playerSprint.stamina,
      exhausted: playerSprint.exhausted,
      running: playerSprint.running,
      recovery: playerSprint.recoverySeconds,
      avatar: playerAvatar.state,
      played: gameAudio.debug.stats.played,
    });
    window.placeSprintTest = () => {
      // Find a long clear eastbound track on the main road, so a failed drain
      // check is not accidentally caused by a bench, wall, or parked bus.
      switchLocation('college', { fresh: true, exitingCollege: true });
      fly = 0;
      yaw = -Math.PI / 2;
      pitch = -.11;
      const clear = [];
      for (const z of [55, 57, 59, 61, 63]) {
        let start = null;
        for (let x = -103; x <= 112; x++) {
          const y = activeWorld.walkGroundAt(x, z, 0);
          const passable = y !== null && !hit(x, z, y);
          if (passable && start === null) start = x;
          if ((!passable || x === 112) && start !== null) {
            if (x - start > 30) clear.push({ x: start + 1, z, length: x - start - 2 });
            start = null;
          }
        }
      }
      clear.sort((a, b) => b.length - a.length);
      if (clear[0]?.length < 78 || !clear.length) throw Error('No clear road for sprint QA');
      const { x, z } = clear[0];
      feetY = activeWorld.walkGroundAt(x, z, 0);
      C.position.set(x, feetY + 1.7, z);
      advanceSprintTest(.05);
    };
    window.placeGrassTest = () => {
      // Keep the entire walk and run inside one grass patch.
      for (const [left, near, right, far, , surface] of activeWorld.stepSurfaces) {
        if (surface !== 'grass') continue;
        for (const [dx, dz] of [[0, 1], [1, 0]]) {
          for (let z = near + 1; z + dz * 9 < far - .4; z++) {
            for (let x = left + 1; x + dx * 9 < right - .4; x++) {
              const clear = Array.from({ length: 45 }, (_, i) => i / 5).every(distance => {
                const px = x + dx * distance, pz = z + dz * distance;
                const floor = activeWorld.walkGroundAt(px, pz, 0);
                return floor !== null && !hit(px, pz, floor) && getPlayerStepSurface(activeWorld, px, pz, floor) === 'grass';
              });
              if (!clear) continue;
              yaw = dz ? Math.PI : -Math.PI / 2;
              feetY = activeWorld.walkGroundAt(x, z, 0);
              C.position.set(x, feetY + 1.7, z);
              advanceSprintTest(.05);
              return;
            }
          }
        }
      }
      throw Error('No clear grass patch for audio QA');
    };
    last = sprintTestTime;
    placeSprintTest();
  });
  assert.deepEqual(errors, []);
  return { page, errors };
}

const step = (page, seconds) => page.evaluate(seconds => {
  advanceSprintTest(seconds);
  return getSprintTestState();
}, seconds);

async function testDesktop(browser) {
  const { page, errors } = await setup(browser, { viewport: { width: 1280, height: 720 } });
  try {
    const initial = await step(page, .1);
    await page.keyboard.down('ShiftLeft');
    const stationary = await step(page, .6);
    assert.equal(stationary.running, false);
    assert.equal(stationary.stamina, initial.stamina);
    await page.keyboard.up('ShiftLeft');
    await page.keyboard.down('w');
    const walking = await step(page, .6);
    assert(walking.x > stationary.x + .75, 'W must move the player');
    assert.equal(walking.running, false);
    assert.equal(walking.stamina, initial.stamina);
    if (checkAudio) assert(playedCount(walking, 'player_asphalt_walk_') > 0, 'Walking must play the recorded asphalt sound');
    await page.keyboard.down('ShiftRight');
    const sprint = await step(page, .6);
    assert.equal(sprint.running, true);
    assert(sprint.x - walking.x > 1.25 * (walking.x - stationary.x), 'Running must increase actual speed');
    assert(sprint.stamina < walking.stamina && sprint.stamina > 0);
    assert(sprint.avatar.speed > walking.avatar.speed * 1.25, 'Avatar should see the higher speed');
    assert(sprint.avatar.running && sprint.avatar.runBlend > .8, 'The actual rendered avatar must use its run pose');
    if (checkAudio) assert(playedCount(sprint, 'player_asphalt_run_') > 0, 'Running must play the recorded asphalt sound');
    const animation = await page.evaluate(() => {
      const shin = playerAvatar.model.names.shinL;
      const first = shin.quaternion.clone();
      const initialGait = playerAvatar.state.runGait;
      advanceSprintTest(.15);
      return { boneChange: first.angleTo(shin.quaternion), gait: (playerAvatar.state.runGait - initialGait + 1) % 1 };
    });
    assert(animation.boneChange > .1 && animation.gait > .05, 'Run animation must advance the leg pose');
    const fatigue = await page.evaluate(() => {
      let seconds = 0;
      while (!playerSprint.exhausted && seconds < 18) {
        advanceSprintTest(.025);
        seconds += .025;
      }
      return { seconds, ...getSprintTestState() };
    });
    assert(fatigue.exhausted, 'Sustained running must exhaust stamina');
    assert(fatigue.avatar.exhausted, 'Avatar should respond to exhaustion');
    assert(fatigue.stamina < .03);
    assert(fatigue.recovery > 0);
    const locked = await step(page, Math.min(.7, fatigue.recovery / 2));
    assert.equal(locked.running, false, 'Holding the sprint key must not bypass cooldown');
    assert(locked.x > fatigue.x, 'Cooldown should still allow walking');
    if (checkAudio) {
      assert.equal(locked.played.player_breath, (sprint.played.player_breath || 0) + 1, 'Exhaustion must play one breath recording');
      assert.equal(playedCount(locked, 'player_asphalt_run_'), playedCount(fatigue, 'player_asphalt_run_'), 'Cooldown must stop running steps');
    }
    await page.keyboard.up('w');
    await page.keyboard.up('ShiftRight');
    const recovered = await page.evaluate(() => {
      let seconds = 0;
      while (playerSprint.exhausted && seconds < 25) {
        advanceSprintTest(.05);
        seconds += .05;
      }
      return { seconds, ...getSprintTestState() };
    });
    assert.equal(recovered.exhausted, false);
    assert(recovered.stamina > fatigue.stamina);
    await page.evaluate(() => placeSprintTest());
    await page.keyboard.down('w');
    await page.keyboard.down('ShiftLeft');
    const resumed = await step(page, .3);
    assert.equal(resumed.running, true, 'Sprint must work again after recovery');
    await page.keyboard.up('ShiftLeft');
    const released = await step(page, .2);
    assert.equal(released.running, false);
    await page.keyboard.up('w');
    let grass;
    if (checkAudio) {
      await page.evaluate(() => placeGrassTest());
      await page.keyboard.down('w');
      const walkOnGrass = await step(page, .7);
      assert(playedCount(walkOnGrass, 'player_grass_walk_') > playedCount(released, 'player_grass_walk_'), 'Walking on grass must play its own recording');
      await page.keyboard.down('ShiftLeft');
      const runOnGrass = await step(page, .7);
      assert(playedCount(runOnGrass, 'player_grass_run_') > playedCount(walkOnGrass, 'player_grass_run_'), 'Running on grass must play its own recording');
      await page.keyboard.up('ShiftLeft');
      await page.keyboard.up('w');
      grass = { walkOnGrass, runOnGrass };
    }
    assert.deepEqual(errors, []);
    return { initial, stationary, walking, sprint, animation, fatigue, locked, recovered, resumed, released, grass };
  } finally {
    await page.close();
  }
}

async function testMobile(browser) {
  const { page, errors } = await setup(browser, {
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 1,
  });
  try {
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    const results = [];
    for (const viewport of [{ width: 844, height: 390 }, { width: 568, height: 320 }]) {
      await page.setViewportSize(viewport);
      await page.evaluate(() => {
        resize();
        placeSprintTest();
        advanceSprintTest(6);
      });
      const button = page.locator('#runBtn');
      const bounds = await button.boundingBox();
      assert(bounds, 'Sprint button must be visible on a touch device');
      assert(Math.abs(bounds.width - bounds.height) < 2 && bounds.width >= 42, 'Run button must be a circle with an adequate hit area');
      assert(bounds.x + bounds.width / 2 > viewport.width * .8, 'Run button is not near the right edge');
      assert(bounds.y + bounds.height / 2 > viewport.height * .73, 'Run button is not near the bottom edge');
      const style = await button.evaluate(element => ({
        radius: getComputedStyle(element).borderRadius,
        stroke: getComputedStyle(document.getElementById('runProgress')).stroke,
        progress: document.getElementById('runProgress').getAttribute('stroke-dashoffset'),
      }));
      assert(style.radius === '50%' || parseFloat(style.radius) >= bounds.width / 2);
      const [red, green, blue] = (style.stroke.match(/[\d.]+/g) || []).map(Number);
      assert(green > red + 20 && green > blue + 10, 'Stamina ring must be green');
      const run = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2, id: 1 };
      const joystick = { x: 105, y: viewport.height - 44, id: 2 };
      const baseline = await step(page, .05);
      await touch('touchStart', [run]);
      const buttonAlone = await step(page, .4);
      assert.equal(buttonAlone.running, false);
      assert(buttonAlone.stamina >= baseline.stamina, 'Holding run without walking must not drain the ring');
      await touch('touchStart', [run, joystick]);
      await touch('touchMove', [run, { ...joystick, y: joystick.y - 60 }]);
      const sprint = await step(page, .6);
      assert.equal(sprint.running, true, 'Holding run and joystick together must sprint');
      assert(sprint.x > buttonAlone.x + 1.5);
      assert(sprint.stamina < buttonAlone.stamina);
      const progress = await page.locator('#runProgress').getAttribute('stroke-dashoffset');
      assert(Number(progress) > Number(style.progress), 'Ring should shrink as stamina drains');
      await page.evaluate(() => {
        advanceSprintTest(2);
        drawSprintTest();
      });
      await page.screenshot({ path: path.join(output, `run-mobile-${viewport.width}.png`) });
      await touch(viewport.width === 844 ? 'touchEnd' : 'touchCancel', []);
      const released = await step(page, .1);
      assert.equal(released.running, false, 'Ending or cancelling touches must stop sprinting');
      assert.equal(await page.evaluate(() => joy.y), 0);
      await touch('touchStart', [joystick]);
      await touch('touchMove', [{ ...joystick, y: joystick.y - 60 }]);
      const walking = await step(page, .6);
      assert.equal(walking.running, false, 'Run must not stay pressed after releasing or cancelling touch');
      assert(walking.x > released.x + .75, 'Joystick must still walk after using sprint');
      await touch('touchEnd', []);
      results.push({ viewport, bounds, style, buttonAlone, sprint, released, walking });
    }
    assert.deepEqual(errors, []);
    return results;
  } finally {
    await page.close();
  }
}

(async () => {
  fs.mkdirSync(output, { recursive: true });
  const browser = await chromium.launch({
    ...browserOptions(),
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
  });
  try {
    const desktop = await testDesktop(browser);
    const mobile = await testMobile(browser);
    fs.writeFileSync(path.join(output, 'report.json'), JSON.stringify({ desktop, mobile }, null, 2) + '\n');
    console.log('Sprint, cooldown, recovery, and both mobile control sizes passed.');
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
