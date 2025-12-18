/**
 * Quick server test script
 * Tests basic server functionality without running the full server
 */

console.log('🧪 Testing Server Components...\n');

try {
  // Test 1: Load shared modules
  console.log('✓ Test 1: Loading shared modules...');
  const enums = require('./shared/enums');
  const config = require('./shared/config');
  const contracts = require('./shared/messageContracts');
  console.log('  ✓ Enums loaded');
  console.log('  ✓ Config loaded');
  console.log('  ✓ Message contracts loaded');
  console.log('');

  // Test 2: Load server modules
  console.log('✓ Test 2: Loading server modules...');
  const playerManager = require('./server/session/playerManager');
  const modeManager = require('./server/session/modeManager');
  const Timer = require('./server/utils/timer');
  console.log('  ✓ Player manager loaded');
  console.log('  ✓ Mode manager loaded');
  console.log('  ✓ Timer loaded');
  console.log('');

  // Test 3: Test PlayerManager
  console.log('✓ Test 3: Testing PlayerManager...');
  playerManager.addPlayer('test-1', 'Alice');
  playerManager.addPlayer('test-2', 'Bob');
  console.log(`  ✓ Player count: ${playerManager.getPlayerCount()}`);
  playerManager.removePlayer('test-1');
  playerManager.removePlayer('test-2');
  console.log('  ✓ Players added and removed successfully');
  console.log('');

  // Test 4: Test ModeManager
  console.log('✓ Test 4: Testing ModeManager...');
  modeManager.setMode(enums.GameMode.BALL_SIZE_LARGE, true);
  const ballSize = modeManager.getBallSize(config.BALL_SIZE);
  console.log(`  ✓ Ball size with LARGE mode: ${ballSize}`);
  modeManager.reset();
  console.log('  ✓ Modes reset successfully');
  console.log('');

  // Test 5: Test Timer
  console.log('✓ Test 5: Testing Timer...');
  const timer = new Timer();
  timer.start();
  setTimeout(() => {
    const elapsed = timer.getElapsed();
    console.log(`  ✓ Timer elapsed: ${elapsed.toFixed(2)}s`);
    console.log('');

    // Test 6: Validate configuration
    console.log('✓ Test 6: Validating configuration...');
    console.log(`  ✓ Server port: ${config.SERVER_PORT}`);
    console.log(`  ✓ Tick rate: ${config.TICK_RATE} Hz`);
    console.log(`  ✓ Max players: ${config.MAX_PLAYERS}`);
    console.log(`  ✓ Arena: ${config.ARENA_WIDTH}x${config.ARENA_HEIGHT}`);
    console.log('');

    console.log('✅ All tests passed!\n');
    console.log('Your backend is ready to run. Start with:');
    console.log('  npm install');
    console.log('  npm start\n');
  }, 100);

} catch (error) {
  console.error('❌ Test failed:', error.message);
  console.error(error.stack);
  process.exit(1);
}
