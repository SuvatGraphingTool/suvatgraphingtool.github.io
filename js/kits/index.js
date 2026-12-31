// kits/index.js — every kit, by the name a library scenario gives in `kit`.
// See design/components.md for what a kit is and what each one plugs in.
import { KITS } from './held.js';   // (what the page holds before these are fetched)
import { pair } from './pair.js';
import { journey } from './journey.js';
import { lanes } from './lanes.js';
import { plane } from './plane.js';
import { target } from './target.js';
import { bounce } from './bounce.js';
import { height } from './height.js';
import { catcher } from './catcher.js';
import { trip } from './trip.js';
import { jump } from './jump.js';
import { twoplane } from './twoplane.js';
import { models } from './models.js';
import { bench } from './bench.js';
import { clears } from './clears.js';
import { chain } from './chain.js';
import { collide } from './collide.js';
import { snapshots } from './snapshots.js';
import { xtgraph } from './xtgraph.js';
import { robots } from './robots.js';
import { letters } from './letters.js';
import { twotrains } from './twotrains.js';
import { posts } from './posts.js';
import { vtgraph } from './vtgraph.js';
import { marks } from './marks.js';
import { towards } from './towards.js';
import { ceiling } from './ceiling.js';
import { flighttime } from './flighttime.js';
import { apples } from './apples.js';
import { bridge } from './bridge.js';
import { heightrange } from './heightrange.js';
import { together } from './together.js';
import { roof } from './roof.js';
import { lift } from './lift.js';
import { rocket } from './rocket.js';
import { runway } from './runway.js';
import { river } from './river.js';
import { wind } from './wind.js';
import { heli } from './heli.js';
import { ice } from './ice.js';
import { wall } from './wall.js';
import { hill } from './hill.js';
import { rough } from './rough.js';
import { sink } from './sink.js';
import { slide } from './slide.js';
import { cable } from './cable.js';
import { rope } from './rope.js';
import { pulley } from './pulley.js';
import { beam } from './beam.js';
import { calculus } from './calculus.js';
import { statics } from './statics.js';
import { collision } from './collision.js';
import { power } from './power.js';
import { elastic } from './elastic.js';
import { circular } from './circular.js';
import { com } from './com.js';
import { varforce } from './varforce.js';
import { resisted } from './resisted.js';
import { vcircle } from './vcircle.js';
import { topple } from './topple.js';
import { vcalc } from './vcalc.js';
import { ladder } from './ladder.js';
import { runout } from './runout.js';
import { drive } from './drive.js';
import { tank } from './tank.js';
import { lastfall } from './lastfall.js';
import { course } from './course.js';
import { slopedrop } from './slopedrop.js';
import { bicycle } from './bicycle.js';
import { slopegates } from './slopegates.js';
import { airdrag } from './airdrag.js';
import { force } from './force.js';
import { dropramp } from './dropramp.js';
import { twin } from './twin.js';
import { boundary } from './boundary.js';
import { moondrop } from './moondrop.js';
import { cart } from './cart.js';
import { bow } from './bow.js';
import { LAB_KITS } from './lab.js';
import { WONDER_KITS } from './wonder.js';

Object.assign(KITS, { pair, journey, lanes, plane, target, bounce, height, catcher, trip, jump, twoplane, models, bench, clears, chain, collide, snapshots, xtgraph, robots, letters, twotrains, posts, vtgraph, marks, towards, ceiling, flighttime, apples, bridge, heightrange, together, roof, lift, rocket, runway, river, wind, heli, ice, twin, wall, hill, rough, sink, slide, cable, rope, pulley, beam, calculus, statics, collision, power, elastic, circular, com, varforce, resisted, vcircle, topple, vcalc, ladder, runout, drive, tank, lastfall, course, slopedrop, bicycle, slopegates, airdrag, dropramp, force, boundary,
  // the experiments (js/experiments.js): each of these has a `hand`
  moondrop, cart, bow, ...LAB_KITS,
  // and those beyond SUVAT (js/wonders.js)
  ...WONDER_KITS });
export { KITS };
