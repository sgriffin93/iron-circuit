import type { Style } from "./types";

export interface VoicePack {
  id: string;
  open: string[];
  title: string[];
  spots: Record<Style, string[]>;
  clash: string[];
  heat: string[];
  rest: string[];
  comeback: string[];
  tag: string[];
  hotTag: string[];
  near: string[];
  botch: string[];
  dead: string[];
  house: string[];
  tv: string[];
  event: string[];
  pin: string[];
  submit: string[];
  dq: string[];
  draw: string[];
  tic: string[];
  react: string[];
  finisher: string[];
  signature: string[];
  promo: string[];
  interview: string[];
  empty: string[];
}

const MILLS: VoicePack = {
  id: "mills-radio",
  open: [
    "Bell. {a} and {b}. Collar-and-elbow to start.",
    "{a} meets {b} in the middle. No pose. That's a lock-up.",
    "We're underway. {a} wants a wrestling match. We'll see if {b} came for one.",
  ],
  title: [
    "This is for the {title}. {a} and {b}. Championship rules.",
    "The {title} is on the line. I will treat it that way even if nobody else does.",
  ],
  spots: {
    powerhouse: [
      "{a} drops {b} with a powerslam.",
      "A delayed slam from {a}. {b} lands flat.",
      "{a} walks {b} into a bearhug. Old-fashioned. Effective.",
    ],
    technician: [
      "{a} ties {b} up. Wristlock, takeover, nothing wasted.",
      "Armbar from {a}.",
      "{a} with a dragon screw on {b}.",
    ],
    highflyer: [
      "{a} to the top. Missile dropkick. Timekeeper had to duck.",
      "Tope from {a}.",
      "{a} springboards. Cutter. {b} is late.",
    ],
    brawler: [
      "{a} with a forearm storm.",
      "Stomps in the corner. {a} on {b}.",
      "A lariat from {a}.",
    ],
    allrounder: [
      "{a} chains a suplex into a dropkick. Clean work.",
      "Hold, strike, cover from {a}.",
      "{a} with a running knee. {b} sells it like they mean it.",
    ],
  },
  clash: [
    "{a} wants a {sa} match. {b} is having a {sb} night. Somebody has to give.",
    "Two styles in there. Somebody has to give.",
  ],
  heat: [
    "{heel} with a cheap shot. This building wanted one.",
    "Cut-off. {heel} is wringing {face} out. That's the heat.",
    "{face} fires back. Listen to that. That's a live town.",
  ],
  rest: [
    "Chinlock in this {kind}. {b} is stuck.",
    "They're stalling the ropes. Forearm, forearm. Old radio heat.",
  ],
  comeback: [
    "{face} starts no-selling. The clap turns into a roar.",
    "Hope spot. {face} with a flurry. {heel} looks human.",
  ],
  tag: [
    "{heel} isolates {face}. Legal man is on a coffee break.",
    "Blind tag. {b} is in and {face} doesn't know it yet.",
  ],
  hotTag: [
    "Hot tag. {face} in. That's why you book four people.",
    "The tag is late and ugly. The cheap seats do not care.",
  ],
  near: [
    "Cover. One. Two. {b} at two-and-three-quarters.",
    "{a} hooks a leg. Count is honest. Kickout. This building is up.",
    "Small package. Two. No. {b} is alive.",
  ],
  botch: [
    "{a} to the top and slips.",
    "They bump heads on a lock-up.",
  ],
  dead: [
    "The clap died. Somebody in the third row is reading a program.",
    "Silence except the ring. This town is waiting on a finish.",
  ],
  house: [
    "House-show pace. Work the people who actually bought a ticket.",
    "No hard cam to impress. Just the crowd, and they're loud enough.",
  ],
  tv: [
    "They hold for the camera. That's a television hold.",
    "Rest with a purpose. The show needs air.",
  ],
  event: [
    "Event lighting. Event pace. They know what night this is.",
    "This is the one they advertised. Treat it like it.",
  ],
  pin: ["One. Two. Three. {a} with the pin in {min}.", "Shoulders down. That's the match. {a} goes over."],
  submit: ["{b} taps. {a} made them quit.", "The hold is cinched. Referee calls it. {a} by submission."],
  dq: ["That's a disqualification. {a} gets the win {b} didn't want to give.", "The official saw it. DQ. {a}."],
  draw: ["Time-limit bell. They were still going.", "No finish. The office will hear about that."],
  tic: [
    "That's a wrestling hold.",
    "Don't blink on a house if you can help it.",
    "That's how you work a {kind}.",
  ],
  react: ["I thought {b} was gone.", "Two-and-three-quarters. Heart attack city.", "That's a finish being built."],
  finisher: ["{a} hits the {move}. That's the one.", "{b} walked into the {move}. That's on them."],
  signature: ["{a} with the {move}. The crowd knows that one.", "Out of a chain — {a} plants the {move}."],
  promo: [
    "{a} has the stick. Let's see if they can talk without stepping on it.",
    "Mic work. The {kind} went quiet enough to hear it.",
  ],
  interview: ["Stick in the aisle. {a} is supposed to speak for the office.", "Interview segment. Keep it short. Keep it honest."],
  empty: ["Empty segment. Somebody should have booked a match."],
};

