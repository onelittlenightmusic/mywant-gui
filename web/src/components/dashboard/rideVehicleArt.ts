// Generated from the ride mock (1 マスに収める・向き 4 つ): each vehicle in
// one cell (viewBox 0 0 100 100), seen from the side going right (left is
// that mirrored), from the front coming down, from behind going up. "back"
// is drawn behind the two who ride, "front" over them; __C__ is the
// character's colour. The seats are where each sits: centre x, y and the
// radius of their badge, in the same 100 units.
/* eslint-disable */
export const RIDE_ART: Record<string, Record<'right' | 'down' | 'up', { back: string; front: string }>> = {
 "golf_cart": {
  "right": {
   "back": "<ellipse cx=\"50\" cy=\"92\" rx=\"38\" ry=\"4\" fill=\"rgba(0,0,0,.25)\"/><rect x=\"12\" y=\"13\" width=\"74\" height=\"5\" rx=\"2.5\" fill=\"#f2efe6\"/><path d=\"M17 18 V61 M82 18 L79 61\" stroke=\"#cfd8d3\" stroke-width=\"2.4\" stroke-linecap=\"round\"/><rect x=\"9\" y=\"47\" width=\"6\" height=\"14\" rx=\"2\" fill=\"#8b5a2b\" stroke=\"#5e3a17\" stroke-width=\".8\"/><path d=\"M10.5 47 L10 43 M12 47 L12.5 42.5 M13.5 47 L14.5 44\" stroke=\"#cfd8d3\" stroke-width=\"1.1\" stroke-linecap=\"round\"/><rect x=\"21\" y=\"42\" width=\"4\" height=\"18\" rx=\"2\" fill=\"#f2efe6\"/><rect x=\"48\" y=\"42\" width=\"4\" height=\"18\" rx=\"2\" fill=\"#f2efe6\"/><path d=\"M77 60 L72 48\" stroke=\"#2b3a31\" stroke-width=\"2\" stroke-linecap=\"round\"/>",
   "front": "<path d=\"M11 67 C11 62 14 60 19 60 H80 C87 60 91 64 92 70 L92 78 H11 Z\" fill=\"__C__\" stroke=\"rgba(0,0,0,.3)\" stroke-width=\"1.2\"/><path d=\"M18 69 H86\" stroke=\"rgba(255,255,255,.35)\" stroke-width=\"1\"/><circle cx=\"89\" cy=\"67\" r=\"2\" fill=\"#f6c453\"/><circle cx=\"26\" cy=\"80\" r=\"8.5\" fill=\"#1f2a24\" stroke=\"#0e1512\" stroke-width=\"2.5\"/><circle cx=\"26\" cy=\"80\" r=\"3.2\" fill=\"#cfd8d3\"/><circle cx=\"77\" cy=\"80\" r=\"8.5\" fill=\"#1f2a24\" stroke=\"#0e1512\" stroke-width=\"2.5\"/><circle cx=\"77\" cy=\"80\" r=\"3.2\" fill=\"#cfd8d3\"/>"
  },
  "down": {
   "back": "<ellipse cx=\"50\" cy=\"92\" rx=\"38\" ry=\"4\" fill=\"rgba(0,0,0,.25)\"/><rect x=\"12\" y=\"11\" width=\"76\" height=\"6\" rx=\"3\" fill=\"#f2efe6\"/><path d=\"M17 17 V60 M83 17 V60\" stroke=\"#cfd8d3\" stroke-width=\"2.4\" stroke-linecap=\"round\"/>",
   "front": "<rect x=\"11\" y=\"58\" width=\"78\" height=\"24\" rx=\"9\" fill=\"__C__\" stroke=\"rgba(0,0,0,.3)\" stroke-width=\"1.2\"/><circle cx=\"23\" cy=\"67\" r=\"3.4\" fill=\"#f6c453\"/><circle cx=\"77\" cy=\"67\" r=\"3.4\" fill=\"#f6c453\"/><rect x=\"38\" y=\"72\" width=\"24\" height=\"3\" rx=\"1.5\" fill=\"rgba(0,0,0,.25)\"/><ellipse cx=\"38\" cy=\"58\" rx=\"7\" ry=\"2.4\" fill=\"none\" stroke=\"#2b3a31\" stroke-width=\"2\"/><rect x=\"13\" y=\"78\" width=\"11\" height=\"13\" rx=\"3\" fill=\"#1f2a24\"/><rect x=\"76\" y=\"78\" width=\"11\" height=\"13\" rx=\"3\" fill=\"#1f2a24\"/>"
  },
  "up": {
   "back": "<ellipse cx=\"50\" cy=\"92\" rx=\"38\" ry=\"4\" fill=\"rgba(0,0,0,.25)\"/><rect x=\"12\" y=\"11\" width=\"76\" height=\"6\" rx=\"3\" fill=\"#f2efe6\"/><path d=\"M17 17 V60 M83 17 V60\" stroke=\"#cfd8d3\" stroke-width=\"2.4\" stroke-linecap=\"round\"/>",
   "front": "<rect x=\"11\" y=\"58\" width=\"78\" height=\"24\" rx=\"9\" fill=\"__C__\" stroke=\"rgba(0,0,0,.3)\" stroke-width=\"1.2\"/><rect x=\"17\" y=\"64\" width=\"9\" height=\"5\" rx=\"2\" fill=\"#ef6b6b\"/><rect x=\"74\" y=\"64\" width=\"9\" height=\"5\" rx=\"2\" fill=\"#ef6b6b\"/><rect x=\"46\" y=\"64\" width=\"9\" height=\"12\" rx=\"2.5\" fill=\"#8b5a2b\" stroke=\"#5e3a17\" stroke-width=\".8\"/><path d=\"M48 64 L47.5 60 M50.5 64 L50.5 59.5 M53 64 L54 60.5\" stroke=\"#cfd8d3\" stroke-width=\"1.1\" stroke-linecap=\"round\"/><rect x=\"13\" y=\"78\" width=\"11\" height=\"13\" rx=\"3\" fill=\"#1f2a24\"/><rect x=\"76\" y=\"78\" width=\"11\" height=\"13\" rx=\"3\" fill=\"#1f2a24\"/>"
  }
 },
 "car": {
  "right": {
   "back": "<ellipse cx=\"50\" cy=\"92\" rx=\"38\" ry=\"4\" fill=\"rgba(0,0,0,.25)\"/><path d=\"M66 58 L74 44 L78 45 L72 58 Z\" fill=\"#d7ecfb\" stroke=\"rgba(0,0,0,.25)\" stroke-width=\"1\"/>",
   "front": "<path d=\"M8 70 C8 62 13 58 22 58 H80 C88 58 93 63 93 70 L93 78 H8 Z\" fill=\"__C__\" stroke=\"rgba(0,0,0,.3)\" stroke-width=\"1.2\"/><path d=\"M50 60 V76\" stroke=\"rgba(0,0,0,.25)\" stroke-width=\"1\"/><rect x=\"55\" y=\"64\" width=\"7\" height=\"2\" rx=\"1\" fill=\"rgba(0,0,0,.3)\"/><circle cx=\"90\" cy=\"65\" r=\"2.2\" fill=\"#f6c453\"/><rect x=\"7\" y=\"63\" width=\"3\" height=\"4\" rx=\"1\" fill=\"#ef6b6b\"/><circle cx=\"24\" cy=\"80\" r=\"8.5\" fill=\"#1f2a24\" stroke=\"#0e1512\" stroke-width=\"2.5\"/><circle cx=\"24\" cy=\"80\" r=\"3.2\" fill=\"#cfd8d3\"/><circle cx=\"76\" cy=\"80\" r=\"8.5\" fill=\"#1f2a24\" stroke=\"#0e1512\" stroke-width=\"2.5\"/><circle cx=\"76\" cy=\"80\" r=\"3.2\" fill=\"#cfd8d3\"/>"
  },
  "down": {
   "back": "<ellipse cx=\"50\" cy=\"92\" rx=\"38\" ry=\"4\" fill=\"rgba(0,0,0,.25)\"/><path d=\"M24 58 L30 40 H70 L76 58 Z\" fill=\"#d7ecfb\" fill-opacity=\".55\" stroke=\"rgba(0,0,0,.3)\" stroke-width=\"1.2\"/>",
   "front": "<rect x=\"10\" y=\"57\" width=\"80\" height=\"25\" rx=\"10\" fill=\"__C__\" stroke=\"rgba(0,0,0,.3)\" stroke-width=\"1.2\"/><circle cx=\"22\" cy=\"66\" r=\"4\" fill=\"#f6c453\"/><circle cx=\"78\" cy=\"66\" r=\"4\" fill=\"#f6c453\"/><rect x=\"36\" y=\"64\" width=\"28\" height=\"8\" rx=\"3\" fill=\"rgba(0,0,0,.22)\"/><rect x=\"12\" y=\"78\" width=\"11\" height=\"13\" rx=\"3\" fill=\"#1f2a24\"/><rect x=\"77\" y=\"78\" width=\"11\" height=\"13\" rx=\"3\" fill=\"#1f2a24\"/>"
  },
  "up": {
   "back": "<ellipse cx=\"50\" cy=\"92\" rx=\"38\" ry=\"4\" fill=\"rgba(0,0,0,.25)\"/>",
   "front": "<rect x=\"10\" y=\"57\" width=\"80\" height=\"25\" rx=\"10\" fill=\"__C__\" stroke=\"rgba(0,0,0,.3)\" stroke-width=\"1.2\"/><rect x=\"15\" y=\"63\" width=\"10\" height=\"6\" rx=\"2\" fill=\"#ef6b6b\"/><rect x=\"75\" y=\"63\" width=\"10\" height=\"6\" rx=\"2\" fill=\"#ef6b6b\"/><rect x=\"40\" y=\"68\" width=\"20\" height=\"8\" rx=\"2\" fill=\"#f5f5f0\" stroke=\"rgba(0,0,0,.25)\" stroke-width=\"1\"/><rect x=\"12\" y=\"78\" width=\"11\" height=\"13\" rx=\"3\" fill=\"#1f2a24\"/><rect x=\"77\" y=\"78\" width=\"11\" height=\"13\" rx=\"3\" fill=\"#1f2a24\"/>"
  }
 },
 "sled": {
  "right": {
   "back": "<ellipse cx=\"34\" cy=\"88\" rx=\"26\" ry=\"3.5\" fill=\"rgba(0,0,0,.22)\"/><ellipse cx=\"76\" cy=\"90\" rx=\"13\" ry=\"3\" fill=\"rgba(0,0,0,.22)\"/><path d=\"M52 72 C60 77 64 77 70 70\" fill=\"none\" stroke=\"__C__\" stroke-width=\"2.6\" stroke-linecap=\"round\"/><path d=\"M10 84 H52 C58 84 60 78 56 75\" fill=\"none\" stroke=\"#dfe8e3\" stroke-width=\"2.8\" stroke-linecap=\"round\"/><path d=\"M17 84 V77 M46 84 V77\" stroke=\"#dfe8e3\" stroke-width=\"2.4\" stroke-linecap=\"round\"/><rect x=\"11\" y=\"68\" width=\"43\" height=\"10\" rx=\"3\" fill=\"#b7793f\" stroke=\"#6e431c\" stroke-width=\"1.2\"/><path d=\"M22 69 V77 M33 69 V77 M44 69 V77\" stroke=\"#6e431c\" stroke-opacity=\".55\" stroke-width=\"1\"/>",
   "front": ""
  },
  "down": {
   "back": "<ellipse cx=\"50\" cy=\"66\" rx=\"26\" ry=\"3.5\" fill=\"rgba(0,0,0,.2)\"/><ellipse cx=\"50\" cy=\"93\" rx=\"13\" ry=\"3\" fill=\"rgba(0,0,0,.22)\"/><path d=\"M40 64 C42 72 46 74 47 79 M60 64 C58 72 54 74 53 79\" fill=\"none\" stroke=\"__C__\" stroke-width=\"2.4\" stroke-linecap=\"round\"/><path d=\"M28 64 V56 C28 50 32 48 34 50 M72 64 V56 C72 50 68 48 66 50\" fill=\"none\" stroke=\"#dfe8e3\" stroke-width=\"2.6\" stroke-linecap=\"round\"/><rect x=\"29\" y=\"50\" width=\"42\" height=\"11\" rx=\"3\" fill=\"#b7793f\" stroke=\"#6e431c\" stroke-width=\"1.2\"/>",
   "front": ""
  },
  "up": {
   "back": "<ellipse cx=\"50\" cy=\"38\" rx=\"11\" ry=\"2.6\" fill=\"rgba(0,0,0,.2)\"/><ellipse cx=\"50\" cy=\"92\" rx=\"26\" ry=\"3.5\" fill=\"rgba(0,0,0,.22)\"/><path d=\"M42 70 C43 60 47 52 48 40 M58 70 C57 60 53 52 52 40\" fill=\"none\" stroke=\"__C__\" stroke-width=\"2.4\" stroke-linecap=\"round\"/><path d=\"M28 90 V80 M72 90 V80\" stroke=\"#dfe8e3\" stroke-width=\"2.6\" stroke-linecap=\"round\"/><rect x=\"29\" y=\"72\" width=\"42\" height=\"12\" rx=\"3\" fill=\"#b7793f\" stroke=\"#6e431c\" stroke-width=\"1.2\"/>",
   "front": ""
  }
 }
};

export const RIDE_SEATS: Record<string, Record<'right' | 'down' | 'up', { you: [number, number, number]; drv: [number, number, number] }>> = {"golf_cart": {"right": {"you": [35, 47, 10], "drv": [61, 45, 11]}, "down": {"you": [62, 38, 9.5], "drv": [38, 47, 11.5]}, "up": {"drv": [62, 37, 9.5], "you": [33, 46, 11.5]}}, "car": {"right": {"you": [33, 49, 10], "drv": [59, 47, 11]}, "down": {"you": [62, 40, 9.5], "drv": [38, 48, 11.5]}, "up": {"drv": [62, 39, 9.5], "you": [36, 47, 11.5]}}, "sled": {"right": {"you": [31, 58, 10], "drv": [77, 74, 12]}, "down": {"you": [50, 40, 9.5], "drv": [50, 80, 12]}, "up": {"drv": [50, 29, 10], "you": [50, 64, 11.5]}}};
