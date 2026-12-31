// plainly.js — WORDS AS A STUDENT TYPES THEM, said again as a book would. Misspellings and shorthand are put right before
// anything reads the question (`spelt`); "if I throw a ball", "0 to 60", "thrown up", "at 30 degrees" with nothing it is
// measured from are only said the long way when the question was not read as it stood (`plainly`). No number is ever made.

const SPELL = [
  // (how long a runway is, is a distance: never a time)
  [/\bhow long (?:must|should|does|do|would|will|is|was|are) (?:the |a |its |their |this )?(runway|track|road|slope|ramp|hill|piste|slide|skid marks?|skid|take-?off run|run-?up|braking distance|stopping distance)(?: (?:need|have|needs|has) to)?(?: be)?\b/gi, 'what distance is the $1'], [/\bwhat (?:is|should be|must be) the (?:least|shortest|minimum|smallest) (?:length|distance) of (?:the )?(runway|track|road)(?: (?:it|he|she|they) needs?| needed| required)?/gi, 'what distance is the $1'],
  [/\bw(?:hat'?s|hats|ats|ot is)\b/gi, 'what is'], [/\bhow(?:'s| is it) fast\b/gi, 'how fast'], [/\bcoeff?(?:icient)?\.?(?: of)? friction\b/gi, 'coefficient of friction'], [/\bcoeff?icient\b|\bcoefficent\b|\bcoeficient\b|\bcoeff\b\.?/gi, 'coefficient'],
  [/\bpull(?:y|ie|ey)s\b/gi, 'pulleys'], [/\bpull(?:y|ie)\b/gi, 'pulley'], [/\bdec+el+[ae]r+ation\b/gi, 'deceleration'], [/\ba(?:c|cc|cs|x)el+[ae]r+ation\b|\bac+eleraton\b/gi, 'acceleration'], [/\bac+el+[ae]r+ates\b/gi, 'accelerates'], [/\bac+el+[ae]r+ating\b/gi, 'accelerating'], [/\bac+el+[ae]r+ate\b/gi, 'accelerate'], [/\bdec+el+[ae]r+ates\b/gi, 'decelerates'],
  [/\bh(?:ight|eigth|iegth|ieght|eighth|igth)\b/gi, 'height'], [/\bvelo(?:sity|cty|citty|ctiy)\b/gi, 'velocity'], [/\bspead\b/gi, 'speed'], [/\bfri(?:citon|cton|ctoin|tion|xion|ccion)\b/gi, 'friction'], [/\bte(?:ntion|nshun|nsoin|nison)\b/gi, 'tension'], [/\bresist(?:ence|ense|anse)\b/gi, 'resistance'],
  [/\bhor(?:izont(?:ial|le|ol)|azontal|isontal|izonal)(ly)?\b/gi, 'horizontal$1'], [/\bhorizontaly\b/gi, 'horizontally'], [/\bvert(?:icaly|icly|ically up)\b/gi, (m) => (/up$/.test(m) ? m : 'vertically')], [/\bvertic(?:le|el)\b/gi, 'vertical'], [/\bprojectil\b/gi, 'projectile'], [/\bdistence\b|\bdistanse\b/gi, 'distance'], [/\bwieght\b|\bwheight\b/gi, 'weight'],
  [/\bmaximun\b|\bmaxium\b|\bmax\b\.?(?= (?:height|speed|velocity|distance|range|force|tension|acceleration|power))/gi, 'maximum'], [/\bmin\b\.?(?= (?:height|speed|velocity|force|tension|acceleration|value|power|angle))/gi, 'minimum'], [/\binital\b|\binitail\b|\bintial\b/gi, 'initial'], [/\bcalulate\b|\bcalcualte\b|\bcaculate\b|\bcalc\b/gi, 'calculate'], [/\bwork out\b/gi, 'work out'],
  [/\bvel\b/gi, 'velocity'], [/\bacc\b\.?/gi, 'acceleration'], [/\bdist\b\.?/gi, 'distance'], [/\bgrd\b/gi, 'ground'], [/\bskateing\b/gi, 'skating'], [/\bmoveing\b/gi, 'moving'], [/\btraveling\b/gi, 'travelling'], [/\bfeild\b/gi, 'field'], [/\bstoping\b/gi, 'stopping'], [/\bslideing\b/gi, 'sliding'], [/\bbicycl\b/gi, 'bicycle'], [/\bcatchs\b/gi, 'catches'],
  [/\b(\d+(?:\.\d+)?)\s*(?:°|degrees?)\s+(slope|ramp|hill|incline|plane|roof|bank)\b/gi, '$1° $2'],
];
export const spelt = (s) => SPELL.reduce((t, [re, to]) => t.replace(re, to), String(s));