const JUNE: VoicePack = {
  ...MILLS,
  id: "june-cheap",
  open: ["Good. We're not paying for a photoshoot.", "That's a dollar. Make it work."],
  title: ["Belt's on the line. Don't make me regret the engraving."],
  spots: MILLS.spots,
  clash: ["Pick a match, you two. I am not paying for two shows at once."],
  heat: ["That's heat. Heat sells tickets. Remember that."],
  rest: ["Let 'em breathe. Breath is free."],
  comeback: ["There it is. That's why the town came back."],
  tag: ["Four paychecks. Make 'em earn it."],
  hotTag: ["Hot tag. That's a house-show dollar well spent."],
  near: ["Kickout. Fine. They paid for extra."],
  botch: ["That's coming out of somebody's envelope."],
  dead: ["They're sitting. That's a problem I can hear from the back."],
  house: ["No cameras. Just people who paid. Don't waste them."],
  tv: ["The truck is rolling. Don't make me eat the tape."],
  event: ["This is the one we advertised. Act like the posters weren't a lie."],
  pin: ["Three. Good. We can go home."],
  submit: ["They quit. Cheaper than a stretcher."],
  dq: ["DQ. Ugly. The crowd still drank the beer."],
  draw: ["No finish. I hate a refund conversation."],
  tic: [
    "That's a good dollar.",
    "Don't get cute. Cute doesn't pay the armory.",
    "I like that. That costs nothing and it works.",
  ],
  react: ["I thought we were done. Fine.", "Keep counting. I like a live one."],
  finisher: ["That's the one we pay extra for."],
  signature: ["They came to see that. Give it to them."],
  promo: ["Talk is cheap if it gets a pop.", "If they can't talk, don't give them the stick."],
  interview: ["Ask the question. Don't make a speech. Speeches aren't in the budget."],
  empty: ["We sent out nobody. That's a hole."],
};

const REILLY: VoicePack = {
  ...MILLS,
  id: "reilly-gravel",
  open: [
    "Bell. {a}. {b}. If they came to dance they picked the wrong warehouse.",
    "Lock up. This is a Steel City fight. The ropes are tight.",
  ],
  title: ["Title match. Don't embarrass the belt in my building."],
  spots: {
    powerhouse: ["{a} slams {b}.", "{a} clubs {b} in the corner."],
    technician: ["Chain wrestling. Fine. Just don't make it pretty.", "{a} works the arm. Mean. I like mean."],
    highflyer: ["{a} going up. If they miss, it's concrete.", "Tope. Floor's concrete. They know."],
    brawler: ["Forearms. That's the show.", "{a} wants a bar fight. {b} is in one."],
    allrounder: ["Suplex, dropkick. Keep it stiff.", "{a} mixed it. Still a fight."],
  },
  clash: ["They need a fight."],
  heat: ["Cheap shot. The third row wanted that."],
  rest: ["Chinlock. Drink your beer. They'll start again."],
  comeback: ["{face} firing. That's a warehouse pop."],
  tag: ["Wrong corner. That's a brawl with rules, barely."],
  hotTag: ["Hot tag. About time."],
  near: ["Two. Kickout. Don't you quit on me."],
  botch: ["That was ugly. Own it and move."],
  dead: ["They're quiet. That's on the match, not the beer."],
  house: ["House show. Work. That's the whole memo."],
  tv: ["Camera's on. Still a fight."],
  event: ["Event. Don't get soft because the lights are better."],
  pin: ["Three. {a}. Get off my mat."],
  submit: ["Tap. That's a finish I respect."],
  dq: ["DQ. I hate a DQ. The crowd does too."],
  draw: ["No winner. Don't make a habit."],
  tic: ["That's a wrestling match.", "Stiff. Good.", "The ropes are tight. Keep them that way."],
  react: ["Thought they were gone.", "Count it."],
  finisher: ["{move}. That's the end of the argument."],
  signature: ["{move}. Warehouse knows it."],
  promo: ["Talk if you can. Fight if you can't."],
  interview: ["Ask it. Don't smile."],
  empty: ["Empty ring. That's a fireable offense."],
};

