const fs = require('node:fs');
function browserOptions() {
  if (process.env.PLAYWRIGHT_EXECUTABLE_PATH) {
    if (!fs.existsSync(process.env.PLAYWRIGHT_EXECUTABLE_PATH)) throw Error('PLAYWRIGHT_EXECUTABLE_PATH does not exist');
    return { executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH };
  }
  if (process.platform === 'win32') {
    const path = require('node:path');
    for (const folder of [process.env['PROGRAMFILES(X86)'], process.env.PROGRAMFILES].filter(Boolean)) {
      const candidate = path.join(folder, 'Microsoft/Edge/Application/msedge.exe');
      if (fs.existsSync(candidate)) return { executablePath: candidate };
    }
  }
  return {};
}
async function startTester(page) {
  await page.evaluate(() => mainMenu.start('tester'));
}
async function waitForGame(page) {
  await page.waitForFunction(() => mainMenu.phase === 'game' && !sceneLoading.active, null, {polling: 50, timeout: 120000});
}
function withoutRendering(source) {
  // r128 installs render on each renderer instance, not on its prototype.
  return source+'\n{const OriginalRenderer=THREE.WebGLRenderer;THREE.WebGLRenderer=class extends OriginalRenderer{constructor(...args){super(...args);this.nativeRender=this.render;this.render=function(){};}};}';
}
module.exports = { browserOptions, startTester, waitForGame, withoutRendering };
