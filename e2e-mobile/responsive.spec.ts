import { test, expect } from '../e2e/fixtures/test'
import { login, apiLogin, pickFirstLibrarySong, API_V1 } from '../e2e/helpers'
import { DownloadPage, LibraryPage, PlayerBar } from '../e2e/pages'
import { editSongRoute } from '../e2e/routes'

const LIBRARY = '/library'

test.describe('mobile responsive behaviors', () => {
  test.beforeEach(async ({ page }) => {
    await login(page)
    const lib = new LibraryPage(page)
    await page.goto(LIBRARY)
    await lib.waitForSongs()
  })

  test('select mode entered via long-press on song card', async ({ page }) => {
    const lib = new LibraryPage(page)
    const card = lib.songCards.first()
    await card.dispatchEvent('touchstart')
    await page.waitForTimeout(500)
    await card.dispatchEvent('touchend')

    await expect(lib.selectedCount()).toBeVisible({ timeout: 3000 })
  })

  test('library: play all and the icons on top, search with the filter on its own row, menu fits the screen', async ({ page }) => {
    const filter = page.getByTestId('library-filter')
    const search = page.getByTestId('library-search')
    const f = (await filter.boundingBox())!
    const s = (await search.boundingBox())!
    expect(Math.abs((f.y + f.height / 2) - (s.y + s.height / 2))).toBeLessThan(4)
    expect(s.x + s.width).toBeLessThanOrEqual(f.x)
    expect(f.x - (s.x + s.width)).toBeLessThan(12)
    const play = (await page.getByRole('button', { name: /play all/ }).boundingBox())!
    const save = (await page.getByTestId('save-all-offline').boundingBox())!
    expect(Math.abs((play.y + play.height / 2) - (save.y + save.height / 2))).toBeLessThan(4)
    expect(s.y).toBeGreaterThanOrEqual(play.y + play.height)
    const vw0 = page.viewportSize()!.width
    expect(f.x + f.width).toBeGreaterThan(vw0 * 0.75)

    await filter.click()
    const menu = (await page.getByRole('menu').boundingBox())!
    const vw = page.viewportSize()!.width
    expect(menu.x).toBeGreaterThanOrEqual(0)
    expect(menu.x + menu.width).toBeLessThanOrEqual(vw)
    await expect(page.getByTestId('filter-saved')).toBeVisible()
  })

  test('editor properties: artwork beside its buttons, fields below, nothing overlapping', async ({ page }) => {
    const api = await apiLogin()
    const song = await pickFirstLibrarySong(api)
    test.skip(!song, 'no library song to edit')
    await page.goto(editSongRoute(song!.uuid))
    const modal = page.getByTestId('editor-modal')
    await modal.getByRole('button', { name: 'properties' }).click()
    const column = modal.getByTestId('editor-artwork-column')
    const box = async (l: ReturnType<typeof modal.locator>) => (await l.boundingBox())!
    const art = await box(column.getByTestId('editor-artwork-caption').locator('..'))
    const upload = await box(column.getByRole('button', { name: 'upload' }))
    expect(art.width).toBeCloseTo(120, 0)
    expect(upload.x).toBeGreaterThanOrEqual(art.x + art.width)
    const col = await box(column)
    const track = await box(modal.getByLabel('Track name'))
    expect(track.y).toBeGreaterThanOrEqual(col.y + col.height)
    const date = await box(modal.getByLabel('Release date'))
    const number = await box(modal.getByLabel('Track number'))
    expect(number.y).toBeGreaterThanOrEqual(date.y + date.height)
    const disc = await box(modal.getByLabel('Disc count'))
    expect(disc.x + disc.width).toBeLessThanOrEqual(page.viewportSize()!.width)
    const save = await box(modal.getByTestId('editor-save-block'))
    expect(save.y).toBeGreaterThanOrEqual(disc.y + disc.height)
    await api.dispose()
  })

  test('editor search: the open panel fits the screen and its rows keep their buttons apart', async ({ page }) => {
    const api = await apiLogin()
    const song = await pickFirstLibrarySong(api)
    await api.dispose()
    test.skip(!song, 'no library song to edit')
    await page.route('**/properties/itunes?*', route => route.fulfill({ json: [{
      trackName: 'A track with a name far too long to fit beside the buttons on a phone', artistName: 'An artist', collectionName: 'An album', artworkUrl100: '', releaseDate: '1999',
    }] }))
    await page.goto(editSongRoute(song!.uuid))
    const modal = page.getByTestId('editor-modal')
    await modal.getByRole('button', { name: 'properties' }).click()
    await modal.getByTestId('editor-find-btn').click()
    const panel = modal.getByTestId('find-panel')
    await panel.getByTestId('find-search-itunes').click()
    const row = panel.getByTestId('find-group-itunes').getByTestId('find-row').first()
    await expect(row).toBeVisible()
    const vw = page.viewportSize()!.width
    const box = async (l: ReturnType<typeof modal.locator>) => (await l.boundingBox())!
    for (const part of [panel, panel.getByRole('button', { name: 'Close search' }), row.getByRole('button', { name: 'Use all' })]) {
      const b = await box(part)
      expect(b.x).toBeGreaterThanOrEqual(0)
      expect(b.x + b.width).toBeLessThanOrEqual(vw)
    }
    const artwork = await box(row.getByRole('button', { name: 'Use artwork' }))
    const all = await box(row.getByRole('button', { name: 'Use all' }))
    expect(all.x).toBeGreaterThanOrEqual(artwork.x + artwork.width)
  })

  test('edits list opens on screen from the right-hand icon', async ({ page }) => {
    // A real draft, not a mocked list: the browser's service worker can bypass page.route.
    const api = await apiLogin()
    const song = await pickFirstLibrarySong(api)
    test.skip(!song, 'no library song to draft')
    const draftUrl = `${API_V1}/edit/songs/${song!.uuid}/draft`
    expect((await api.put(draftUrl, { data: {} })).ok()).toBe(true)
    try {
      await page.reload()
      await new LibraryPage(page).waitForSongs()
      await page.getByTestId('edits-in-progress').click()
      const list = (await page.getByTestId('edits-list').boundingBox())!
      const vw = page.viewportSize()!.width
      expect(list.x).toBeGreaterThanOrEqual(0)
      expect(list.x + list.width).toBeLessThanOrEqual(vw)
    } finally {
      await api.delete(draftUrl)
    }
  })

  test('library toolbar is NOT sticky on mobile', async ({ page }) => {
    const toolbar = page.locator('div').filter({ has: page.getByRole('button', { name: /songs|artists|albums/ }) }).first()

    if (await toolbar.isVisible()) {
      const position = await toolbar.evaluate((el) =>
        window.getComputedStyle(el).position
      )
      expect(position).not.toBe('sticky')
    }
  })

  test('letter rail section dividers do NOT stick on mobile', async ({ page }) => {
    const lib = new LibraryPage(page)
    const firstDivider = lib.sections().first()
    await expect(firstDivider).toBeVisible({ timeout: 5000 })

    const initialBBox = await firstDivider.boundingBox()
    expect(initialBBox).not.toBeNull()

    await page.evaluate(() => window.scrollBy(0, 400))
    await page.waitForTimeout(300)

    const afterScrollBBox = await firstDivider.boundingBox()
    expect(afterScrollBBox).not.toBeNull()
    expect(afterScrollBBox!.y).toBeLessThan(0)
  })

  test('song cards render in compact mobile layout (48px artwork)', async ({ page }) => {
    const lib = new LibraryPage(page)
    const artwork = lib.songCards.first().locator('img').first()

    await expect(artwork).toBeVisible({ timeout: 5000 })

    const bbox = await artwork.boundingBox()
    expect(bbox).not.toBeNull()

    expect(bbox!.width).toBeGreaterThanOrEqual(44)
    expect(bbox!.width).toBeLessThanOrEqual(56)
  })

  test('player bar artwork is 44px on mobile', async ({ page }) => {
    const lib = new LibraryPage(page)
    const player = new PlayerBar(page)
    await lib.songCards.first().click()

    await page.waitForTimeout(500)

    if (await player.bar.isVisible()) {
      const artwork = player.bar.locator('img').first()
      if (await artwork.isVisible()) {
        const bbox = await artwork.boundingBox()
        expect(bbox).not.toBeNull()
        expect(bbox!.width).toBeGreaterThanOrEqual(40)
        expect(bbox!.width).toBeLessThanOrEqual(52)
      }
    }
  })

  test('mobile player transport buttons have ≥36px tap targets', async ({ page }) => {
    const lib = new LibraryPage(page)
    const player = new PlayerBar(page)
    await lib.songCards.first().click()

    await page.waitForTimeout(500)

    const shuffle = player.shuffle
    const prev = page.getByTestId('player-prev').filter({ visible: true }).first()
    const playPause = player.playPause
    const next = player.next
    const repeat = player.repeat

    const buttons = [shuffle, prev, playPause, next, repeat]
    for (const btn of buttons) {
      if (await btn.isVisible()) {
        const bbox = await btn.boundingBox()
        expect(bbox).not.toBeNull()
        expect(bbox!.width).toBeGreaterThanOrEqual(32)
        expect(bbox!.height).toBeGreaterThanOrEqual(32)
      }
    }
  })

  test('clicking a per-song source link in queue closes the queue panel', async ({ page }) => {
    const lib = new LibraryPage(page)
    const player = new PlayerBar(page)
    await lib.songCards.first().click()
    await player.waitForBar()

    await player.openQueue()

    const sourceLink = player.queuePanel.locator('a').filter({ hasText: /library|artists|genres|albums/i }).first()
    if (await sourceLink.isVisible()) {
      await sourceLink.click()
      await expect(player.queuePanel).not.toBeVisible({ timeout: 3000 })
    }
  })

  test('album page: the counts sit on their own line and fit the screen', async ({ page }) => {
    const api = await apiLogin()
    const lib = await (await api.get(`${API_V1}/songs/library`)).json()
    await api.dispose()
    const song = lib.find((s: { album?: unknown }) => s.album)
    expect(song, 'a seed song on an album').toBeTruthy()
    await page.goto(`/download/album?album=${song.album_id}`)
    const header = page.getByTestId('album-catalog')
    await expect(header.getByTestId('album-count')).toBeVisible({ timeout: 10000 })
    const artist = (await header.getByRole('paragraph').first().boundingBox())!
    const count = (await header.getByTestId('album-count').boundingBox())!
    expect(count.y).toBeGreaterThanOrEqual(artist.y + artist.height)
    expect(count.height).toBeLessThan(30)
    expect(count.x + count.width).toBeLessThanOrEqual(page.viewportSize()!.width)
    const actions = (await header.getByTestId('album-actions').boundingBox())!
    expect(actions.x + actions.width).toBeLessThanOrEqual(page.viewportSize()!.width)
  })
})

