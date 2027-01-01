import pathlib

def patch(path, pairs):
    p = pathlib.Path(path)
    s = p.read_text(encoding="utf-8")
    for old, new in pairs:
        if s.count(old) != 1:
            raise SystemExit("patch anchor not found once in %s: %r" % (path, old[:60]))
        s = s.replace(old, new)
    p.write_text(s, encoding="utf-8")

patch("README.md", [(
    "- Daily build: 2026-12-31\n- Version: 1.1.0\n",
    "- Daily build: 2027-01-01\n- Version: 1.1.1\n"
)])

patch("core.js", [("  var BRAKE_REGEN = 9;", "  var BRAKE_REGEN = 12;")])

patch("game.js", [('  DB.version = "1.1.0";', '  DB.version = "1.1.1";')])

patch("package.json", [('  "version": "1.1.0",', '  "version": "1.1.1",')])

patch("package-lock.json", [(
"""  "version": "1.1.0",
  "lockfileVersion": 3,
  "requires": true,
  "packages": {
    "": {
      "name": "drift-bay",
      "version": "1.1.0",""",
"""  "version": "1.1.1",
  "lockfileVersion": 3,
  "requires": true,
  "packages": {
    "": {
      "name": "drift-bay",
      "version": "1.1.1","""
)])
