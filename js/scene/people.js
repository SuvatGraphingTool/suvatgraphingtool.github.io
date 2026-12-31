// people.js — who somebody is, from what the question calls them, and what they wear for it.
//
// "A zombie", "a lollipop lady", "a sumo wrestler": each is somebody, and is drawn as somebody. A word this file knows is
// a person; so is any word that ends as people's words do (a fireman, a violinist, an electrician). What they wear is a
// short description that js/render/models3d/dress.js puts on the figure. Nothing here is worked out or measured.

import { WHO } from './sizes.js';

const MORE = /\b(bagpiper|piper|trumpeter|fiddler|busker|dj|geezer|dude|scaffolder|chimney sweep|caddie|youtuber|hobbit|beekeeper|poacher|zombie|mermaid|merman|vampire|ghoul|mummy|witch|warlock|sorcerer|sorceress|fairy|pixie|gnome|goblin|troll|ogre|giant|giantess|dwarf|leprechaun|genie|werewolf|yeti|bigfoot|angel|devil|demon|cupid|alien|martian|archer|gladiator|samurai|emperor|empress|pharaoh|duke|duchess|baron|baroness|lord|jester|monk|nun|priest|vicar|bishop|pope|detective|sheriff|convict|prisoner|robber|bandit|outlaw|smuggler|lumberjack|miner|welder|mechanic|carpenter|engineer|bricklayer|roofer|decorator|cleaner|porter|courier|messenger|delivery driver|trucker|cabbie|conductor|librarian|judge|lawyer|barrister|banker|accountant|secretary|boss|manager|coach|trainer|umpire|cricketer|batsman|batter|bowler|fielder|golfer|skateboarder|snowboarder|rollerblader|bobsledder|curler|fencer|boxer|bodybuilder|marathon runner|hurdler|javelin thrower|shot ?putter|discus thrower|hammer thrower|rower|canoeist|kayaker|windsurfer|kitesurfer|water-?skier|snorkeller|scuba diver|abseiler|mountaineer|rock climber|skier|equestrian|cheerleader|majorette|drummer|guitarist|singer|actor|actress|comedian|mime|puppeteer|ringmaster|lion tamer|trapeze artist|stilt walker|tourist|camper|shopper|commuter|pedestrian|neighbour|uncle|aunt|auntie|grandma|grandpa|granny|grandad|grandmother|grandfather|nephew|niece|cousin|twin|bride|groom|bridesmaid|infant|pupil|schoolboy|schoolgirl|scout|cadet|recruit|marine|commando|paratrooper|general|colonel|sergeant|navigator|stowaway|castaway|hero|heroine|villain|henchman|lollipop lady|lollipop man|milkman|fisherman|snowman builder|beekeeper|shepherd|shepherdess|butler|maid|bellboy|hairdresser|barber|dentist|surgeon|paramedic|vet|inventor|chemist|physicist|mathematician|hunter|tamer|competitor|contestant|opponent|participant|volunteer|spectator|fan|visitor|guest|stranger|somebody|someone|nobody|body ?builder|tug of war team|bather|paddler|sunbather|busker|tightrope artist|circus performer|performer|daredevil|escapologist|human cannonball|harry potter|alice|wakeboarder|wingsuit flyer|base jumper|striker|winger|midfielder|quarterback|linebacker|judoka|karateka|luger|tobogganist|sledger|caver|potholer|chimney sweep|isaac newton|newton|galileo|einstein|albert einstein|sherlock holmes|dracula|frankenstein|frankenstein[’']?s monster|the hulk|hulk|mario|luigi|shrek|gruffalo|minion|cinderella|snow white|rapunzel|hansel|gretel|romeo|juliet|jack|jill|aladdin|spider-?man|wonder woman|king kong|joker|joust?er|referee|linesman|cox|coxswain|helmsman|sprinter|usain bolt|pharaoh|roman|centurion|legionary|spartan|zookeeper|lumberjill|snowball thrower|street performer|breakdancer|dancer|bouncer|usher|flight attendant|air hostess|bob the builder)s?$/i;
const ENDS = /(?:[a-z]{2}(?:man|woman|men|women|person|boy|girl|lady)|(?:cycl|violin|pian|art|flor|scient|tour|motor|parachut|canoe|guitar|cell|harp|flaut|novel|chem|geolog|biolog|balloon)ist|(?:electric|music|magic|techn|mathemat|phys|opt|polit)ician)s?$/i;
const NOT = /^(snowm[ae]n|walkman|pacman|talisman|german|human cannon|doberman|cayman|ottoman|postman's.*)$/i;

/** is this word somebody? */
export const isPerson = (noun) => { const n = String(noun || '').toLowerCase().trim(); return !!n && !NOT.test(n) && (new RegExp(`${WHO.source.slice(0, -2)}$`, 'i').test(n) || MORE.test(n) || ENDS.test(n)); };

/** what each wears: colours by part (top, arm, leg, shin, shoe, skin, hair), a hat by name, more by name; tall: how tall beside a grown person */
const WEARS = [
  [/zombie|ghoul|undead/, { skin: 0x8fae7a, top: 0x5d6b62, arm: 0x8fae7a, leg: 0x4a4238, shin: 0x4a4238, shoe: 0x2b2620, hair: 0x3a3a30, reach: true, torn: true }],
  [/mermaid|merman/, { top: 0x9a4fb0, arm: null, leg: 0x2aa394, tail: 0x2aa394, hair: 0xc2482c, long: true }],
  [/vampire|dracula/, { skin: 0xe6dcd6, top: 0x1b1b22, arm: 0x1b1b22, leg: 0x16161c, shin: 0x16161c, shoe: 0x111114, hair: 0x101014, cape: 0x7c1220 }],
  [/\bmummy\b(?!.*\bdad)/, { skin: 0xe6dcc0, top: 0xe6dcc0, arm: 0xded2b2, leg: 0xe6dcc0, shin: 0xded2b2, shoe: 0xe6dcc0, hair: 0xe6dcc0 }],
  [/clown|jester|harlequin/, { skin: 0xf6e7dc, top: 0xf0c022, arm: 0x2f6fc4, leg: 0xd8322c, shin: 0x2f6fc4, shoe: 0xd8322c, hair: 0xf0661e, nose: 0xe0202a, frizz: true, ruff: 0xffffff, bigShoes: true }],
  [/pirate|buccaneer|smuggler/, { top: 0xf0ece0, arm: 0xf0ece0, leg: 0x3a2f4a, shin: 0x1f1a18, shoe: 0x1f1a18, hair: 0x2a1c14, hat: 'pirate', waistcoat: 0x8c1f24, patch: true, beard: 0x2a1c14 }],
  [/knight|crusader|gladiator|lancelot/, { skin: 0xb9c0c8, top: 0xb9c0c8, arm: 0xaab2bb, leg: 0xb9c0c8, shin: 0xaab2bb, shoe: 0x8d959e, metal: true, hat: 'knight', tabard: 0xb4232a }],
  [/wizard|warlock|sorcerer|merlin|gandalf|magician|harry potter/, { top: 0x3a3f8f, arm: 0x3a3f8f, leg: 0x2c3070, shin: 0x2c3070, shoe: 0x3b2a1c, hair: 0xe6e6e2, hat: 'pointy', hatC: 0x3a3f8f, beard: 0xe6e6e2, robe: 0x3a3f8f }],
  [/witch|sorceress/, { skin: 0x9fbf6a, top: 0x2b2338, arm: 0x2b2338, leg: 0x4a2f63, shin: 0x4a2f63, shoe: 0x111114, hair: 0xc9622a, hat: 'pointy', hatC: 0x1d1728, robe: 0x2b2338, long: true }],
  [/santa|father christmas/, { top: 0xc4202a, arm: 0xc4202a, leg: 0xc4202a, shin: 0x1b1b1e, shoe: 0x1b1b1e, hair: 0xf6f6f2, hat: 'bobble', hatC: 0xc4202a, beard: 0xf6f6f2, belly: 1.3, belt: 0x1b1b1e }],
  [/sumo/, { top: 0xd69a72, arm: 0xd69a72, leg: 0x2a3560, shin: 0xd69a72, shoe: 0xd69a72, hair: 0x16110e, belly: 1.7, wide: 1.3, bun: true }],
  [/\bking\b|emperor|pharaoh/, { top: 0x7c1f6a, arm: 0x7c1f6a, leg: 0x2c2440, shin: 0x2c2440, shoe: 0x3b2a1c, hat: 'crown', beard: 0x6b4a2c, hair: 0x6b4a2c, cape: 0xa8182a }],
  [/\bqueen\b|princess|empress|duchess|bride|cinderella/, { top: 0xd06aa8, arm: null, leg: 0xd06aa8, shoe: 0xf0f0ee, hair: 0xd8b04a, hat: 'crown', skirt: 0xd06aa8, long: true }],
  [/ballerina|ballet|\bfairy\b|pixie/, { top: 0xf2a6c4, arm: null, leg: 0xf2a6c4, shin: 0xf6d2dc, shoe: 0xf2a6c4, hair: 0x4a2c1c, tutu: 0xf8c8da, bun: true }],
  [/isaac newton|\bnewton\b|galileo|einstein/, { top: 0x5a3a2c, arm: 0x5a3a2c, leg: 0x3a2f2a, shin: 0xf0ece0, shoe: 0x1f1a18, hair: 0xd8d2c8, long: true, coat: 0x5a3a2c, bib: 0xf6f3ea }],
  [/sherlock/, { top: 0x7a6242, arm: 0x7a6242, leg: 0x4a4038, shin: 0x4a4038, shoe: 0x2a2018, cape: 0x6a5436, hat: 'cap', hatC: 0x7a6242 }],
  [/hulk|shrek/, { skin: 0x6fae48, top: 0x6fae48, arm: null, leg: 0x5a3f80, shin: null, shoe: 0x6fae48, hair: 0x1c2016, belly: 1.15, wide: 1.4 }],
  [/\bmario\b/, { top: 0xd8262a, arm: 0xd8262a, leg: 0x2456c0, shin: 0x2456c0, shoe: 0x5a3418, hat: 'cap', hatC: 0xd8262a, bibs: 0x2456c0, belly: 1.25 }],
  [/luigi/, { top: 0x2f9a3e, arm: 0x2f9a3e, leg: 0x2456c0, shin: 0x2456c0, shoe: 0x5a3418, hat: 'cap', hatC: 0x2f9a3e, bibs: 0x2456c0 }],
  [/minion/, { skin: 0xf4d03a, top: 0xf4d03a, arm: null, leg: 0x2f5aa8, shin: 0x2f5aa8, shoe: 0x1b1b1e, hair: 0xf4d03a, bibs: 0x2f5aa8, belly: 1.4, wide: 1.2 }],
  [/gruffalo|king kong|frankenstein/, { skin: 0x7a5a3a, top: 0x6a4a2c, arm: 0x6a4a2c, leg: 0x6a4a2c, shin: 0x6a4a2c, shoe: 0x4a3420, hair: 0x4a3420, belly: 1.3, wide: 1.3 }],
  [/spider-?man/, { skin: 0xd0242a, top: 0xd0242a, arm: 0xd0242a, leg: 0x2456c0, shin: 0xd0242a, shoe: 0xd0242a, hair: 0xd0242a }],
  [/wingsuit|base jumper/, { top: 0xe0402c, arm: 0xe0402c, leg: 0x22262e, shin: 0x22262e, shoe: 0x22262e, hat: 'hard', hatC: 0x22262e, cape: 0xe0402c }],
  [/judo|karate/, { top: 0xf6f6f2, arm: 0xf6f6f2, leg: 0xf6f6f2, shin: 0xf6f6f2, shoe: 0xd69a72, belt: 0x1b1b1e }],
  [/quarterback|linebacker/, { top: 0x24407c, arm: 0x24407c, leg: 0xe8e6de, shin: 0xe8e6de, shoe: 0x1b1b1e, hat: 'hard', hatC: 0xd8dce2, wide: 1.25 }],
  [/luger|tobogganist|bobsled/, { top: 0xc8202a, arm: 0xc8202a, leg: 0x22262e, shin: 0x22262e, shoe: 0x22262e, hat: 'hard', hatC: 0xf0f0ec }],
  [/caver|potholer/, { top: 0xd86a1e, arm: 0xd86a1e, leg: 0xd86a1e, shin: 0xd86a1e, shoe: 0x2a2a2a, hat: 'hard', hatC: 0xf4cc22, band: 0xf0f2e0 }],
  [/chimney sweep/, { top: 0x2c2a2c, arm: 0x2c2a2c, leg: 0x3a3638, shin: 0x3a3638, shoe: 0x1b1b1e, hat: 'cap', hatC: 0x1f1d1f }],
  [/policem|police|sheriff|constable/, { top: 0x1c2a48, arm: 0x1c2a48, leg: 0x16203a, shin: 0x16203a, shoe: 0x111114, hat: 'police', vest: 0xd8e020 }],
  [/firem|firefighter/, { top: 0xc8962a, arm: 0xc8962a, leg: 0xc8962a, shin: 0xc8962a, shoe: 0x1b1b1e, hat: 'hard', hatC: 0xf0c81e, band: 0xe8f04a }],
  [/builder|worker|miner|welder|engineer|bricklay|roofer|plumber|electrician|carpenter|mechanic|lollipop/, { top: 0xf07a1e, arm: 0x2f3b4c, leg: 0x2f4a78, shin: 0x2f4a78, shoe: 0x6a4a2c, hat: 'hard', hatC: 0xf4cc22, band: 0xf0f2e0 }],
  [/chef|baker|cook\b/, { top: 0xf6f6f2, arm: 0xf6f6f2, leg: 0x3a3f48, shin: 0x3a3f48, shoe: 0x1b1b1e, hat: 'chef', apron: 0xffffff }],
  [/waiter|waitress|butler|groom|bellboy|ringmaster|conductor/, { top: 0x1b1b20, arm: 0x1b1b20, leg: 0x1b1b20, shin: 0x1b1b20, shoe: 0x111114, bib: 0xf6f6f2 }],
  [/farmer|shepherd|scarecrow|gardener/, { top: 0xa8483a, arm: 0xa8483a, leg: 0x3a5a8c, shin: 0x3a5a8c, shoe: 0x2f4a30, hat: 'straw', bibs: 0x3a5a8c }],
  [/cowboy|cowgirl|outlaw|bandit/, { top: 0xb0602c, arm: 0xb0602c, leg: 0x34507c, shin: 0x34507c, shoe: 0x5a3a20, hat: 'cowboy', waistcoat: 0x5a3a22 }],
  [/doctor|surgeon|scientist|professor|chemist|dentist|physicist|inventor/, { top: 0xf4f6f6, arm: 0xf4f6f6, leg: 0x3a4250, shin: 0x3a4250, shoe: 0x22252a, coat: 0xf4f6f6 }],
  [/nurse|paramedic|vet\b/, { top: 0x4a90b8, arm: null, leg: 0x4a90b8, shin: 0x4a90b8, shoe: 0xf6f6f3 }],
  [/ninja|burglar|thief|robber|spy/, { top: 0x1b1d24, arm: 0x1b1d24, leg: 0x1b1d24, shin: 0x1b1d24, shoe: 0x14151a, hair: 0x1b1d24, hat: 'mask' }],
  [/viking/, { top: 0x7a5232, arm: 0x8c6b4a, leg: 0x4a3a2c, shin: 0x6a4a30, shoe: 0x3b2a1c, hair: 0xc88a3a, beard: 0xc88a3a, hat: 'viking' }],
  [/superhero|superman|batman|supergirl|superwoman|hero\b/, { top: 0x2456c0, arm: 0x2456c0, leg: 0x2456c0, shin: 0xc8202a, shoe: 0xc8202a, cape: 0xc8202a, belt: 0xf0c022 }],
  [/soldier|commando|marine|sergeant|general|paratrooper|cadet/, { top: 0x5a6642, arm: 0x5a6642, leg: 0x5a6642, shin: 0x5a6642, shoe: 0x2a241c, hat: 'hard', hatC: 0x4a5638 }],
  [/convict|prisoner/, { top: 0xe87a1e, arm: 0xe87a1e, leg: 0xe87a1e, shin: 0xe87a1e, shoe: 0x2a2a2a }],
  [/caveman|cavewoman|tarzan/, { top: 0x9a6a3a, arm: null, leg: 0x9a6a3a, shin: null, shoe: 0xd69a72, hair: 0x3a2414, beard: 0x3a2414 }],
  [/elf|gnome|leprechaun|goblin|pixie|robin hood|dwarf/, { top: 0x2f8a3e, arm: 0x2f8a3e, leg: 0x8a5a2c, shin: 0x2f8a3e, shoe: 0x8a2a24, hat: 'bobble', hatC: 0xc4302a }],
  [/troll|ogre|\byeti|bigfoot/, { skin: 0x7a9a5a, top: 0x7a5a3a, arm: null, leg: 0x5a4630, shin: null, shoe: 0x7a9a5a, belly: 1.3, wide: 1.25 }],
  [/alien|martian/, { skin: 0x6cc86a, top: 0x8a94a0, arm: 0x8a94a0, leg: 0x8a94a0, shin: 0x8a94a0, shoe: 0x5a626c, hair: 0x6cc86a, eyes: true }],
  [/cricketer|batsm|batter|bowler|umpire|fielder/, { top: 0xf6f5ee, arm: null, leg: 0xf6f5ee, shin: 0xf6f5ee, shoe: 0xf6f6f3, hat: 'cap', hatC: 0x24407c }],
  [/boxer|wrestler|bodybuilder|weightlifter/, { top: 0xd69a72, arm: null, leg: 0x2456c0, shin: null, shoe: 0x1b1b1e, wide: 1.12, belt: 0xc89a2a }],
  [/swimmer|diver|surfer|lifeguard|bather|sunbather/, { top: 0xd69a72, arm: null, leg: 0x1f5fb4, shin: null, shoe: 0xd69a72 }],
  [/water-? ?skier|wakeboarder|windsurfer|kitesurfer|canoeist|kayaker|rower|jet ?skier/, { top: 0xf0902a, arm: 0x22262e, leg: 0x22262e, shin: 0x22262e, shoe: 0x22262e, vest: 0xf0902a }],
  [/monk|nun|priest|vicar|bishop/, { top: 0x5a4030, arm: 0x5a4030, leg: 0x5a4030, shin: 0x5a4030, shoe: 0x3a2a1c, robe: 0x5a4030, belt: 0xd8c89a }],
  [/teacher|manager|banker|lawyer|boss|commuter|accountant|gentleman/, { top: 0x2c3a56, arm: 0x2c3a56, leg: 0x2c3a56, shin: 0x2c3a56, shoe: 0x22201e, bib: 0xf6f6f2, tie: 0xb0242e }],
  [/ice[- ]?skater|figure[- ]skater/, { top: 0x7a3a9a, arm: 0x7a3a9a, leg: 0x2a2440, shin: 0x2a2440, shoe: 0xf6f6f3 }],
  [/skater|skateboarder|rollerblader/, { top: 0x2f9a7a, arm: null, leg: 0x3a4a68, shin: 0x3a4a68, shoe: 0xf6f6f3, hat: 'hard', hatC: 0x22262e }],
  [/grand(?:ma|mother)|granny|nan\b/, { top: 0x9a6ab0, arm: 0x9a6ab0, leg: 0x6a5a7a, shoe: 0x4a3a34, hair: 0xe0e0dc, bun: true, skirt: 0x6a5a7a }],
  [/grand(?:pa|dad|father)|old man/, { top: 0x6a7a4a, arm: 0x6a7a4a, leg: 0x5a4a3a, shin: 0x5a4a3a, shoe: 0x3a2a20, hair: 0xe0e0dc, beard: 0xe0e0dc }],
  [/\b(woman|lady|mother|mum|mummy|aunt(?:ie)?|sister|girl|schoolgirl|daughter|niece|actress)\b/, { top: 0x2f8aa8, leg: 0x2b3550, hair: 0x4a2a18, long: true }],
];
const TALL = [[/\bgiant(?:ess)?\b/, 3.2], [/ogre|troll|\byeti|bigfoot/, 1.4], [/\bbaby|infant/, 0.42], [/toddler/, 0.52], [/minion/, 0.55], [/hulk|gruffalo/, 1.35], [/king kong/, 4], [/gnome|leprechaun|goblin|\belf\b|pixie|\bfairy\b/, 0.6], [/dwarf/, 0.72], [/\bchild|\bkid\b|pupil|schoolboy|schoolgirl/, 0.76], [/\bboy\b|\bgirl\b/, 0.84]];

/** { wears, tall } of whoever a question names; wears null for the plain figure */
export function dressOf(noun) {
  const n = String(noun || '').toLowerCase();
  return { wears: WEARS.find(([re]) => re.test(n))?.[1] || null, tall: TALL.find(([re]) => re.test(n))?.[1] || 1 };
}
