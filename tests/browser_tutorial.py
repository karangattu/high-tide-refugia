"""Run against the local dev server: python3 tests/browser_tutorial.py."""
from playwright.sync_api import sync_playwright
import time

with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    for width, height in [(800, 360), (1280, 800)]:
        page = browser.new_page(viewport={'width': width, 'height': height}, has_touch=True)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto('http://127.0.0.1:3000')
        page.wait_for_function("window.__game?.scene.isActive('MenuScene')", timeout=60000)
        page.evaluate("() => { const g=window.__game; g.scene.stop('MenuScene'); g.scene.start('GameScene'); g.scene.start('UIScene'); }")
        scene = "window.__game.scene.getScene('GameScene')"
        page.wait_for_function(f"{scene}.tutorialFlow?.stage === 'plant'")
        page.wait_for_timeout(1500)
        page.screenshot(path=f'/tmp/refugia-tutorial-{width}.png')
        assert page.evaluate(f'{scene}.tutorialMarkers.length') == 1
        assert page.evaluate(f'''() => {{ const s={scene}; const t=s.tutorialFlow.targets[4]; return s.tryPlantAt(t.x,t.y); }}''') is False
        for i in range(5):
            target = page.evaluate(f'{scene}.tutorialFlow.targets[{i}]')
            page.touchscreen.tap(target['x'], target['y'])
            page.wait_for_timeout(100)
            assert page.evaluate(f'{scene}.tutorialFlow.placements') == i + 1, 'tapping the numbered marker must plant directly'
            page.wait_for_function(f'{scene}.tutorialFlow.placements === {i + 1}')
            if i < 4:
                assert page.evaluate(f'{scene}.tutorialMarkers[0].id') == i + 1
        page.wait_for_function(f'{scene}.tutorialRail?.isAlive', timeout=10000)
        page.wait_for_function(f'{scene}.tutorialRefugeShown', timeout=10000)
        assert page.evaluate(f'{scene}.tutorialRail.hasUsedCover')
        assert page.evaluate(f'{scene}.tutorialPredator.state') == 'patrol'
        # The plant outline layer must remain empty when the patches do not connect.
        assert page.evaluate(f'{scene}.corridorGraphics.commandBuffer.length') == 0
        page.screenshot(path=f'/tmp/refugia-shelter-{width}.png')
        deadline = time.monotonic() + 35
        while page.evaluate(f'{scene}.tutorialActive'):
            assert time.monotonic() < deadline, page.evaluate(f'(()=>{{const s={scene};return {{rail:s.tutorialRail && {{x:s.tutorialRail.x,y:s.tutorialRail.y,alive:s.tutorialRail.isAlive,safe:s.tutorialRail.isSafe}},stage:s.tutorialFlow?.stage}};}})()')
            assert page.evaluate(f'{scene}.tutorialPredator.state') == 'patrol'
            page.wait_for_timeout(100)
        page.wait_for_function(f'{scene}.levelManager.waveNumber === 1', timeout=10000)
        assert page.evaluate(f'{scene}.plants.getLength()') == 0
        assert page.evaluate(f'{scene}.tutorialMarkers.length') == 0
        assert page.evaluate(f'{scene}.tutorialHarrier') is None
        assert not errors, errors
        print(f'PASS {width}x{height}: touch planting, one marker, sheltered rail, patrol-only cat, no plant rings, tutorial completion and cleanup')
        # Restart and skip during the tide demo: pending callbacks must not return to practice.
        page.evaluate(f'() => {{ {scene}.scene.restart(); }}')
        page.wait_for_function(f"{scene}.tutorialFlow?.stage === 'plant'")
        page.evaluate(f'''() => {{ const s={scene}; for(const t of s.tutorialFlow.targets) s.tryPlantAt(t.x,t.y); s.skipTutorial(); }}''')
        page.wait_for_timeout(4500)
        assert page.evaluate(f'{scene}.tutorialComplete && !{scene}.tutorialActive && {scene}.tutorialRail === null')
        assert not errors, errors
        print(f'PASS {width}x{height}: skipping the tide demo cancels practice')
        page.close()
    browser.close()
