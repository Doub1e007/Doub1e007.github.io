(() => {
  function startMusic(event) {
    if (!event.isTrusted) return
    const player = window.aplayers?.find(item => item.options.fixed)
    if (!player?.audio) return

    document.removeEventListener('click', startMusic, true)
    if (event.target.closest('.aplayer')) return
    if (player.audio.paused && !player.audio.played.length) player.play()
  }

  document.addEventListener('click', startMusic, true)
})()
