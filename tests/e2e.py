"""画面の全機能テスト（Playwright）
使い方:  python3 -m http.server 8766 &  python3 tests/e2e.py [URL]
"""
import asyncio, sys, re
from playwright.async_api import async_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8766/index.html'
results = []

def check(name, cond, detail=''):
    results.append((name, bool(cond), detail))
    print(('✓ ' if cond else '✗ ') + name + (f'  ({detail})' if detail and not cond else ''))

async def answer(pg, correct=True):
    """現在の問題に、正解（または不正解）の選択肢をクリックして回答する"""
    ans, n = await pg.evaluate('[__spi.cur.q.answer, __spi.cur.q.choices.length]')
    idx = ans if correct else (ans + 1) % n
    await pg.click(f'#qChoices .choice[data-i="{idx}"]')
    await pg.click('#submitBtn')
    return idx

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={'width': 1280, 'height': 860})
        pg = await ctx.new_page()
        errs = []
        # willReadFrequently の警告はテスト自身がメモ欄の画素を読むときに出るものなので除外
        pg.on('console', lambda m: errs.append(f'{m.type}: {m.text}') if m.type in ('error', 'warning') and 'willReadFrequently' not in m.text else None)
        pg.on('pageerror', lambda e: errs.append(f'pageerror: {e}'))
        failed_req = []
        pg.on('requestfailed', lambda r: failed_req.append(r.url))
        pg.on('response', lambda r: failed_req.append(f'{r.status} {r.url}') if r.status >= 400 else None)
        await pg.add_init_script("const _n=performance.now.bind(performance); window.__off=0; performance.now=()=>_n()+window.__off;")
        await pg.goto(URL)
        await pg.wait_for_timeout(500)

        # ---------- ホーム ----------
        check('ホームが表示される', await pg.is_visible('#home'))
        check('CSS が読み込まれている（タブが装飾されている）', await pg.evaluate("getComputedStyle(document.querySelector('.mode-tab')).fontSize") == '19.2px')
        check('14分野のカードがある', await pg.locator('.cat-card').count() == 14)
        check('練習モードのタブが初期表示', await pg.is_visible('#practicePanel') and not await pg.is_visible('#mockPanel'))
        await pg.click('.mode-tab[data-tab=mock]')
        check('模試モードのタブを押すと切り替わる', await pg.is_visible('#mockPanel') and not await pg.is_visible('#practicePanel'))
        check('タブの選択表示も切り替わる', await pg.get_attribute('.mode-tab[data-tab=mock]', 'class') == 'mode-tab on')
        await pg.click('.mode-tab[data-tab=practice]')
        check('練習モードのタブに戻せる', await pg.is_visible('#practicePanel'))

        # ---------- おまかせ練習（制限時間あり） ----------
        await pg.click('#weakBtn')
        check('おまかせ練習で問題が出る', await pg.is_visible('#quiz') and len(await pg.inner_text('#qStem')) > 10)
        check('ラベルが「練習・おまかせ」', await pg.inner_text('#qMode') == '練習・おまかせ')
        check('回答前は「回答する」が押せない', await pg.is_disabled('#submitBtn'))
        await answer(pg, True)
        check('正解すると「正解！」と解説が出る', (await pg.inner_text('#verdict')).startswith('正解') and await pg.locator('#steps li').count() >= 2)
        check('正解の選択肢が緑になる', await pg.locator('#qChoices .choice.correct').count() == 1)
        await pg.click('#nextBtn')
        check('「次の問題」で次へ進む', 'qprog' and (await pg.inner_text('#qProg')).startswith('2問目'))
        await answer(pg, False)
        check('不正解だと「不正解」と表示', (await pg.inner_text('#verdict')).startswith('不正解'))
        check('不正解の選択肢が赤、正解が緑', await pg.locator('.choice.wrong').count() == 1 and await pg.locator('.choice.correct').count() == 1)
        await pg.click('#nextBtn')
        await pg.click('#skipBtn')
        check('「わからない」で未回答になる', (await pg.inner_text('#verdict')).startswith('未回答'))
        await pg.click('#nextBtn')
        # 時間切れ
        t = await pg.evaluate('__spi.cur.q.time')
        await pg.evaluate(f'window.__off += {(t + 1) * 1000}')
        await pg.wait_for_timeout(300)
        check('制限時間ありでは時間切れで自動採点', (await pg.inner_text('#verdict')).startswith('時間切れ'))
        check('時間切れ後のラベルが「回答済み」', await pg.inner_text('#timeLabel') == '回答済み')
        await pg.click('#quitBtn')
        check('「中断」でホームへ戻る', await pg.is_visible('#home'))

        # ---------- 制限時間なし ----------
        await pg.click('.switch')
        check('制限時間をオフにできる', not await pg.is_checked('#timerToggle'))
        await pg.click('#weakBtn')
        await pg.evaluate('window.__off += 600000')
        await pg.wait_for_timeout(300)
        check('制限時間なしでは時間切れにならない', not await pg.is_visible('#explain') and '経過' in await pg.inner_text('#timeLabel'))
        await answer(pg, True)
        check('制限時間なしでも回答・解説できる', (await pg.inner_text('#verdict')).startswith('正解'))
        await pg.click('#homeBtn')
        await pg.reload(); await pg.wait_for_timeout(300)
        check('制限時間の設定が再読み込み後も残る', not await pg.is_checked('#timerToggle'))
        await pg.click('.switch')

        # ---------- 全14分野 ----------
        names = await pg.evaluate('__spi.CATEGORIES.map(c => c.name)')
        bad = []
        for i, name in enumerate(names):
            await pg.click('#homeBtn')
            await pg.click(f'.cat-card >> nth={i}')
            await pg.wait_for_timeout(50)
            ok = (await pg.inner_text('#qCat')) == name and await pg.locator('#qChoices .choice').count() >= 4
            ok = ok and (await pg.inner_text('#qMode')) == '練習・分野別'
            for k in range(2):  # 各分野2問ずつ、キーボードで回答
                ans = await pg.evaluate('__spi.cur.q.answer')
                await pg.keyboard.press(str(ans + 1))
                await pg.keyboard.press('Enter')
                ok = ok and (await pg.inner_text('#verdict')).startswith('正解')
                await pg.keyboard.press('Enter')
            if not ok: bad.append(name)
        check('全14分野で出題・キーボード回答・正解判定ができる', not bad, ','.join(bad))
        await pg.click('#homeBtn')
        check('解いた分野の正答率がホームに反映される', await pg.locator('.cat-card.good').count() >= 10)

        # A〜H キー
        await pg.click('.cat-card >> nth=0')
        await pg.keyboard.press('c')
        check('アルファベットキー（C）で選択できる', await pg.locator('.choice.selected[data-i="2"]').count() == 1)

        # ---------- メモ用紙 ----------
        await pg.click('#memoBtn')
        check('メモ用紙が開く', await pg.is_visible('#memo'))
        box = await pg.locator('#memoCanvas').bounding_box()
        await pg.mouse.move(box['x'] + 20, box['y'] + 30); await pg.mouse.down()
        for k in range(10): await pg.mouse.move(box['x'] + 20 + k * 10, box['y'] + 30 + k * 3)
        await pg.mouse.up()
        check('メモに書ける', await pg.evaluate("[...document.getElementById('memoCanvas').getContext('2d').getImageData(0,0,300,200).data].some(v=>v>0)"))
        await pg.click('#memoUndo')
        check('「戻す」で消える', not await pg.evaluate("[...document.getElementById('memoCanvas').getContext('2d').getImageData(0,0,300,200).data].some(v=>v>0)"))
        await pg.mouse.move(box['x'] + 20, box['y'] + 30); await pg.mouse.down(); await pg.mouse.move(box['x'] + 120, box['y'] + 60); await pg.mouse.up()
        await pg.click('[data-pen=eraser]')
        check('消しゴムに切り替えられる', await pg.get_attribute('[data-pen=eraser]', 'class') == 'chip on')
        await pg.click('[data-pen=pen]')
        await pg.click('#memoClear')
        check('「全消去」で白紙になる', not await pg.evaluate("[...document.getElementById('memoCanvas').getContext('2d').getImageData(0,0,300,200).data].some(v=>v>0)"))
        await pg.mouse.move(box['x'] + 20, box['y'] + 30); await pg.mouse.down(); await pg.mouse.move(box['x'] + 120, box['y'] + 60); await pg.mouse.up()
        await pg.click('#qChoices .choice >> nth=0'); await pg.click('#submitBtn'); await pg.click('#nextBtn')
        check('次の問題でメモが自動で白紙に戻る', not await pg.evaluate("[...document.getElementById('memoCanvas').getContext('2d').getImageData(0,0,300,200).data].some(v=>v>0)"))
        await pg.keyboard.press('m')
        check('Mキーでメモを閉じられる', not await pg.is_visible('#memo'))

        # ---------- 模試 ----------
        await pg.click('#homeBtn')
        await pg.click('.mode-tab[data-tab=mock]')
        await pg.click('#mockBtn')
        check('模試が始まる（1 / 20）', await pg.inner_text('#qProg') == '1 / 20' and await pg.inner_text('#qMode') == '模試')
        check('模試では分野名を表示しない', await pg.inner_text('#qCat') == '')
        expected = 0
        explain_shown = False
        for k in range(20):
            correct = k % 3 != 0
            await answer(pg, correct)
            expected += 1 if correct else 0
            if k < 19 and await pg.is_visible('#explain'): explain_shown = True
            if k == 5:
                check('模試は回答するとすぐ次の問題（6問目→7 / 20）', await pg.inner_text('#qProg') == '7 / 20')
        check('模試の途中で解説が出ない', not explain_shown)
        check('20問で結果画面になる', await pg.is_visible('#result'))
        check('採点が正しい', await pg.inner_text('#rScore') == str(expected), f"{await pg.inner_text('#rScore')} vs {expected}")
        check('振り返りが20問ある', await pg.locator('#rList > li').count() == 20)
        await pg.click('#rList > li >> nth=0 >> summary')
        check('振り返りを開くと問題と解説が見える', await pg.is_visible('#rList > li >> nth=0 >> .steps'))
        check('分野別の成績が出る', await pg.locator('#rCats .bar-row').count() >= 5)
        await pg.click('#againBtn')
        check('「もう一度」で新しい模試が始まる', await pg.inner_text('#qProg') == '1 / 20')
        await pg.click('#quitBtn')
        await pg.click('.mode-tab[data-tab=mock]')
        check('ホームの模試タブに記録が出る', await pg.locator('#homeMocks li').count() == 1 and str(expected) in await pg.inner_text('#homeMocks'))

        # ---------- 成績・リセット ----------
        await pg.click('#statsBtn')
        check('成績画面が開く', await pg.is_visible('#stats') and await pg.locator('#sBars .bar-row').count() == 14)
        check('成績画面に模試の記録', await pg.locator('#sMocks li').count() == 1)
        await pg.click('#resetBtn')
        check('リセットは確認が出る', await pg.is_visible('#resetConfirm'))
        await pg.click('#resetNo')
        check('「やめる」で何も消えない', await pg.locator('#sMocks li .muted').count() >= 1 and not await pg.is_visible('#resetConfirm'))
        await pg.click('#resetBtn'); await pg.click('#resetYes')
        check('「消す」で成績が消える', 'まだ模試' in await pg.inner_text('#sMocks'))

        # ---------- 使い方・ヘッダー ----------
        await pg.click('#helpBtn')
        check('使い方が開く', await pg.is_visible('#help'))
        await pg.click('#helpHomeBtn')
        check('「はじめる」でホームへ', await pg.is_visible('#home'))
        await pg.click('.mode-tab[data-tab=practice]')
        await pg.click('#weakBtn')
        await pg.click('#statsBtn')
        await pg.evaluate('window.__off += 999000')
        await pg.wait_for_timeout(200)
        check('出題中に成績を開いてもタイマーが動き続けない', await pg.is_visible('#stats'))
        await pg.click('#homeBtn')
        check('ロゴでホームへ戻る', await pg.is_visible('#home'))

        # ---------- スマホ表示 ----------
        m = await b.new_page(viewport={'width': 375, 'height': 740}, is_mobile=True, has_touch=True)
        await m.goto(URL); await m.wait_for_timeout(400)
        overflow = await m.evaluate('document.documentElement.scrollWidth - window.innerWidth')
        check('スマホで横にはみ出さない（ホーム）', overflow <= 0, f'{overflow}px')
        await m.tap('.mode-tab[data-tab=mock]')
        check('スマホでタブがタップで切り替わる', await m.is_visible('#mockPanel'))
        await m.tap('.mode-tab[data-tab=practice]')
        await m.tap('#weakBtn')
        overflow = await m.evaluate('document.documentElement.scrollWidth - window.innerWidth')
        check('スマホで横にはみ出さない（出題）', overflow <= 0, f'{overflow}px')
        ans = await m.evaluate('__spi.cur.q.answer')
        await m.tap(f'#qChoices .choice[data-i="{ans}"]'); await m.tap('#submitBtn')
        check('スマホでタップして回答できる', (await m.inner_text('#verdict')).startswith('正解'))
        await m.screenshot(path='/tmp/e2e_mobile.png', full_page=True)

        check('コンソールエラーがない', not errs, '; '.join(errs[:3]))
        check('読み込みに失敗したファイルがない', not failed_req, '; '.join(failed_req[:3]))
        await b.close()

    n_ok = sum(1 for r in results if r[1])
    print(f'\n{n_ok} / {len(results)} 項目に合格')
    sys.exit(0 if n_ok == len(results) else 1)

asyncio.run(main())