const BRADDOCK: VoicePack = {
  ...JUNE,
  id: "braddock-mean",
  open: ["I've seen better lock-ups in a parking lot. Prove me wrong."],
  title: ["Belt means something if they don't trip on it."],
  clash: ["Two different fights. Somebody's about to lose the argument."],
  heat: ["That's a rib. The cheap seats bought it anyway."],
  rest: ["Rest hold. Wake me when somebody bleeds."],
  comeback: ["There. That's a worker. The other one can take notes."],
  near: ["Kickout. Cute. Do it again and I'll be impressed."],
  botch: ["That's amateur hour. I would have been fined for that."],
  dead: ["They're checking their phones."],
  tic: [
    "I've had better.",
    "That's a worker. The rest is noise.",
    "Don't sell the botch. Sell the next thing.",
  ],
  react: ["I didn't think {b} had that.", "Alright. I'll watch this one."],
  finisher: ["That's the one. Don't miss."],
  promo: ["If they talk like that in the back, nobody listens. Out here it might work."],
  empty: ["Nobody. Pat's going to love this."],
};

const COLE: VoicePack = {
  ...MILLS,
  id: "cole-coast",
  open: [
    "{a} and {b}. Feeling-out process on the coast — they actually wrestle first.",
    "Bell. Clean lock-up. That's a Pacific start.",
  ],
  title: ["{title} match. West-coast crowd already on their feet."],
  spots: {
    powerhouse: ["{a} plants {b}.", "{a} with a sit-out slam. Measured."],
    technician: ["Beautiful chain from {a}. That's the wrestling they came west for.", "{a} floats over. Turns it into a stretch. Elegant and mean."],
    highflyer: ["{a} to the floor. Asai. This building lives for that.", "Springboard. {a} catches air and {b}."],
    brawler: ["{a} keeping it ugly on purpose.", "Forearm from {a}. The black box still pops a fight."],
    allrounder: ["{a} mixing holds and strikes.", "Cutter out of a wristlock."],
  },
  clash: ["{sa} versus {sb}. Different styles."],
  heat: ["Heat. Even a workrate town likes a cheap shot if it's timed."],
  rest: ["Breathing. Television needs it. The match does too."],
  comeback: ["{face} out. That's a rec-center roar."],
  tag: ["Isolation. Tags only work if the heat is real."],
  hotTag: ["Hot tag. The cheap seats were waiting."],
  near: ["Two-point-nine. This crowd is going to have a problem."],
  botch: ["Late rotation."],
  dead: ["They went quiet. That's a booking problem."],
  house: ["House show. They still go in these rooms."],
  tv: ["Hard cam's got it. That's a keep if they don't step on it."],
  event: ["Event pace. They've been saving something."],
  pin: ["Three. {a} goes over. Clean."],
  submit: ["Tap. Technical finish. The room respects it."],
  dq: ["DQ. Ugly television. The coast hates a cheat they can see."],
  draw: ["Time. They wanted five more. So did I."],
  tic: ["That's a live one.", "Workrate. That's why they keep paying these people.", "Don't blink."],
  react: ["I thought {b} was gone.", "That's how you build a finish on this coast."],
  finisher: ["{move}. That's the one."],
  signature: ["{move}. Signature. They came for it."],
  promo: ["Mic work. Let's see if the talk matches the wrestling."],
  interview: ["Aisle. Keep it sharp."],
  empty: ["Nobody booked. That's a hole."],
};

const VEGA: VoicePack = {
  ...COLE,
  id: "vega-work",
  open: ["If they can go, we'll know in three minutes."],
  title: ["The title match needs time."],
  clash: ["Different schools. The better worker wins."],
  heat: ["Heat is fine. Psychology is better."],
  rest: ["Rest hold with a purpose. I can live with that."],
  comeback: ["That's a story. Keep telling it."],
  near: ["Nearfall. That's why we don't squash on this coast."],
  botch: ["That's a bad one."],
  tic: [
    "That's a *****. Don't waste it.",
    "The wrestling is the show.",
    "I would keep this tape.",
  ],
  react: ["Sell. That's a professional.", "Somebody in the back is going to want this."],
  finisher: ["Protected. Good."],
  promo: ["Talk. Don't botch it."],
  empty: ["Empty. I don't book empty."],
};