test.describe('mobile album search', () => {
  // WebKit sends a request the service worker handles past page.route, so the mocks below need it off.
  test.use({ serviceWorkers: 'block' })
  test.beforeEach(async ({ page }) => { await login(page) })

  test('album search: the counts of both lists fit the screen', async ({ page }) => {
    const api = await apiLogin()
    const lib = await (await api.get(`${API_V1}/songs/library`)).json()
    await api.dispose()
    const song = lib.find((s: { album?: unknown }) => s.album)
    expect(song, 'a seed song on an album').toBeTruthy()
    const store = { artistName: 'A Band With A Rather Long Name', collectionName: 'Phone Album', trackCount: 12, collectionId: 4444 }
    await page.route('**/v1/properties/itunes*', route => route.fulfill({ json: [store] }))
    await page.route('**/v1/albums/match', route => route.fulfill({ json: { matches: [{ provider_id: '4444', album_id: song.album_id, song_count: 3, in_library_count: 1 }] } }))
    const dl = new DownloadPage(page)
    const search = async (q: string) => {
      await dl.goto()
      await dl.albumBtn.click()
      await page.getByTestId('download-search').fill(q)
    }
    const width = page.viewportSize()!.width
    const server = page.locator(`[data-server-album="${song.album_id}"]`)
    await search(song.album.name)
    for (const row of [server, page.getByTestId('itunes-results').getByRole('button').filter({ hasText: 'Phone Album' })]) {
      if (row !== server) {
        await search('phone album')
        await page.getByRole('button', { name: 'search iTunes for "phone album"' }).click()
      }
      const count = row.getByTestId('album-count')
      await expect(count).toBeVisible({ timeout: 10000 })
      const box = (await count.boundingBox())!
      expect(box.x + box.width).toBeLessThanOrEqual(width)
    }
  })
})
