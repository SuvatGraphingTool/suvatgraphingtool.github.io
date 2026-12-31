// sizes.js — how high and how big ordinary things are, for whatever a question leaves out.
//
// "A cup is knocked off a kitchen shelf" gives no height. The engine still needs one, and it has to be the
// height of a shelf: not a cliff's. So a thing's height is looked up by what it is called, by the last word
// first ("kitchen shelf" is a shelf), and each use is said to the student as an assumption they can change.
// Metres throughout. Nothing here is worked out: these are everyday sizes, to the nearest sensible figure.

/** the words for someone: whoever is called one of these is drawn as a person */
export const WHO = /\b(person|people|man|woman|men|women|boy|girl|child|kid|student|teacher|skater|runner|sprinter|athlete|gymnast|acrobat|climber|worker|builder|passenger|driver|rider|astronaut|skydiver|parachutist|diver|jumper|father|mother|dad|mum|brother|sister|friend|player|cyclist|swimmer|dancer|baby|toddler|sack-?racer|wrestler|ballerina|sumo|footballer|goalkeeper|referee|policeman|policewoman|soldier|pirate|clown|farmer|painter|builder|walker|passenger|pilot|nurse|doctor|chef|waiter|caveman|knight|king|queen|prince|princess|tarzan|robin hood|superhero|batman|superman|spiderman|santa claus|santa|father christmas|jockey|teenager|adult|baker|butcher|plumber|electrician|gardener|firefighter|fireman|postman|surfer|stuntman|stuntwoman|bungee jumper|high jumper|long jumper|pole vaulter|weightlifter|juggler|magician|wizard|ninja|viking|cowboy|sailor|captain|explorer|hiker|walker|jogger|lady|gentleman|guy|bloke|human|elf|thief|burglar|spy|scientist|professor|lifeguard|(?:roller ?|inline )?blader|rollerblader|roller skater|lad|lass|porter|roofer|tourist|shopper|spectator|commuter|archer|golfer|bowler|fielder|boxer|fencer|hunter|ranger|warden|mechanic|engineer|labourer|(?:fisher|work|bats|repair|police|milk|boat|trades|sports|horse|dust|lumber|service|sales)(?:man|men|woman|women)|angler|rower|canoeist|kayaker|mountaineer|abseiler|caver|trapeze artist|grandmother|grandfather|grandma|grandad|granny|uncle|aunt|neighbour|pupil|hurdler|thrower|catcher|shot ?putter|removal man|carer|janitor|caretaker|cleaner|visitor|volunteer|competitor|contestant|opponent|team ?mate|hero|villain|villager|giant|trampolinist|tightrope walker|zookeeper)s?\b/i;