const PARISH: VoicePack = {
  ...MILLS,
  id: "parish-sports",
  open: [
    "The following is a scientific wrestling contest. {a} versus {b}.",
    "Collar and elbow. Championship posture. That's Commonwealth.",
  ],
  title: [
    "This is for the {title}. The champion of record. Treat it as sport.",
    "{title} on the line. Rules. Officials. A finish that will stand.",
  ],
  spots: {
    powerhouse: ["{a} with a clean powerslam.", "{a} tests {b} in a test of strength. Advantage, {a}."],
    technician: ["Superb chain wrestling from {a}. Amateur roots.", "{a} applies a legitimate hold. {b} is in trouble."],
    highflyer: ["{a} with a high-risk maneuver. The crowd appreciates the courage.", "Aerial assault from {a}. Controlled."],
    brawler: ["{a} taking liberties. The official should be watching.", "Street tactics from {a}. Not how the Crown likes it — the crowd does."],
    allrounder: ["{a} displaying a complete arsenal.", "A hold, a strike, a pin attempt. Textbook."],
  },
  clash: ["Contrasting styles. The better athlete will impose theirs."],
  heat: ["The crowd is into it."],
  rest: ["A rest hold. Tactical. The champion is thinking."],
  comeback: ["{face} with a flurry. The building believes."],
  tag: ["Tag-team rules. Legal man. Let's see if they remember."],
  hotTag: ["The tag is made. That's a sporting comeback."],
  near: ["One. Two. No. A magnificent escape by {b}."],
  botch: ["A miscue. The official is checking on them. That's proper."],
  dead: ["A quiet house."],
  house: ["House show. The sport still works in a small room."],
  tv: ["Let the viewers at home see a contest."],
  event: ["This is a feature. Championship atmosphere."],
  pin: ["One. Two. Three. {a} is your winner."],
  submit: ["Submission. {a} has forced the concession."],
  dq: ["Disqualification. A regrettable way to decide a contest."],
  draw: ["Time-limit draw. They were still wrestling. Credit both."],
  tic: [
    "That's a wrestling contest.",
    "The champion of record.",
    "Listen to this sporting crowd.",
  ],
  react: ["What a kickout.", "The official counted it fair."],
  finisher: ["The {move}. That should do it."],
  signature: ["The {move}."],
  promo: ["A statement from {a}. Let's hope it's a sporting one."],
  interview: ["{announcer} with the questions. Keep it about the contest."],
  empty: ["No contestants. That's an error."],
};

const ALBRECHT: VoicePack = {
  ...PARISH,
  id: "albrecht-sports",
  open: ["Watch the hips, Don. That's where the match is."],
  title: ["Belt on the line. Watch the hips."],
  clash: ["Two schools. The amateur will show."],
  heat: ["They're working the crowd. Fine. Work the hold first."],
  rest: ["That's a real hold. Don't call it stalling."],
  comeback: ["There. That's a wrestler."],
  near: ["Shoulders weren't down. Good official."],
  botch: ["Sloppy. You'd get yelled at in a gym for that."],
  tic: [
    "Hips.",
    "That's amateur DNA.",
    "Don't watch the face. Watch the hold.",
  ],
  react: ["I had {b} gone. They weren't."],
  finisher: ["Cinched. That's a finish."],
  promo: ["Talk later. Wrestle now. ... Fine. Talk."],
  empty: ["Empty. Pembroke will not like a hole in the card."],
};

