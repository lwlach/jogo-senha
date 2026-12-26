// The game ships as one page: the script goes inside it, so there is one request and an old file can never meet a new one
export default {
  base: './',
  build: {
    target: 'safari16', // the oldest iPhone the styles work on; newer targets rewrite the media queries
    assetsInlineLimit: Infinity, // pictures go inside the page too
  },
  plugins: [{
    name: 'one-page',
    enforce: 'post',
    generateBundle(_, bundle) {
      const page = bundle['index.html']
      const [name, script] = Object.entries(bundle).find(([, file]) => file.isEntry)
      const code = script.code.replaceAll('</script', '<\\/script')
      page.source = page.source
        .replace(/<script type="module"[^>]*><\/script>/, '')
        .replace('</body>', () => `<script type="module">${code}</script></body>`) // a function: the code is full of $
      delete bundle[name]
    },
  }],
}
