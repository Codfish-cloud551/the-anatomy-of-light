// Chrome can cancel a local media range after the entire movie has buffered.
// Verify the exact source, full range and actual decode before accepting that event.
module.exports = function monitorLocalFilm(page, errors) {
  const checks = []
  page.on('requestfailed', req => {
    const url = req.url()
    if (req.resourceType() !== 'media' || !url.startsWith('blob:null/') ||
        req.failure()?.errorText !== 'net::ERR_ABORTED' || req.headers().range !== 'bytes=0-') {
      errors.push(url.slice(0,200))
      return
    }
    checks.push(page.evaluate(src => {
      const v = [...document.querySelectorAll('video')].find(el => el.currentSrc === src)
      return !!v && !v.error && v.readyState >= 2 && v.duration > 40 &&
        v.buffered.length === 1 && v.buffered.start(0) < .05 &&
        v.buffered.end(0) >= v.duration - .05 && v.getVideoPlaybackQuality().totalVideoFrames > 0
    },url).catch(()=>false).then(ok => {
      if (!ok) errors.push(url)
      else console.log('Verified complete local film buffer after range cancellation')
    }))
  })
  return () => Promise.all(checks)
}