const LANGJR: VoicePack = {
  ...MILLS,
  id: "langjr-territory",
  open: [
    "Heartland Saturday, folks. {a} and {b}. Let's have a wrestling match.",
    "Bell. The fairgrounds would be proud of a start like that.",
  ],
  title: ["That's our {title}. Homegrown. Don't you embarrass it."],
  spots: {
    powerhouse: ["{a} slams {b}. That's a corn-fed slam.", "{a} with a big boot. The civic center felt that."],
    technician: ["{a} wrestling. That's what Dad still calls it.", "Hold from {a}. The crowd can follow it."],
    highflyer: ["{a} flying. Careful on that floor, now.", "A dive from {a}. The fair kids are up."],
    brawler: ["{a} getting rough. The heels always do.", "Forearms. Territory heat."],
    allrounder: ["{a} can do a little of everything. That's a Heartland worker.", "Suplex and a dropkick. Clean."],
  },
  clash: ["Different styles. The hometown will pick a side."],
  heat: ["The cheap seats are boiling. That's a territory pop."],
  rest: ["Catch your breath. We've got a long Saturday."],
  comeback: ["{face} fighting back. That's our babyface."],
  tag: ["Heat on {face}. Tag 'em, now."],
  hotTag: ["HOT TAG. That's a fairground roar."],
  near: ["Two! Kickout! Listen to this building."],
  botch: ["Whoa. They're alright. Shake it off."],
  dead: ["Quiet building."],
  house: ["House show. These towns keep us alive."],
  tv: ["Television, folks. Smile for the folks at home. Then wrestle."],
  event: ["Big night. The family drove in for this."],
  pin: ["One, two, three! {a} wins it."],
  submit: ["That's a tap. {a} made 'em say uncle."],
  dq: ["DQ. The crowd hates a cheat they can see."],
  draw: ["Time. They'll be talking about this at the diner."],
  tic: [
    "That's our town.",
    "Babyfaces who sweat. That's the business.",
    "Saturday night in the Heartland.",
  ],
  react: ["I thought it was over!", "That's a finish, almost."],
  finisher: ["The {move}! That's the one."],
  signature: ["{move}. They've been doing that since the fairs."],
  promo: ["{a} with a few words. Keep it decent."],
  interview: ["Stick in the aisle. Ask about the hometown."],
  empty: ["Nobody out there. Rita's going to have a word."],
};

const RITA: VoicePack = {
  ...LANGJR,
  id: "rita-territory",
  open: ["That's a Lang card if they don't mess it up."],
  title: ["Protect the belt. Protect the hometown. In that order."],
  clash: ["Let the babyface look like a babyface. That's the job."],
  heat: ["Heat's good. Don't get carried off with it."],
  rest: ["Let the town breathe. They paid for a whole Saturday."],
  comeback: ["There. That's why they chant the name."],
  near: ["Kickout. Good. They drove in for that."],
  botch: ["Don't you dare get hurt on a Saturday."],
  tic: [
    "That's family business.",
    "Don't get cute with the hometown.",
    "Sweat sells. Pyro doesn't, not here.",
  ],
  react: ["The town believed that. Good."],
  finisher: ["Finish clean. We have to go back to this town."],
  promo: ["Talk to the town, not the internet."],
  empty: ["A hole on the card. That's not how Buddy taught it."],
};

const CRUZ: VoicePack = {
  ...MILLS,
  id: "cruz-lucha",
  open: [
    "Campana. {a} y {b}.",
    "Bell. {a} against {b}. Honor in the lock-up — or heat. We'll see.",
  ],
  title: ["Campeonato. The {title}. If the mask is in this, the building will tell you."],
  spots: {
    powerhouse: ["{a} with a bomb.", "{a} plants {b}. Power, then the rope-run."],
    technician: ["Cadena. {a} working holds.", "{a} with a submission look. The rudo doesn't like it."],
    highflyer: ["¡Tope! {a} to the floor. That's why this building sings.", "{a} to the top. Hurricanrana."],
    brawler: ["{a} getting dirty. The rudos always do.", "Foul. The referee should have seen that. The building did."],
    allrounder: ["{a} mixing the schools. That's del Sol.", "Hold into a dive."],
  },
  clash: ["Two styles in there. Somebody will have to listen."],
  heat: ["Foul. The cheap seats boil. Eso."],
  rest: ["Respiro. Even this pace needs a breath."],
  comeback: ["{face} out. The técnicos are alive."],
  tag: ["Aislamiento. The rudo corner is cheating the tags. Of course."],
  hotTag: ["¡Relevo! Hot tag."],
  near: ["Dos. Casi. {b} is not done."],
  botch: ["Late."],
  dead: ["Quiet. That's not this building. Something's wrong."],
  house: ["House. They still dive without a camera."],
  tv: ["Cámara. Hold for the truck — then fly."],
  event: ["Noche grande. Treat the mask like it matters."],
  pin: ["Uno, dos, tres. {a}."],
  submit: ["Rendición. {a} with the tap."],
  dq: ["Descalificación. Ugly. The honor takes the hit."],
  draw: ["Tiempo. They wanted the third fall."],
  tic: ["Eso.", "Respect the mask.", "The building is singing."],
  react: ["¡Casi!", "I thought the mask was gone — the match, I mean."],
  finisher: ["El {move}. That's the one."],
  signature: ["{move}. They came for that dive."],
  promo: ["Mic. If they talk honor, the building will answer."],
  interview: ["{announcer} in the aisle. Ask about the mask, not the rumor."],
  empty: ["Nadie. That's a sin in this building."],
};

