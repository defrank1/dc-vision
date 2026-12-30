"""The two lines Round 9A.2 adds to the map's page: the street detail layer, and the pilot's bar."""
LINE = '<script src="street/marks.js"></script>'
def page(t, bar=True):
    assert t.count(LINE) == 1 and t.count('</body>') <= 1
    t = t.replace(LINE, LINE + '\n<script src="street/detail.js"></script>')
    last = '<script src="close-panel.js"></script>'; assert t.count(last) == 1
    return t.replace(last, last + '\n<script src="street/pilot.js"></script>') if bar else t