/** how high the top (or the edge a thing leaves) of each is above what it stands on */
export const HEIGHTS = {
  // indoors
  shelf: 1.5, bookshelf: 1.8, bookcase: 1.8, 'top shelf': 2, mantelpiece: 1.3, windowsill: 1, 'window sill': 1, sill: 1, ledge: 1.2, countertop: 0.9, counter: 0.9, worktop: 0.9,
  worksurface: 0.9, 'work surface': 0.9, sideboard: 0.9, table: 0.75, 'coffee table': 0.45, desk: 0.75, bench: 0.9, workbench: 0.9, stool: 0.6, chair: 0.45, sofa: 0.45, couch: 0.45, armchair: 0.45,
  bed: 0.5, 'bunk bed': 1.6, bunk: 1.6, cot: 0.9, fridge: 1.8, refrigerator: 1.8, freezer: 1.8, cupboard: 2, wardrobe: 2, cabinet: 1.5, locker: 1.8, piano: 1.3, oven: 0.9, cooker: 0.9, sink: 0.9,
  bath: 0.55, bathtub: 0.55, stage: 1, podium: 1, platform: 1, plinth: 1, pedestal: 1, lectern: 1.1, step: 0.18, stairs: 2.6, staircase: 2.6, stair: 0.18, landing: 2.6, ladder: 2.5, stepladder: 1.5,
  ceiling: 2.4, loft: 2.6, attic: 5, mezzanine: 3, banister: 1, box: 0.4, crate: 0.6, stack: 1, conveyor: 1, 'conveyor belt': 1, trampoline: 0.9, vault: 1.35, beam: 1.25, 'snooker table': 0.85, 'pool table': 0.8,
  hand: 1.6, shoulder: 1.4, head: 1.7,
  // out of doors
  kerb: 0.12, curb: 0.12, pavement: 0.12, gate: 1.2, fence: 1.8, hedge: 1.8, wall: 2, 'garden wall': 1.5, 'city wall': 8, 'castle wall': 10, 'castle walls': 10, rampart: 10, battlement: 10, battlements: 10, slide: 2, 'climbing frame': 2.2, swing: 2.2,
  bollard: 1, lamppost: 6, 'lamp post': 6, 'street light': 6, streetlight: 6, flagpole: 8, telegraph: 8, pylon: 40, mast: 15, tree: 5, 'tree house': 3, treehouse: 3, branch: 4, shed: 2.2, garage: 2.6, porch: 2.6, bungalow: 4.5, hut: 2.5,
  tent: 1.5, car: 1.5, van: 2.2, lorry: 3.5, truck: 3.5, bus: 3, 'double decker': 4.4, 'double-decker': 4.4, train: 3.8, trailer: 1.2, wagon: 1.2, cart: 0.9, boat: 1.2, ship: 12, pier: 5, jetty: 2, quay: 3, harbour: 3, dock: 3, raft: 0.3,
  'diving board': 3, 'springboard': 3, 'diving platform': 10, 'high board': 10, 'lifeguard tower': 3, poolside: 0.3,
  balcony: 4, 'first floor window': 4, 'upstairs window': 4, 'bedroom window': 4, window: 4, house: 7, roof: 6, 'house roof': 6, rooftop: 15, church: 15, steeple: 30, spire: 40, lighthouse: 25, windmill: 15, chimney: 8, silo: 15, barn: 6,
  castle: 12, building: 20, 'block of flats': 25, flats: 25, 'office block': 30, 'tower block': 40, skyscraper: 200, tower: 30, 'leaning tower': 56, 'eiffel tower': 300, 'big ben': 96, crane: 40, scaffold: 6, scaffolding: 6, stadium: 25, stand: 10,
  bridge: 15, viaduct: 30, footbridge: 5.5, aqueduct: 30, dam: 50, cliff: 40, 'sea cliff': 40, crag: 20, bluff: 30, precipice: 60, ravine: 40, gorge: 50, canyon: 150, quarry: 25, waterfall: 30, mountain: 300, volcano: 500, hill: 50, dune: 10, bank: 2, riverbank: 2, 'river bank': 2, mound: 3, rock: 1.5, boulder: 1.5,
  dropoff: 5, drop: 5,
};

/** how long each is, the way the motion goes */
export const LENGTHS = {
  shelf: 0.9, bookshelf: 0.9, bookcase: 0.9, mantelpiece: 1.5, windowsill: 1.2, counter: 2, countertop: 2, worktop: 2, sideboard: 1.6, table: 1.6, 'coffee table': 1.1, 'snooker table': 3.6, 'pool table': 2.4, 'table tennis table': 2.74, desk: 1.4, bench: 1.5, workbench: 1.8,
  stool: 0.4, chair: 0.5, sofa: 2, couch: 2, armchair: 0.9, bed: 2, bunk: 2, fridge: 0.7, freezer: 0.7, cupboard: 1, wardrobe: 1.2, cabinet: 0.9, locker: 0.5, piano: 1.5, oven: 0.6, cooker: 0.6, sink: 0.8, bath: 1.7, stage: 6, podium: 1.5, platform: 3,
  box: 0.5, crate: 0.8, basket: 0.5, bin: 0.4, bucket: 0.3, net: 0.05, trampoline: 3, mattress: 2, wall: 0.3, fence: 0.1, hedge: 0.8, gate: 0.1, post: 0.12, pole: 0.12, tree: 0.6, bollard: 0.2, shed: 2.5, garage: 5, hut: 4, house: 9, bungalow: 12, barn: 14, building: 14, tower: 10,
  car: 4.5, van: 5, lorry: 10, truck: 10, bus: 12, train: 60, boat: 8, ship: 80, rock: 1.5, boulder: 1.5, sandpit: 3, pool: 12, 'swimming pool': 25,
};
export const lengthOf = (noun) => lookUp(LENGTHS, noun);