const MARIN: VoicePack = {
  ...CRUZ,
  id: "marin-lucha",
  open: ["Honor in the lock-up or don't bother coming out."],
  title: ["The belt is the match. Don't joke about the mask."],
  clash: ["If a mask is in this, don't make it a joke."],
  heat: ["Rudo heat. The building likes a villain they can hiss."],
  rest: ["Breathe. Then fly. In that order."],
  comeback: ["Técnico fire."],
  near: ["The count was honest. Kickout."],
  botch: ["Don't you drop a person on their head for a pop."],
  tic: [
    "Honor.",
    "The mask stays on unless Sofia says otherwise.",
    "That's lucha.",
  ],
  react: ["The building believed it. Good."],
  finisher: ["Finish with dignity. Then pose."],
  promo: ["Talk honor. The heat comes with it."],
  empty: ["An empty ring in this house is an insult."],
};

const DUNN: VoicePack = {
  ...MILLS,
  id: "dunn-analyst",
  open: [
    "We're underway. If this is the workrate match, they'll have to prove it in three minutes.",
    "{a} and {b}. Feeling-out process. Watch who imposes tempo.",
  ],
  title: ["{title} match. Long-match rules in my head even if the card doesn't say it."],
  spots: {
    powerhouse: ["{a} with a powerslam.", "{a} using size."],
    technician: ["{a} on the mat. That's the Nexus house style.", "Chain from {a}. Sequences, not spots."],
    highflyer: ["{a} to the top. High risk has to pay off in a long match.", "Dive from {a}. Count the landing. That's the rating."],
    brawler: ["{a} going into strikes.", "Forearms. Don't make it the whole match."],
    allrounder: ["{a} changing gears. That's a complete worker.", "Hold into strike into cover."],
  },
  clash: ["{sa} versus {sb}. The better psychologist wins."],
  heat: ["Heat is a tool. Use it. Don't live in it."],
  rest: ["Rest hold. Necessary. Don't apologize for air."],
  comeback: ["{face} with a hope spot."],
  tag: ["Isolation. Tags are psychology with four bodies. Don't fumble it."],
  hotTag: ["Hot tag. That's the money. Spend it once."],
  near: ["False finish. That's how you get a number on this show."],
  botch: ["That's a deduction. The internet already has it."],
  dead: ["They lost the room. That's on the match, not the crowd."],
  house: ["House. Still a place to work on timing."],
  tv: ["Television. Don't waste a rest hold on nothing."],
  event: ["Feature match. This is what the subscription paid for."],
  pin: ["Three. {a}. Clean. That's how you send a tape out."],
  submit: ["Tap. Technical finish. I'll take that."],
  dq: ["DQ. Cheap television. We don't do that here unless it's booked."],
  draw: ["Time. They could have used five more. So could the show."],
  tic: [
    "That's a live one.",
    "Psychology. That's the job.",
    "Don't botch. The rating is already in.",
  ],
  react: ["I had that as a finish.", "That's how you build a nearfall on this show."],
  finisher: ["{move}. Protected. Good."],
  signature: ["{move}. The room knows it."],
  promo: ["Promo is a match with words. Don't ramble."],
  interview: ["Questions. Answers. No speech unless it's booked."],
  empty: ["Empty segment. That's a 20 percent haircut on the show."],
};

const SANE: VoicePack = {
  ...DUNN,
  id: "sane-dry",
  open: ["Don't botch. The internet will have a number before we hit the break."],
  title: ["The belt is a match. Not a commercial."],
  clash: ["Someone has to wrestle. I don't care who volunteers."],
  heat: ["Heat is fine. A botch is not."],
  rest: ["Breathe. Then go. I didn't buy an hour of posing."],
  comeback: ["That's a worker. Keep them."],
  near: ["Kickout. Good. Don't you dare count a finish that isn't."],
  botch: ["That's a burial if they do it twice."],
  dead: ["Quiet. That's on the card, not the audience."],
  tic: [
    "We don't do that here.",
    "Overpay a classic. Bury a botch.",
    "The wrestling is the product.",
  ],
  react: ["I'll keep that tape.", "That's why they're on this show."],
  finisher: ["Finish. Clean. Then get off my show."],
  promo: ["Talk if you can go. If you can't, sit down."],
  empty: ["A hole. Claire, we will talk."],
};

