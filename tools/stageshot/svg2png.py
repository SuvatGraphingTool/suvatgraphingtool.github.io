import sys, gi
gi.require_version('Rsvg', '2.0')
gi.require_version('GdkPixbuf', '2.0')
from gi.repository import Rsvg, GdkPixbuf
src, dst = sys.argv[1], sys.argv[2]
scale = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0
h = Rsvg.Handle.new_from_file(src)
if scale != 1.0:
    ok, w, ht = h.get_intrinsic_size_in_pixels()
    pb = GdkPixbuf.Pixbuf.new_from_file_at_size(src, int(w * scale), int(ht * scale))
else:
    pb = h.get_pixbuf()
pb.savev(dst, 'png', [], [])