const DONE = { throw: 'thrown', kick: 'kicked', drop: 'dropped', fire: 'fired', shoot: 'fired', launch: 'launched', hit: 'hit', push: 'pushed', pull: 'pulled', release: 'released', toss: 'tossed', roll: 'rolled', slide: 'slid' };
const SENT = /\b(?:thrown|kicked|fired|launched|projected|hit|tossed|shot|struck|catapulted|comes out|leaves|squirts?|sprayed)\b/i;
export function plainly(s0) {
  let s = String(s0);
  // "turns 33 times a minute": so many turns a minute
  s = s.replace(/\b(turns|spins|rotates|revolves|spinning|turning|rotating)(?: round)?(?: at)? ([\d.]+) (?:times|turns|revolutions) (?:a|per|each|every|in one|in a) (minute|second)\b/gi, (m, w, n, p) => `${w} at ${p.toLowerCase() === 'second' ? +n * 60 : n} rev/min`);
  // "what speed did it leave the gun at?", "how fast was it fired?": the speed it starts with
  s = s.replace(/\b(?:at )?(?:what|with what) speed did (?:it|the [a-z]+) leave (?:the |her |his )?[a-z]+(?: at| with)?\?/i, 'Find its initial speed.').replace(/\bhow fast was (?:it|the [a-z]+(?: ball)?) (?:fired|thrown|launched|hit|kicked|shot|struck|projected)(?: up| upwards)?\?/i, 'Find its initial speed.');
  s = s.replace(/\b(fired|shot|launched) from (?:an? |the )?[a-z]+(?: gun| cannon| launcher)? (straight up|vertically|upwards)\b/i, '$1 $2');
  // "is towed by two tugs. The resultant force on it is 400 kN": all that pulls is in the resultant
  s = s.replace(/ (?:is|are) (?:being )?(?:towed|pulled|pushed|dragged|hauled)(?: along)?(?: (?:by|with) [a-z ]+)?\. (?:The|If the) (?:resultant|net|total|overall|unbalanced) force (?:on (?:it|the [a-z]+) )?is ([\d.,]+ ?k?N)\b/, ' has a resultant force of $1 on it');
  // said the way people say it: "goes from 4 m/s to 10 m/s", "speeds up at", "before it bounces", "up to 0.2 m", "steps off a 10 m board"
  s = s.replace(/\b(?:goes|gets|speeds up|picks up speed|builds up speed) from ([\d.]+ ?(?:m\/s|km\/h|mph)) (?:up )?to ([\d.]+ ?(?:m\/s|km\/h|mph))\b/i, 'accelerates from $1 to $2').replace(/\b(is|was) (moving|travelling|going) at ([\d.]+ ?(?:m\/s|km\/h|mph)) when (?:he|she|it) (?:starts|begins|comes|gets) [a-z ]{3,30}? and (?:speeds up|accelerates|picks up speed) at\b/i, '$1 $2 at $3 and accelerates at').replace(/\bspeeds up at (?=[\d.]+ ?m\/s\s*(?:²|\^2|2\b))/gi, 'accelerates at ');
  s = s.replace(/\bbefore (?:it|the ball) (?:first )?bounces\b/i, 'before it lands').replace(/\b(jumps|leaps|hops|springs) (?:straight |vertically )?(?:up|upwards|into the air)(?: straight)? to (?:about )?(?=[\d.]+ ?c?m\b)/i, '$1 straight up to a height of ');
  s = s.replace(/\b(?:steps|drops|falls|topples|rolls) off (?:an? |the )?([\d.]+ ?m)(?:[- ](?:high|tall))? (?:diving )?(board|platform|tower|cliff|wall|ledge|bridge)\b/i, 'is dropped from the top of a $2 $1 high').replace(/\b(?:steps|drops|falls) off (?:an? |the )(?:diving )?(board|platform|tower|cliff|wall|ledge|bridge) ([\d.]+ ?m) (?:high|tall|up|above the (?:water|ground|sea))\b/i, 'is dropped from the top of a $1 $2 high');
  // fired into a block that hangs: it stays there; "another", with nothing more said of it, is another just like the first
  if (!/embed|sticks?|lodge|through|emerg|remain|stays/i.test(s)) s = s.replace(/\b((?:is )?(?:fired|shot|thrown)(?:[^.]|[.](?=\d))*? into (?:an? |the )(?:[^.]|[.](?=\d))*?\b(?:block|target|bag|box)\b(?:[^.]|[.](?=\d))*?\b(?:hanging|hung|suspended|hangs)\b(?:[^.]|[.](?=\d))*)\./i, '$1 and sticks in it.');
  s = s.replace(/\b((?:snooker |pool |billiard |steel |tennis )?(?:ball|marble|puck|stone|truck|trolley|car)) (of mass [\d.]+ ?k?g) ((?:[^.]|[.](?=\d))*?\b(?:hits|strikes|collides with|runs into)) another (?=(?:at rest|which is|that is|stationary|one\b)[^.]*)(?:one )?/i, '$1 $2 $3 another $1 $2 ').replace(/\bstops dead\b/i, 'stops');
  // work done by a slanting pull does not need the mass
  if (/\bwork done\b/i.test(s) && !/friction|resist|speed|kinetic|accelerat/i.test(s) && /°/.test(s)) s = s.replace(/ (?:of|with a) mass (?:of )?[\d.]+ ?k?g\b/i, '').replace(/\bpulled (?:along )?by (?:a|the) (rope|string|handle|chain|strap) at ([\d.]+ ?°) (to|with) the horizontal with a force of ([\d.]+ ?k?N) (?:for|through|over) ([\d.]+ ?k?m)\b/i, 'pulled $5 by a $1 at $2 $3 the horizontal. The tension is $4');
  // a dive that starts at rest is a fall; what is reached at the foot of a hill is the speed it slows from; a level rope's tension is a level force
  s = s.replace(/\b(?:dives|plunges|swoops|plummets) (?:down )?from ([\d.]+ ?m) (?:above|over) the (sea|water|lake|ground|river)(?: from rest|,? starting from rest)\b/i, 'falls from rest from a height of $1 above the $2');
  s = s.replace(/\breach(?:es|ed) the (?:bottom|foot|end) of (?:a|the) (?:hill|slope|ramp|run) (?:at|with a speed of) ([\d.]+ ?m\/s) and (?:then )?(?:slides|glides|rolls|coasts|travels|runs)(?: on)?(?: for)? ([\d.]+ ?m) (?:along|across|over|on) (?:the |some )?(?:flat|level|horizontal) [a-z]+ before (?:stopping|coming to rest|it stops)\b/i, 'moving at $1 slows down to rest in a distance of $2');
  s = s.replace(/\bpulled (?:along )?by a (?:horizontal|level) (?:rope|cable|line|string|chain) (?:with|in which there is|whose|that has) (?:a )?tension (?:of |is )?([\d.]+ ?k?N)\b/i, 'pulled by a horizontal force of $1');
  s = s.replace(/\b(rocket(?:[^.?]|[.](?=\d))*?) has a thrust of ([\d.,]+ ?k?N)([^.?]*)\. (?=How high|How fast|Find its (?:height|speed)|What (?:height|speed))/i, '$1 takes off vertically from rest with a thrust of $2$3. ');
  s = s.replace(/\bhangs from (?:a|the) (tree|branch|hook|shelf|roof) ([\d.]+ ?m) (?:up|high|above the ground)\b((?:[^.?]|[.](?=\d))*[.?])/i, (m, w, h, r) => (/fall|drop/i.test(s) ? `falls from a height of ${h}${r}` : m));
  // "stays in it": they go on as one
  s = s.replace(/\b(?:stays|remains|lodges|gets stuck|ends up|comes to rest) (?:stuck |lodged |embedded )?(?:in|inside) (it|the (?!air|water)[a-z]+)\b/gi, 'sticks in $1').replace(/([\d.]+ ?k?N) of (thrust|lift|drag|friction|resistance|tension)\b/gi, 'a $2 of $1');
  // "at 28 m/s at 35°", and nothing to say from what: above the horizontal
  if (SENT.test(s) && !/slope|plane|incline|horizontal|vertical|below|bearing|bend|bank/i.test(s)) s = s.replace(/\b(at (?:an angle of )?[\d.]+ ?(?:°|degrees))(?! ?(?:to|above|with|north|south|east|west|of)\b)/i, '$1 above the horizontal');
  // "if I throw a ball at …" → "A ball is thrown at …"
  s = s.replace(/\b(?:if |when |suppose |say )?(?:i|we|you|he|she|they|someone|somebody|(?:an?|the) (?:man|woman|boy|girl|person|child|student|player|footballer|golfer|kid|goalkeeper|keeper|striker|farmer|teacher|knight|giant)|(?:an? |the )?(?!and |it |that |the |an? )[a-z]+(?=['’a-z]* (?:throw|kick|drop|fire|shoot|launch|toss|roll))) (throw|kick|drop|fire|shoot|launch|hit|push|pull|release|toss|roll|slide)s? (an?|the|my|his|her|your) ((?:[\d.]+ ?k?g )?(?:[a-z-]+ ){0,2}?[a-z-]+)(?= (?:at|from|off|up|down|straight|vertically|horizontally|with|along|over|out|into)\b)/i, (m, v, a, noun) => `${/^an?$/i.test(a) ? a : 'a'} ${noun} is ${DONE[v.toLowerCase()]}`);
  // "a dropped phone to fall 1.5 m" → "a phone is dropped from a height of 1.5 m"
  s = s.replace(/^how long (?:does it take|would it take|will it take|is it before|for) (?:for )?(an?|the) (?:dropped |falling )?([a-z-]+(?: [a-z-]+)?) (?:dropped )?to (?:fall|drop|hit the ground from|reach the ground from)(?: a height of| from)? ([\d.]+ ?(?:m|cm|metres)\b)\??/i, 'A $2 is dropped from a height of $3. How long does it take to reach the ground?');
  // "from 0 to 60 mph", "does 0 to 60mph": from rest to it
  s = s.replace(/\b(?:does|goes|accelerates|gets|go|going)(?: from)? (?:0|zero|nought) ?(?:to|-) ?([\d.]+ ?(?:mph|km\/h|m\/s))/i, 'accelerates from rest to $1').replace(/\bfrom (?:0|zero|nought)(?: m\/s| km\/h| mph)? ?(?:to|-) ?([\d.]+ ?(?:mph|km\/h|m\/s))/i, 'from rest to $1');
  s = s.replace(/\b(?:travels|runs|goes|moves) between two (?:stations|stops|sets of (?:traffic )?lights|points) ([\d.]+ ?k?m) apart\b/i, 'travels from rest at one place to rest at the next, a distance of $1').replace(/\btravels at (?:that|this) speed\b/i, 'travels at this constant speed');
  s = s.replace(/\b(?:for )?how long is (?:it|the [a-z]+|he|she) (more than|higher than|above|over|at least) ([\d.]+ ?m)\b(?: above the ground| high| up)?/i, 'find the time for which it is above $2');
  // "when does it reach the surface?": a time
  s = s.replace(/\bwhen (does|will|do) ((?:it|he|she|they|the [a-z]+)\b)(?= (?:reach|hit|land|arrive|stop|get|come|touch|fall|catch|meet|return|pass))/i, 'After what time $1 $2').replace(/\b(accelerat\w*|ris\w*|climb\w*|goes|moves|flies) (?:straight|directly) up\b(?! (?:the|a|an)\b)/i, '$1 vertically upwards');
  s = ended(s);
  s = s.replace(/\bskids? to (rest|a halt|a stop)\b/i, 'brakes to rest');
  s = s.replace(/\b(?:jumps?|leaps?|hops?) down (from|off)\b/i, 'drops $1').replace(/\boff (?:a|the) scaffold(?:ing)?\b/i, 'from a height of').replace(/\bfrom a height of ([\d.]+ ?m) high\b/i, 'from a height of $1');
  if (/\b(?:leaps?|jumps?|hops?)\b/i.test(s) && /m\/s at [\d.]+ ?°/.test(s) && !/horizontal|vertical|slope|ramp/i.test(s)) s = s.replace(/\b(?:leaps?|jumps?|hops?)(?: (?:up|off|forwards?))? (?:with a speed of|at a speed of|at|with) ([\d.]+ ?m\/s) at ([\d.]+ ?°)/i, 'leaps at $1 at $2 to the horizontal');
  if (/\bkg\b(?:[^.?]|[.](?=[0-9]))*\bkg\b/i.test(s)) s = s.replace(/\b(strikes|smashes into|crashes into|bumps into|knocks into) (?=an? (?:stationary|resting|second|[a-z]+ (?:pin|ball)))/i, 'hits ').replace(/\b(?:flies|shoots|rolls|slides|bounces|speeds|skids) (?:off|away|forwards?)(?= (?:at|with))/i, 'moves off');
  // (a train that brakes a kilometre out and stops at the platform: to rest in that far)
  s = s.replace(/\b(?:(?:begins|starts) to (?:brake|slow down|decelerate)|(?:begins|starts) (?:braking|slowing down)|brakes|applies (?:its|his|her|the) brakes) ([\d.]+ ?k?m) (?:before|from|away from|short of) (?:an?|the) (?:station|platform|(?:traffic )?lights?|junction|stop(?: line| sign)?|crossing|bus stop|signal)(?:,)? and (?:stops|comes to (?:rest|a stop|a halt)|just stops)(?: exactly| right)? (?:at|in|by|beside) (?:it|the [a-z]+(?: line| lights?)?)\b/i, 'brakes to rest in $1');
  s = s.replace(/\b(orbits?|circles|goes (?:a)?round|travels round)\b((?:[^.?]|[.](?=[0-9]))*?),? (?:with|and has) an? (?:orbital )?period of ([\d.]+ ?(?:days?|hours?|h|minutes|min|s|years?))\b/i, '$1$2 once every $3');
  s = s.replace(/\borbits? at (?:a (?:distance|radius) of )?([\d.]+ ?k?m) from (?:the (?:centre|center) of )?(the [a-z]+)\b/i, 'orbits $2 at a distance of $1').replace(/\borbital (speed|velocity)\b/i, '$1');
  if (/\b(?:constant|steady) speed\b/i.test(s) && /coefficient of friction/i.test(s) && !/°|slope|hill|kg(?:[^.?]|[.](?=[0-9]))*kg/i.test(s)) s = s.replace(/\b(pulled|dragged|hauled|towed)( (?:along|across|over)(?: (?:a|the))? (?:rough )?(?:level|horizontal|flat) [a-z]+)? by (?:a|the) (?:horizontal|level) (?:rope|cable|chain|string)\b/i, '$1$2 by a horizontal force').replace(/\btension(?: in the (?:rope|cable|chain|string))?/i, 'force');
  // (it slides down, and how fast it set off is not said: from rest, and said to be taken so)
  if (/\b(?:slides?|rolls?|skis?|slips?|toboggans?|sledges?) down (?:an?|the)\b/i.test(s) && !/\brest\b|released|m\/s|speed of|initial|pushed|constant|steady|stationary|lets? go|\btime\b|how long/i.test(s)) s = s.replace(/\b(slides?|rolls?|skis?|slips?|toboggans?|sledges?) down (?=an?\b|the\b)/i, '$1 from rest down ');
  s = s.replace(/\bslows?(?: down)? from\b/i, 'decelerates from').replace(/\b(accelerat\w*|mov\w*|ris\w*|travel\w*) (up|down)(?= (?:at|with|from)\b)/i, '$1 $2wards');
  // "work done lifting 20 kg by 3 m"
  s = s.replace(/^(?:what is the |find the |calculate the )?(work done|energy needed|work needed|power needed)(?: (?:in|by|to|when))? (?:lift(?:ing)?|rais(?:e|ing)) (?:an? )?([\d.]+ ?kg)(?: (?:mass|load|box|weight|crate))? (?:by|through|up)? ?(?:a height of )?([\d.]+ ?m)\b/i, 'A load of mass $2 is lifted through a height of $3. Find the $1');
  if (SENT.test(s)) {
    s = s.replace(/\b(thrown|kicked|fired|launched|projected|tossed|shot|hit)( straight| directly)? up(?!wards? (?:the|a|an)\b| (?:the|a|an)\b)(?:wards?)?(?! at [\d.]+ ?°)\b/i, (m, v) => (/vertically|straight up/i.test(s.slice(0, s.indexOf(m) + m.length)) && !/straight/i.test(m) ? m : `${v} vertically upwards`)).replace(/\bvertically upwards vertically\b/i, 'vertically upwards');
    // (an angle with nothing said of what it is measured from is the angle to the horizontal)
    if (!/horizontal|vertical|slope|incline|ramp|plane|hill|wall/i.test(s)) s = s.replace(/(at |an angle of )([\d.]+ ?(?:°|degrees))(?! (?:to|above|below|from|north|south|east|west))/i, '$1$2 to the horizontal');
  }
  s = s.replace(/^(?:an? )?(?:jet of )?water (?:comes out|leaves|squirts(?: out)?|is sprayed)(?: of| from)? (?:a|the) (?:garden |fire )?(?:hose|hosepipe|pipe|fountain|nozzle)/i, 'A jet of water is thrown').replace(/\bhow (high|far) does (?:it|the water) reach\b/i, (m, w) => (w === 'high' ? 'how high does it go' : 'how far does it go'));
  s = s.replace(/\bpushes off (?:the |a )?(?:wall|side|blocks?|floor|edge)(?: of the pool)? with a force of\b/i, 'is pushed forwards by a force of');
  if (/parachut|skydiv/i.test(s) && !/\bfall|\bdescend/i.test(s)) s = s.replace(/\b(?:has|feels|experiences) (?:a |an )?(?:drag|air resistance|resistance|drag force)(?: force)? of\b/i, 'falls against an air resistance of');
  s = s.replace(/\b(icy|frozen|ice) (slope|hill|ramp)\b/i, (m) => (/smooth|rough|friction/i.test(s) ? m : `smooth ${m}`));
  s = s.replace(/^(ball|stone|rock|car|bike|block|box|crate|bullet|arrow|golf ball|football|cricket ball|skier|train|lift|rocket|coin|book|egg|cat|dog|particle)(?= )/i, (m) => `A ${m.toLowerCase()}`).replace(/^(?=[\d.]+ ?kg [a-z])/i, 'A ');
  // the question said on the end of what is told: a sentence of its own
  s = s.replace(/([^.?!,;])[,;]? (?=(?:find|calculate|work out|determine|how (?:far|fast|high|long|much|deep)|what (?:is|was|are|will|speed|force|height))\b(?! (?:it|he|she) (?:is|was|had)\b))/gi, (m, a, i, all) => (i < 12 || /\b(?:to|and|or|from|of|out|know|says?|in|by|at|for|with|on)$/i.test(all.slice(0, i + 1)) ? m : `${a}. `));
  s = s.replace(/(^|[.?!] )([a-z])/g, (m, a, b) => a + b.toUpperCase()); return /[.?!]$/.test(s) ? s : `${s}.`;
}

/** a shelf on a bracket at each end: a beam AB on supports at A and B, and the left end is A */
const BOARD = /\b(shelf|plank|beam|bridge|bench|scaffold(?:ing)?(?: board)?|board|bar|rod|pole)\b/i;
function ended(s) {
  if (!BOARD.test(s) || /\b[A-Z][A-Z]\b|slope|wall at|angle|°|hinge|tilt/.test(s) || !/\b(?:held|supported|rests?|resting|sits?|lies|carried|hung)\b(?:[^.]|[.](?=[0-9]))*\b(?:at (?:each|either) end|at (?:its|both|the two)(?: two)? ends|(?:each|either) end\b)/i.test(s)) return s;
  const stop = s.search(/[.] /); if (stop < 0) return s; const first = s.slice(0, stop + 1), rest = s.slice(stop + 2), L = /([\d.]+ ?m)\b(?: |-)?long|length (?:of )?([\d.]+ ?m)\b/i.exec(first), m = /(?:mass|weighs|weighing) (?:of )?([\d.]+ ?kg)|([\d.]+ ?kg)\b/i.exec(first); if (!L || !m || (first.match(/\d[\d.]*/g) || []).length !== 2) return s;
  return `A uniform beam AB of length ${L[1] || L[2]} and mass ${m[1] || m[2]} rests on supports at A and B. ${rest.replace(/\b(?:the |its )?(?:left(?:[- ]hand)?(?: end)?|one end)\b/gi, 'A').replace(/\b(?:the |its )?(?:right(?:[- ]hand)?(?: end)?|other end)\b/gi, 'B').replace(/\b(?:force|push|load) (?:on|from|at|in) each (?:bracket|support|end|rope|chain|trestle)\b/i, 'reaction at each support')}`;
}