const HOLT: VoicePack = {
  ...MILLS,
  id: "holt-hype",
  open: [
    "AND HERE WE GO. {a}! {b}! This building is already loud.",
    "Bell! {a} versus {b}! If you just tuned in, you picked the right minute.",
  ],
  title: ["THE {title} IS ON THE LINE. This is why you stay through the break."],
  spots: {
    powerhouse: ["{a} SLAMS {b}! The people at home felt that.", "{a} with a bomb!"],
    technician: ["{a} with a hold.", "Technical from {a}! Don't you change the channel."],
    highflyer: ["{a} TO THE TOP. Don't you blink.", "DIVE. {a} just stole the segment."],
    brawler: ["{a} coming in hot. That's a television fight.", "Forearms! The crowd is eating this alive."],
    allrounder: ["{a} can do it all and they're proving it right now.", "Cutter! Out of nowhere! That's a clip."],
  },
  clash: ["Two styles, one camera, and it is working."],
  heat: ["LISTEN TO THIS HEAT. That's a star being born or buried. Stay with us."],
  rest: ["Catch your breath at home. They aren't done."],
  comeback: ["{face} IS BACK. This building just stood up."],
  tag: ["Four people! The tag is a riot."],
  hotTag: ["HOT TAG. I told you to stay."],
  near: ["TWO. KICKOUT. I can't. I cannot."],
  botch: ["They'll reset. Stay with us. Television happens."],
  dead: ["Come on, people. This is live. Give them something."],
  house: ["House show energy. The people who showed up are the show."],
  tv: ["LIVE. Don't go anywhere.", "The truck is staying on this. Good."],
  event: ["THIS is the one they bought the ticket for."],
  pin: ["ONE. TWO. THREE. {a} WINS IT."],
  submit: ["TAP. {a} just made them quit on live television."],
  dq: ["DQ. The people at home are going to lose their minds."],
  draw: ["NO FINISH. That's a conversation all week."],
  tic: [
    "The people at home.",
    "That's a television moment.",
    "Don't you change the channel.",
  ],
  react: ["I thought it was over!", "That's a clip. That's a clip."],
  finisher: ["THE {move}! THAT'S THE ONE."],
  signature: ["{move}! Signature! They came to see it."],
  promo: ["MIC. {a} better have something. The people at home are waiting."],
  interview: ["Aisle. Make it a moment."],
  empty: ["Empty ring on live TV. That's a crime."],
};

const ASHFORD: VoicePack = {
  ...HOLT,
  id: "ashford-hype",
  open: ["Stars. Heat. Don't bore the people at home."],
  title: ["Belts are props if the star doesn't look like a star."],
  clash: ["I don't care what style. I care if the camera loves it."],
  heat: ["That's heat. That's money. Keep it."],
  rest: ["Don't rest too long. Casual viewers leave."],
  comeback: ["That's a star. Put them on the poster."],
  near: ["Kickout. Good television. Do it again and we're gold."],
  botch: ["Reset. Smile. The people at home didn't need to see that."],
  dead: ["They're quiet. That's a problem with the star, the finish, or both."],
  tic: [
    "Stars on fire.",
    "The people at home.",
    "If it doesn't pop, it doesn't air twice.",
  ],
  react: ["That's a moment. Don't step on it."],
  finisher: ["Finish like a star. Then pose."],
  promo: ["Talk. If they can't, we have a problem in talent relations."],
  empty: ["A hole on my television. Someone's job just got interesting."],
};