const clean = (s) => String(s || '').toLowerCase().replace(/[’']s\b/g, '').replace(/[^a-z\- ]/g, ' ').replace(/\b(a|an|the|of|his|her|their|my|very|tall|high|low|small|big|large|little|old|wooden|stone|brick|metal|glass|edge|top)\b/g, ' ').replace(/\s+/g, ' ').trim();
const single = (w) => (/(ss|us|is)$/.test(w) ? w : w.replace(/ves$/, 'f').replace(/(ch|sh|x|s)es$/, '$1').replace(/ies$/, 'y').replace(/s$/, ''));

/** the entry of a table a noun means: whole, then its last words, then the longest entry named anywhere in it */
export function lookUp(table, noun) {
  const raw = String(noun || '').toLowerCase().trim();
  if (table[raw] !== undefined) return table[raw];
  const n = clean(raw); if (!n) return undefined;
  if (table[n] !== undefined) return table[n];
  const w = n.split(' ');
  for (let i = 0; i < w.length; i++) { const tail = w.slice(i).join(' '), s = [...w.slice(i, -1), single(w.at(-1))].join(' '); if (table[tail] !== undefined) return table[tail]; if (table[s] !== undefined) return table[s]; }
  const hit = Object.keys(table).filter((k) => new RegExp(`(^|[ -])${k}s?($|[ -])`).test(n)).sort((a, b) => b.length - a.length)[0];
  return hit === undefined ? undefined : table[hit];
}

/** how high something called this usually is (m), or undefined */
export const heightOf = (noun) => lookUp(HEIGHTS, noun);

/** nouns found inside a house, a school or a shop: a scene with one of these to stand on is indoors, unless it says otherwise */
export const INDOORS = /\b(vending machine|photocopier|filing cabinet|washing machine|kitchen|living room|bedroom|bathroom|classroom|lab|laboratory|office|library|corridor|hallway|hall|gym|sports hall|shop|supermarket|warehouse|factory|workshop|aisle|bowling (?:alley|lane)|ten-?pin bowling|treadmill|lift shaft|canteen|restaurant|pub|cafe|theatre|museum|indoors?|inside|room|ceiling|carpet|floorboards|shelf|shelves|bookshelf|bookcase|mantelpiece|worktop|countertop|counter|sideboard|desk|coffee table|kitchen table|dining table|table|bed|bunk|sofa|couch|armchair|chair|stool|fridge|freezer|cupboard|wardrobe|cabinet|stairs|staircase|ban+isters?|piano|oven|cooker|sink|workbench|snooker|pool table|conveyor)\b/i;
export const OUTDOORS = /\b(cliff|sea|ocean|beach|river|lake|field|park|garden|street|road|pavement|playground|grass|sky|tree|hill|mountain|bridge|roof|rooftop|balcony|picnic|patio|terrace|outdoors?|outside|moon|mars|car|bus|train|lorry|boat|ship|plane)\b/i;

/** what goes on flying by itself for as long as it likes: an aircraft, a balloon, a bird (never a rocket, whose fuel runs out) */
export const STAYS_UP = /\b(biplane|triplane|spitfire|concorde|plane|aeroplane|airplane|aircraft|airliner|jet(?![- ]?ski)|bomber|glider|microlight|paraglider|helicopter|chopper|drone|quadcopter|balloon|airship|blimp|zeppelin|ufo|saucer|\w*bird|parrot|toucan|puffin|sparrow|robin|raven|magpie|swallow|kingfisher|peacock|heron|vulture|griffin|hippogriff|dragonfly|mosquito|pigeon|gull|seagull|eagle|hawk|falcon|owl|crow|duck|goose|swan|bat|bee|wasp|butterfly|dragonfly|dragon|pterodactyl|superman|superwoman|superhero|wizard|warlock|sorcerer|genie|magic carpet|flying carpet|santa|sleigh|witch|fairy|ghost|phoenix|pegasus|angel)s?\b/i;

/** can it hold itself up: it flies, floats or hangs on something, so level motion with nothing under it is no mistake */
export const FLIES = /\b(biplane|triplane|spitfire|concorde|ghost|phoenix|pegasus|fairy|plane|aeroplane|airplane|aircraft|airliner|jet(?![- ]?ski)|bomber|fighter|glider|microlight|helicopter|chopper|drone|quadcopter|uav|balloon|airship|blimp|zeppelin|rocket|missile|spaceship|spacecraft|space ?ship|shuttle|satellite|ufo|saucer|kite|\w*bird|parrot|toucan|puffin|sparrow|robin|raven|magpie|swallow|kingfisher|peacock|heron|vulture|griffin|hippogriff|dragonfly|mosquito|pigeon|gull|seagull|eagle|hawk|falcon|owl|crow|duck|goose|geese|swan|bat|bee|wasp|fly|insect|butterfly|moth|dragonfly|dragon|pterodactyl|superman|superwoman|superhero|wizard|warlock|sorcerer|genie|magic carpet|flying carpet|santa|sleigh|supergirl|jetpack|parachut\w*|paraglider|hang glider|hoverboard|hovercraft|cloud|bubble|broomstick|witch|angel|fairy|submarine|fish|shark|whale|dolphin|diver|electron|proton|ion|photon|comet|asteroid|meteor|planet|moon|sun|star|cable ?car|gondola|zip ?wire|zip ?line\w*|lift|elevator|crane|hook)s?\b/i;
