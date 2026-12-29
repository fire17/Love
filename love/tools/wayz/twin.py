from pathlib import Path
s=Path('original-twin.htm').read_text().replace('</main>',Path('scope.htm').read_text()+'</main>').replace('</script>',Path('scope.js').read_text()+'</script>').replace('value="67"','value="59"')
s=s.replace("one('lens').oninput=size;size()", "if(innerWidth<1080)one('lens').value=46;one('lens').oninput=size;size()")
Path('twin.html').write_text(s)