const KANE: VoicePack = {
  ...MILLS,
  id: "kane-network",
  open: [
    "We're live around the world. {a} versus {b}.",
    "Bell. Global television. {a} and {b} in the middle of it.",
  ],
  title: ["The {title}. The world title picture, in this ring, tonight."],
  spots: {
    powerhouse: ["{a} with a powerslam. Size on a world stage.", "{a} using that power. The hard cam loves a bomb."],
    technician: ["{a} on the mat.", "A legitimate hold from {a}. The world feed will play it back."],
    highflyer: ["{a} with a high-risk maneuver. That's a world-feed clip.", "To the floor. {a}. The stadium felt the landing."],
    brawler: ["{a} taking it to the street on a world show.", "Strikes from {a}. The machine still likes a fight."],
    allrounder: ["{a} showing the complete package. That's why they're here.", "A hold, a strike, a nearfall. World-title pacing."],
  },
  clash: ["Contrasting styles on a global broadcast."],
  heat: ["The stadium is in it. That's a world-class heat."],
  rest: ["A measured rest. Stadium television needs air."],
  comeback: ["{face} with a rally. Listen to that."],
  tag: ["Tag-team mechanics on a world stage. Don't fumble the isolation."],
  hotTag: ["The tag. That's a stadium pop."],
  near: ["Two. Kickout. The world just sat forward."],
  botch: ["A miscue. They'll reset. The machine always resets."],
  dead: ["A quiet stadium is a problem that will be discussed tomorrow."],
  house: ["Even a dark match has a standard here."],
  tv: ["World feed. Hold the shot.", "The truck is staying. That's a vote."],
  event: ["This is the show they bought in other time zones."],
  pin: ["One. Two. Three. {a} is your winner."],
  submit: ["Submission. {a} forces the tap on a world stage."],
  dq: ["Disqualification. The office will have a statement. They always do."],
  draw: ["Time. A draw on this stage is a conversation, not an accident."],
  tic: [
    "World feed.",
    "That's the machine at work.",
    "The people around the world.",
  ],
  react: ["I thought that was the finish.", "That's a worldwide moment."],
  finisher: ["The {move}. That's the shot they wanted."],
  signature: ["The {move}. Signature. The world knows it."],
  promo: ["A worldwide microphone. {a} had better be ready."],
  interview: ["Questions for a worldwide audience. Keep it clean. Keep it sharp."],
  empty: ["An empty ring on the world feed. That will not happen twice."],
};

const CROFT: VoicePack = {
  ...KANE,
  id: "croft-legend",
  open: ["I've been in that lock-up. Let's see if they have it."],
  title: ["I held a belt like that. Don't you treat it like a prop."],
  clash: ["Someone has to lead. In my day it was the champion."],
  heat: ["That's heat. I used to eat that for breakfast."],
  rest: ["Breathe. The stadium isn't going anywhere."],
  comeback: ["That's a worker. The machine should notice."],
  near: ["Kickout. I kicked out of better."],
  botch: ["I would have been fined. They'll get a note."],
  tic: [
    "I've been there.",
    "The belt is a promise.",
    "Don't waste a worldwide minute.",
  ],
  react: ["That was almost a finish. Almost isn't enough."],
  finisher: ["That's the one. I used something like it."],
  promo: ["Talk like you've been in the main event. Or sit down."],
  empty: ["An empty ring. In my day that was a firing."],
};

export const VOICES: Record<string, VoicePack> = {
  "mills-radio": MILLS,
  "june-cheap": JUNE,
  "reilly-gravel": REILLY,
  "braddock-mean": BRADDOCK,
  "cole-coast": COLE,
  "vega-work": VEGA,
  "parish-sports": PARISH,
  "albrecht-sports": ALBRECHT,
  "langjr-territory": LANGJR,
  "rita-territory": RITA,
  "cruz-lucha": CRUZ,
  "marin-lucha": MARIN,
  "dunn-analyst": DUNN,
  "sane-dry": SANE,
  "holt-hype": HOLT,
  "ashford-hype": ASHFORD,
  "kane-network": KANE,
  "croft-legend": CROFT,
};

export function voiceOf(id: string | undefined): VoicePack {
  return VOICES[id ?? ""] ?? MILLS;
}

export const VOICE_LABEL: Record<string, string> = {
  "mills-radio": "Midwest AM",
  "june-cheap": "Ledger first",
  "reilly-gravel": "Warehouse gravel",
  "braddock-mean": "Never impressed",
  "cole-coast": "West-coast clean",
  "vega-work": "Scout's eye",
  "parish-sports": "Championship English",
  "albrecht-sports": "Watch the hips",
  "langjr-territory": "Fairground PA",
  "rita-territory": "Family business",
  "cruz-lucha": "Two languages",
  "marin-lucha": "Honor first",
  "dunn-analyst": "Long-match scout",
  "sane-dry": "Bury a botch",
  "holt-hype": "Live television",
  "ashford-hype": "Stars on fire",
  "kane-network": "World feed",
  "croft-legend": "I've been there",
};
