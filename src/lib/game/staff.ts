import { hydrateBooth } from "./personality";
import type { BookerSetup, GameSave, Staffer, StaffLane, StaffRole } from "./types";

export interface ShowCrew {
  play: { name: string; voiceId: string };
  color: { name: string; voiceId: string } | null;
  announcer: string | null;
  agent: string | null;
  referee: string | null;
  interviewer: string | null;
  host: string | null;
  manager: string | null;
}

export function roleLine(p: Staffer) {
  return p.roles
    .slice()
    .sort((a, b) => ROLE_ORDER.indexOf(a) - ROLE_ORDER.indexOf(b))
    .map((r) => ROLE_META[r].label)
    .join(" · ");
}

export const ROLE_META: Record<StaffRole, { label: string; lane: StaffLane; desk: string }> = {
	owner: {
		label: "Owner",
		lane: "off-screen",
		desk: "Front office"
	},
	"head-booker": {
		label: "Head booker",
		lane: "off-screen",
		desk: "Creative"
	},
	"assistant-booker": {
		label: "Assistant booker",
		lane: "off-screen",
		desk: "Creative"
	},
	"senior-road-agent": {
		label: "Senior road agent",
		lane: "off-screen",
		desk: "Agents"
	},
	"road-agent": {
		label: "Road agent",
		lane: "off-screen",
		desk: "Agents"
	},
	"head-writer": {
		label: "Head writer",
		lane: "off-screen",
		desk: "Creative"
	},
	writer: {
		label: "Writer",
		lane: "off-screen",
		desk: "Creative"
	},
	"talent-relations": {
		label: "Head of talent relations",
		lane: "off-screen",
		desk: "Front office"
	},
	"head-trainer": {
		label: "Head trainer",
		lane: "off-screen",
		desk: "Performance"
	},
	trainer: {
		label: "Trainer",
		lane: "off-screen",
		desk: "Performance"
	},
	doctor: {
		label: "Company doctor",
		lane: "off-screen",
		desk: "Performance"
	},
	travel: {
		label: "Travel organiser",
		lane: "off-screen",
		desk: "Front office"
	},
	production: {
		label: "Head of production",
		lane: "off-screen",
		desk: "Production"
	},
	"play-by-play": {
		label: "Play-by-play",
		lane: "on-screen",
		desk: "Broadcast"
	},
	color: {
		label: "Color commentator",
		lane: "on-screen",
		desk: "Broadcast"
	},
	"ring-announcer": {
		label: "Ring announcer",
		lane: "on-screen",
		desk: "Broadcast"
	},
	interviewer: {
		label: "Interviewer",
		lane: "on-screen",
		desk: "Broadcast"
	},
	host: {
		label: "Host",
		lane: "on-screen",
		desk: "Broadcast"
	},
	referee: {
		label: "Referee",
		lane: "on-screen",
		desk: "Officials"
	},
	"senior-referee": {
		label: "Senior referee",
		lane: "on-screen",
		desk: "Officials"
	},
	manager: {
		label: "Manager",
		lane: "on-screen",
		desk: "Talent"
	},
	valet: {
		label: "Valet",
		lane: "on-screen",
		desk: "Talent"
	},
	authority: {
		label: "Authority figure",
		lane: "on-screen",
		desk: "On-screen"
	},
	figurehead: {
		label: "Figurehead",
		lane: "on-screen",
		desk: "On-screen"
	}
};
export const ROLE_ORDER: StaffRole[] = [
	"owner",
	"head-booker",
	"assistant-booker",
	"head-writer",
	"writer",
	"talent-relations",
	"senior-road-agent",
	"road-agent",
	"head-trainer",
	"trainer",
	"doctor",
	"travel",
	"production",
	"play-by-play",
	"color",
	"ring-announcer",
	"interviewer",
	"host",
	"senior-referee",
	"referee",
	"authority",
	"figurehead",
	"manager",
	"valet"
];
export const LANE_LABEL: Record<StaffLane, string> = {
	"off-screen": "Off-screen positions",
	"on-screen": "On-screen non-wrestler roles"
};
export const LANE_BLURB: Record<StaffLane, string> = {
	"off-screen": "Creative, agents, doctors, payroll.",
	"on-screen": "Commentary, ring announcer, refs, managers."
};
const SEEDS: Array<Omit<Staffer, "id"> & { id?: string }> = [
	{
		name: "Harlan Crowe",
		promotionId: "iva",
		roles: [
			"owner",
			"head-booker",
			"head-trainer",
			"figurehead"
		],
		blurb: "Owner. Still tapes ankles."
	},
	{
		name: "Nell Avery",
		promotionId: "iva",
		roles: ["senior-referee", "referee"],
		blurb: "Referee. Counts slow."
	},
	{
		name: "Dr. Hal Voss",
		promotionId: "iva",
		roles: ["doctor"],
		blurb: "Doctor. Clears injuries."
	},
	{
		name: "Skip Pell",
		promotionId: "iva",
		roles: ["trainer"],
		blurb: "Trainer. Runs the morning drills."
	},
	{
		name: "Ray Boone",
		promotionId: "iva",
		roles: ["road-agent"],
		blurb: "Road agent. Puts the showcase together."
	},
	{
		name: "Walt Crane",
		promotionId: "iva",
		roles: ["play-by-play"],
		blurb: "Play-by-play. Names the holds."
	},
	{
		name: "Tess Pell",
		promotionId: "iva",
		roles: ["ring-announcer"],
		blurb: "Ring announcer. Also runs the house PA."
	},
	{
		name: "Fran Crowe",
		promotionId: "iva",
		roles: ["interviewer"],
		blurb: "Interviewer. Asks hard questions."
	},
	{
		name: "June Harlan",
		promotionId: "frontier",
		roles: [
			"owner",
			"head-booker",
			"color"
		],
		blurb: "Owner. Books the shows and calls the matches.",
		voiceId: "june-cheap"
	},
	{
		name: "Ray Mills",
		promotionId: "frontier",
		roles: ["play-by-play"],
		blurb: "Play-by-play. Names the holds.",
		voiceId: "mills-radio"
	},
	{
		name: "Cal Reed",
		promotionId: "frontier",
		roles: ["senior-road-agent", "road-agent"],
		blurb: "Road agent. Puts the card together."
	},
	{
		name: "Fran Peck",
		promotionId: "frontier",
		roles: ["senior-referee", "referee"],
		blurb: "Referee. Works both towns."
	},
	{
		name: "Lenny Pratt",
		promotionId: "frontier",
		roles: ["ring-announcer", "interviewer"],
		blurb: "Ring announcer. Also runs the house PA."
	},
	{
		name: "Mama Cole",
		promotionId: "frontier",
		roles: ["manager"],
		blurb: "Manager. Talks for wrestlers who can't, and takes ten percent."
	},
	{
		name: "Dr. Ida Boone",
		promotionId: "frontier",
		roles: ["doctor"],
		blurb: "Doctor. Clears wrestlers to work."
	},
	{
		name: "Clem Harlan",
		promotionId: "frontier",
		roles: ["trainer"],
		blurb: "Trainer. Runs morning practice."
	},
	{
		name: "Tomas Vega",
		promotionId: "pacific",
		roles: [
			"owner",
			"head-booker",
			"color"
		],
		blurb: "Booker. Calls the matches.",
		voiceId: "vega-work"
	},
	{
		name: "Andi Cole",
		promotionId: "pacific",
		roles: ["play-by-play"],
		blurb: "Play-by-play. Calls the spots.",
		voiceId: "cole-coast"
	},
	{
		name: "Mira Solano",
		promotionId: "pacific",
		roles: ["assistant-booker", "interviewer"],
		blurb: "Assistant booker. Asks hard questions."
	},
	{
		name: "Dex Arroyo",
		promotionId: "pacific",
		roles: ["senior-road-agent"],
		blurb: "Road agent. Times the dives."
	},
	{
		name: "Pilar Nguyen",
		promotionId: "pacific",
		roles: ["senior-referee", "referee"],
		blurb: "Referee. Counts fast when the finish needs it."
	},
	{
		name: "Ozzie Flint",
		promotionId: "pacific",
		roles: ["ring-announcer"],
		blurb: "Ring announcer. Calls the card."
	},
	{
		name: "Kiko Bell",
		promotionId: "pacific",
		roles: ["manager"],
		blurb: "Manager. Talks for wrestlers who shouldn't."
	},
	{
		name: "Dr. Lin Park",
		promotionId: "pacific",
		roles: ["doctor"],
		blurb: "Doctor. Clears high spots."
	},
	{
		name: "Coach Rafa Solano",
		promotionId: "pacific",
		roles: ["trainer"],
		blurb: "Trainer. Times the rotation."
	},
	{
		name: "Pat Reilly",
		promotionId: "steel",
		roles: [
			"owner",
			"head-booker",
			"play-by-play"
		],
		blurb: "Owner. Calls the matches.",
		voiceId: "reilly-gravel"
	},
	{
		name: "Connie Braddock",
		promotionId: "steel",
		roles: ["color"],
		blurb: "Color. Former wrestler.",
		voiceId: "braddock-mean"
	},
	{
		name: "Mick Dolan",
		promotionId: "steel",
		roles: ["senior-road-agent", "road-agent"],
		blurb: "Road agent. Puts brawls in order."
	},
	{
		name: "Ruth Keene",
		promotionId: "steel",
		roles: ["senior-referee", "referee"],
		blurb: "Referee. Stops the match if it gets out of hand."
	},
	{
		name: "Joe Halpern",
		promotionId: "steel",
		roles: ["ring-announcer"],
		blurb: "Ring announcer. Reads the card."
	},
	{
		name: "Gwen Hartline",
		promotionId: "steel",
		roles: ["interviewer"],
		blurb: "Interviewer. Does backstage interviews."
	},
	{
		name: "Dr. Mick Pell",
		promotionId: "steel",
		roles: ["doctor"],
		blurb: "Doctor. Pulls them if the match gets out of hand."
	},
	{
		name: "Irma Gant",
		promotionId: "steel",
		roles: ["trainer"],
		blurb: "Trainer. Runs stiff morning drills."
	},
	{
		name: "Mama Dolan",
		promotionId: "steel",
		roles: ["manager"],
		blurb: "Manager. Talks for wrestlers who shouldn't."
	},
	{
		name: "Arthur Pembroke",
		promotionId: "ccw",
		roles: ["owner", "authority"],
		blurb: "Owner. Runs it like a sport."
	},
	{
		name: "Helen Cho",
		promotionId: "ccw",
		roles: ["head-booker"],
		blurb: "Head booker. Writes the card like a lineup."
	},
	{
		name: "Ned Albrecht",
		promotionId: "ccw",
		roles: ["color", "assistant-booker"],
		blurb: "Color. Calls the wrestling, not the production.",
		voiceId: "albrecht-sports"
	},
	{
		name: "Don Parish",
		promotionId: "ccw",
		roles: ["play-by-play"],
		blurb: "Play-by-play. Calls championship matches.",
		voiceId: "parish-sports"
	},
	{
		name: "Graham Holt",
		promotionId: "ccw",
		roles: ["senior-road-agent"],
		blurb: "Road agent. Times the long matches."
	},
	{
		name: "Ivy March",
		promotionId: "ccw",
		roles: ["road-agent"],
		blurb: "Road agent. Protects the undercard."
	},
	{
		name: "Cecil Rowe",
		promotionId: "ccw",
		roles: ["senior-referee"],
		blurb: "Senior referee. Counts slow and fair."
	},
	{
		name: "Pauline Dyer",
		promotionId: "ccw",
		roles: ["referee"],
		blurb: "Referee. Learns the slow count."
	},
	{
		name: "Marcus Bellamy",
		promotionId: "ccw",
		roles: ["ring-announcer"],
		blurb: "Ring announcer. Gives proper introductions."
	},
	{
		name: "Sonia Pratt",
		promotionId: "ccw",
		roles: ["interviewer", "host"],
		blurb: "Interviewer. Does not talk over the champion."
	},
	{
		name: "Dr. Hugh Mallory",
		promotionId: "ccw",
		roles: ["doctor"],
		blurb: "Doctor. Clears wrestlers to work."
	},
	{
		name: "Owen Briggs",
		promotionId: "ccw",
		roles: ["head-trainer"],
		blurb: "Head trainer. Teaches catch wrestling."
	},
	{
		name: "Lydia Croft",
		promotionId: "ccw",
		roles: ["talent-relations"],
		blurb: "Talent relations. Handles contracts and outside calls."
	},
	{
		name: "Reginald Pike",
		promotionId: "ccw",
		roles: ["manager"],
		blurb: "Manager. Talks for the heels."
	},
	{
		name: "Cora Pembroke",
		promotionId: "ccw",
		roles: ["valet"],
		blurb: "Valet. Walks the champion to the ring."
	},
	{
		name: "Buddy Lang",
		promotionId: "hwa",
		roles: ["owner", "figurehead"],
		blurb: "Owner. Runs the territory as a family business."
	},
	{
		name: "Rita Lang",
		promotionId: "hwa",
		roles: ["head-booker", "color"],
		blurb: "Head booker. Books the fair dates.",
		voiceId: "rita-territory"
	},
	{
		name: "Hank Colter",
		promotionId: "hwa",
		roles: ["assistant-booker", "writer"],
		blurb: "Assistant booker. Writes the undercard."
	},
	{
		name: "Buddy Lang Jr.",
		promotionId: "hwa",
		roles: ["play-by-play"],
		blurb: "Play-by-play. Calls Heartland Saturday.",
		voiceId: "langjr-territory"
	},
	{
		name: "Walt Evers",
		promotionId: "hwa",
		roles: ["senior-road-agent"],
		blurb: "Road agent. Puts the babyface over."
	},
	{
		name: "Connie Lang",
		promotionId: "hwa",
		roles: ["road-agent", "travel"],
		blurb: "Travel. Runs the van and the hotels."
	},
	{
		name: "Earl Shipp",
		promotionId: "hwa",
		roles: ["senior-referee", "referee"],
		blurb: "Referee. Counts in full view."
	},
	{
		name: "Bess Collier",
		promotionId: "hwa",
		roles: [
			"ring-announcer",
			"interviewer",
			"host"
		],
		blurb: "Ring announcer. Introduces the hometown."
	},
	{
		name: "Doc Minnie Clark",
		promotionId: "hwa",
		roles: ["doctor"],
		blurb: "Doctor. Clears injuries."
	},
	{
		name: "Pastor Dale",
		promotionId: "hwa",
		roles: ["manager"],
		blurb: "Manager. Walks the babyfaces to the ring."
	},
	{
		name: "Coach Colter",
		promotionId: "hwa",
		roles: ["head-trainer"],
		blurb: "Head trainer. Runs morning practice."
	},
	{
		name: "Lydia Lang",
		promotionId: "hwa",
		roles: ["talent-relations"],
		blurb: "Talent relations. Handles contracts and outside calls."
	},
	{
		name: "Skip Fair",
		promotionId: "hwa",
		roles: ["production"],
		blurb: "Production. Runs lights and the truck."
	},
	{
		name: "Daisy Lang",
		promotionId: "hwa",
		roles: ["valet"],
		blurb: "Valet. Walks the hometown to the ring."
	},
	{
		name: "Sofia Rios",
		promotionId: "lucha",
		roles: ["owner", "authority"],
		blurb: "Owner. Decides when a mask comes off."
	},
	{
		name: "Mateo Cruz",
		promotionId: "lucha",
		roles: ["head-booker", "play-by-play"],
		blurb: "Head booker. Books fast matches and calls them in two languages.",
		voiceId: "cruz-lucha"
	},
	{
		name: "Luz Marin",
		promotionId: "lucha",
		roles: ["color"],
		blurb: "Color. Calls the mask matches.",
		voiceId: "marin-lucha"
	},
	{
		name: "Rafa Quintero",
		promotionId: "lucha",
		roles: ["senior-road-agent"],
		blurb: "Road agent. Times the dives."
	},
	{
		name: "Nuri Sol",
		promotionId: "lucha",
		roles: [
			"assistant-booker",
			"interviewer",
			"host"
		],
		blurb: "Assistant booker. Translates for the truck."
	},
	{
		name: "Hector Peña",
		promotionId: "lucha",
		roles: ["senior-referee"],
		blurb: "Senior referee. Protects the mask."
	},
	{
		name: "Ana Beltrán",
		promotionId: "lucha",
		roles: ["referee"],
		blurb: "Referee. Learns the house rules."
	},
	{
		name: "César Dominguez",
		promotionId: "lucha",
		roles: ["ring-announcer"],
		blurb: "Ring announcer. Calls the card."
	},
	{
		name: "Dr. Elena Voss",
		promotionId: "lucha",
		roles: ["doctor"],
		blurb: "Doctor. Clears high spots."
	},
	{
		name: "Tía Rosa",
		promotionId: "lucha",
		roles: ["manager", "valet"],
		blurb: "Manager. Corners the técnicos."
	},
	{
		name: "Coach Herrera",
		promotionId: "lucha",
		roles: ["head-trainer"],
		blurb: "Head trainer. Runs morning drills."
	},
	{
		name: "Paco Sol",
		promotionId: "lucha",
		roles: ["production"],
		blurb: "Production. Runs the truck."
	},
	{
		name: "Ibrahim Sane",
		promotionId: "nexus",
		roles: ["owner", "color"],
		blurb: "Owner. Pays for a classic and buries a botch.",
		voiceId: "sane-dry"
	},
	{
		name: "Claire Dunn",
		promotionId: "nexus",
		roles: ["head-booker", "play-by-play"],
		blurb: "Head booker. Writes long matches.",
		voiceId: "dunn-analyst"
	},
	{
		name: "Owen Harker",
		promotionId: "nexus",
		roles: ["assistant-booker", "head-writer"],
		blurb: "Assistant booker. Does not book long squashes."
	},
	{
		name: "Priya Seth",
		promotionId: "nexus",
		roles: ["talent-relations"],
		blurb: "Talent relations. Controls outside calls."
	},
	{
		name: "Gareth Quinn",
		promotionId: "nexus",
		roles: ["senior-road-agent"],
		blurb: "Road agent. Times the long matches."
	},
	{
		name: "Mina Alvarez",
		promotionId: "nexus",
		roles: ["road-agent"],
		blurb: "Road agent. Lays out tag matches."
	},
	{
		name: "Tomokazu Abe",
		promotionId: "nexus",
		roles: ["head-trainer"],
		blurb: "Head trainer. Teaches strong style."
	},
	{
		name: "Dr. Ruth Pell",
		promotionId: "nexus",
		roles: ["doctor"],
		blurb: "Doctor. Enforces concussion protocol."
	},
	{
		name: "Ellis Ward",
		promotionId: "nexus",
		roles: ["senior-referee"],
		blurb: "Senior referee. Counts slow and legal."
	},
	{
		name: "Jo Harlan",
		promotionId: "nexus",
		roles: ["referee"],
		blurb: "Referee. Learns the slow count."
	},
	{
		name: "Naomi Frost",
		promotionId: "nexus",
		roles: ["ring-announcer"],
		blurb: "Ring announcer. Gives clean introductions."
	},
	{
		name: "Benito Cruz",
		promotionId: "nexus",
		roles: ["interviewer"],
		blurb: "Interviewer. Asks hard questions."
	},
	{
		name: "The Commissioner",
		promotionId: "nexus",
		roles: ["authority"],
		blurb: "Authority. The on-screen boss."
	},
	{
		name: "Ada Voss",
		promotionId: "nexus",
		roles: ["manager"],
		blurb: "Manager. Talks for wrestlers who shouldn't."
	},
	{
		name: "Kira Dunn",
		promotionId: "nexus",
		roles: ["valet"],
		blurb: "Valet. Walks the main event to the ring."
	},
	{
		name: "Tess Okonkwo",
		promotionId: "nexus",
		roles: ["travel"],
		blurb: "Travel. Handles visas and hotels."
	},
	{
		name: "Glenn Ashford",
		promotionId: "aaw",
		roles: [
			"owner",
			"color",
			"authority"
		],
		blurb: "Owner. Books stars for television.",
		voiceId: "ashford-hype"
	},
	{
		name: "Marcy Holt",
		promotionId: "aaw",
		roles: ["head-booker", "play-by-play"],
		blurb: "Head booker. Writes television.",
		voiceId: "holt-hype"
	},
	{
		name: "Chip Rourke",
		promotionId: "aaw",
		roles: ["assistant-booker", "head-writer"],
		blurb: "Assistant booker. Writes promo packages."
	},
	{
		name: "Dana Vickers",
		promotionId: "aaw",
		roles: ["talent-relations"],
		blurb: "Talent relations. Handles travel perks."
	},
	{
		name: "Bo Kline",
		promotionId: "aaw",
		roles: ["senior-road-agent"],
		blurb: "Road agent. Times the main event for television."
	},
	{
		name: "Sasha Pell",
		promotionId: "aaw",
		roles: ["road-agent"],
		blurb: "Road agent. Protects the women's matches."
	},
	{
		name: "Dr. Alan Crowe",
		promotionId: "aaw",
		roles: ["doctor"],
		blurb: "Doctor. Clears wrestlers for the show."
	},
	{
		name: "Maxine Orr",
		promotionId: "aaw",
		roles: ["head-trainer"],
		blurb: "Head trainer. Trains for television."
	},
	{
		name: "Teddy Pike",
		promotionId: "aaw",
		roles: ["senior-referee"],
		blurb: "Senior referee. Counts fast for television finishes."
	},
	{
		name: "Chris Boone",
		promotionId: "aaw",
		roles: ["referee"],
		blurb: "Referee. Counts fast."
	},
	{
		name: "Velvet Ames",
		promotionId: "aaw",
		roles: ["ring-announcer"],
		blurb: "Ring announcer. Announces the names."
	},
	{
		name: "Rico Stanton",
		promotionId: "aaw",
		roles: ["interviewer"],
		blurb: "Interviewer. Interviews the stars."
	},
	{
		name: "Lady Greer",
		promotionId: "aaw",
		roles: ["manager", "valet"],
		blurb: "Manager. Walks the heels to the ring."
	},
	{
		name: "Skip Donnelly",
		promotionId: "aaw",
		roles: ["travel"],
		blurb: "Travel. Runs jets and buses."
	},
	{
		name: "The Board",
		promotionId: "wwa",
		roles: ["owner"],
		blurb: "Owner. The board runs the company."
	},
	{
		name: "Silas Kane",
		promotionId: "wwa",
		roles: ["head-booker", "play-by-play"],
		blurb: "Head booker. Runs the world television feed.",
		voiceId: "kane-network"
	},
	{
		name: "Dana Croft",
		promotionId: "wwa",
		roles: ["color"],
		blurb: "Color. Former world champion.",
		voiceId: "croft-legend"
	},
	{
		name: "Meredith Quill",
		promotionId: "wwa",
		roles: ["assistant-booker", "head-writer"],
		blurb: "Assistant booker. Writes the television show."
	},
	{
		name: "Victor Lang",
		promotionId: "wwa",
		roles: ["talent-relations"],
		blurb: "Talent relations. Writes strict contracts."
	},
	{
		name: "Anton Graves",
		promotionId: "wwa",
		roles: ["senior-road-agent"],
		blurb: "Road agent. Lays out the stadium main event."
	},
	{
		name: "Yui Nakamura",
		promotionId: "wwa",
		roles: ["road-agent"],
		blurb: "Road agent. Lays out international matches."
	},
	{
		name: "Dr. Simone Pell",
		promotionId: "wwa",
		roles: ["doctor"],
		blurb: "Doctor. Clears wrestlers to work."
	},
	{
		name: "Coach Ibarra",
		promotionId: "wwa",
		roles: ["head-trainer"],
		blurb: "Head trainer. Runs the performance center."
	},
	{
		name: "Roland Fitch",
		promotionId: "wwa",
		roles: ["senior-referee"],
		blurb: "Senior referee. Officiates stadium shows."
	},
	{
		name: "Amy Shaw",
		promotionId: "wwa",
		roles: ["referee"],
		blurb: "Referee. Works the global cards."
	},
	{
		name: "Julian Marsh",
		promotionId: "wwa",
		roles: ["ring-announcer"],
		blurb: "Ring announcer. Announces the world title matches."
	},
	{
		name: "Camille Orth",
		promotionId: "wwa",
		roles: ["interviewer"],
		blurb: "Interviewer. Asks soft questions, then hard ones."
	},
	{
		name: "The Executive",
		promotionId: "wwa",
		roles: ["authority", "figurehead"],
		blurb: "Authority. The on-screen boss. The board still decides."
	},
	{
		name: "Ophelia Vane",
		promotionId: "wwa",
		roles: ["manager"],
		blurb: "Manager. Walks the pushed wrestlers."
	},
	{
		name: "Nico Bell",
		promotionId: "wwa",
		roles: ["valet"],
		blurb: "Valet. Walks the main event to the ring."
	},
	{
		name: "Harper Donne",
		promotionId: "wwa",
		roles: ["travel"],
		blurb: "Travel. Handles visas and jets."
	},
	{
		name: "Theo Lamb",
		promotionId: "ccw",
		roles: ["writer"],
		blurb: "Writer. Does not book long squashes."
	},
	{
		name: "Hank Moss",
		promotionId: "ccw",
		roles: ["production"],
		blurb: "Production. Runs lights and the truck."
	},
	{
		name: "Leah Cho",
		promotionId: "nexus",
		roles: ["writer"],
		blurb: "Writer. Writes the show, and Dunn signs off."
	},
	{
		name: "Riley Park",
		promotionId: "nexus",
		roles: ["host"],
		blurb: "Host. Does the pre-show."
	},
	{
		name: "Sam Okonkwo",
		promotionId: "nexus",
		roles: ["production"],
		blurb: "Production. Decides what airs twice."
	},
	{
		name: "Yuri Balewa",
		promotionId: "nexus",
		roles: ["trainer"],
		blurb: "Trainer. Runs morning drills."
	},
	{
		name: "Jordan Ellis",
		promotionId: "aaw",
		roles: ["writer"],
		blurb: "Writer. Writes promo packages."
	},
	{
		name: "Tessa Bloom",
		promotionId: "aaw",
		roles: ["host"],
		blurb: "Host. Hosts the commercial breaks."
	},
	{
		name: "Wade Keene",
		promotionId: "aaw",
		roles: ["production"],
		blurb: "Production. Runs pyro and cameras."
	},
	{
		name: "Cal Hines",
		promotionId: "aaw",
		roles: ["trainer"],
		blurb: "Trainer. Trains for television."
	},
	{
		name: "Pax Lorne",
		promotionId: "wwa",
		roles: ["writer"],
		blurb: "Writer. Writes the television show."
	},
	{
		name: "Vivian Cole",
		promotionId: "wwa",
		roles: ["host"],
		blurb: "Host. Does the worldwide pre-show."
	},
	{
		name: "Omar Singh",
		promotionId: "wwa",
		roles: ["production"],
		blurb: "Production. Runs stadium television."
	},
	{
		name: "Nia Brooks",
		promotionId: "wwa",
		roles: ["trainer"],
		blurb: "Trainer. Works the performance center."
	},
	{
		name: "Tex Stroganoff",
		promotionId: "jsw",
		roles: ["owner", "figurehead"],
		blurb: "Owner. Wants an alternative to Alliance."
	},
	{
		name: "Beef Stroganoff",
		promotionId: "jsw",
		roles: ["head-booker", "play-by-play"],
		blurb: "Head booker. Books the television.",
		voiceId: "dunn-analyst"
	},
	{
		name: "Dorian Hale",
		promotionId: "jsw",
		roles: ["assistant-booker", "head-writer"],
		blurb: "Assistant booker. Wants a match under the promo."
	},
	{
		name: "Paige Sterling",
		promotionId: "jsw",
		roles: ["talent-relations"],
		blurb: "Talent relations. Writes shorter contracts than Alliance."
	},
	{
		name: "Mick Rourke",
		promotionId: "jsw",
		roles: ["senior-road-agent"],
		blurb: "Road agent. Lays out the main event."
	},
	{
		name: "Luz Vega",
		promotionId: "jsw",
		roles: ["road-agent"],
		blurb: "Road agent. Times the dives."
	},
	{
		name: "Dr. Amin Cole",
		promotionId: "jsw",
		roles: ["doctor"],
		blurb: "Doctor. Clears wrestlers to travel."
	},
	{
		name: "Coach Reza",
		promotionId: "jsw",
		roles: ["head-trainer"],
		blurb: "Head trainer. Runs the training center."
	},
	{
		name: "Sid Crane",
		promotionId: "jsw",
		roles: ["senior-referee"],
		blurb: "Senior referee. Officiates stadium shows."
	},
	{
		name: "Amy West",
		promotionId: "jsw",
		roles: ["referee"],
		blurb: "Referee. Works the worldwide cards."
	},
	{
		name: "Cole Navarro",
		promotionId: "jsw",
		roles: ["ring-announcer"],
		blurb: "Ring announcer. Announces the world title."
	},
	{
		name: "Jade Pell",
		promotionId: "jsw",
		roles: ["interviewer"],
		blurb: "Interviewer. Asks soft questions, then hard ones."
	},
	{
		name: "The Commissioner",
		promotionId: "jsw",
		roles: ["authority"],
		blurb: "Authority. The on-screen boss."
	},
	{
		name: "Ophelia West",
		promotionId: "jsw",
		roles: ["manager"],
		blurb: "Manager. Walks the pushed wrestlers."
	},
	{
		name: "Kira Mercer",
		promotionId: "jsw",
		roles: ["valet"],
		blurb: "Valet. Walks the main event to the ring."
	},
	{
		name: "Tess Hollow",
		promotionId: "jsw",
		roles: ["travel"],
		blurb: "Travel. Handles visas and jets."
	},
	{
		name: "Marlowe Finch",
		promotionId: "jsw",
		roles: ["writer"],
		blurb: "Writer. Writes the show, and Beef signs off."
	},
	{
		name: "Rio Ash",
		promotionId: "jsw",
		roles: ["host"],
		blurb: "Host. Does the worldwide pre-show."
	},
	{
		name: "Kenji Sato",
		promotionId: "jsw",
		roles: ["production"],
		blurb: "Production. Decides what airs twice."
	},
	{
		name: "Dana West",
		promotionId: "jsw",
		roles: ["trainer"],
		blurb: "Trainer. Runs morning drills."
	},
	{
		name: "Rox Hall",
		promotionId: "jsw",
		roles: ["color"],
		blurb: "Color. Former wrestler.",
		voiceId: "braddock-mean"
	},
	{
		name: "Bart Cole",
		promotionId: "saloon",
		roles: ["owner", "figurehead"],
		blurb: "Owner. Runs the bar on a Jet Set stipend."
	},
	{
		name: "Skip Yates",
		promotionId: "saloon",
		roles: ["head-booker", "color"],
		blurb: "Head booker. Books the back room.",
		voiceId: "rita-territory"
	},
	{
		name: "Fran Cole",
		promotionId: "saloon",
		roles: ["senior-referee", "referee"],
		blurb: "Referee. Counts in view of the crowd."
	},
	{
		name: "Dr. Mina Pell",
		promotionId: "saloon",
		roles: ["doctor"],
		blurb: "Doctor. Clears injuries."
	},
	{
		name: "Coach Rue",
		promotionId: "saloon",
		roles: ["head-trainer", "trainer"],
		blurb: "Head trainer. Sends tapes to Jet Set."
	},
	{
		name: "DJ Miles",
		promotionId: "saloon",
		roles: ["play-by-play"],
		blurb: "Play-by-play. Names the holds.",
		voiceId: "mills-radio"
	},
	{
		name: "Bess Cole",
		promotionId: "saloon",
		roles: ["ring-announcer", "interviewer"],
		blurb: "Ring announcer. Also runs the bar PA."
	},
	{
		name: "Wes Pell",
		promotionId: "saloon",
		roles: ["road-agent"],
		blurb: "Road agent. Puts the showcase together."
	}
];
function slug(name: string, promo: string) {
	return `stf-${promo}-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
}
export function seedStaff(): Record<string, Staffer> {
	const out: Record<string, Staffer> = {};
	for (const row of SEEDS) {
		const id = row.id ?? slug(row.name, row.promotionId);
		out[id] = {
			...row,
			id
		};
	}
	hydrateBooth({ staff: out });
	return out;
}
export function mergeStaff(existing: Record<string, Staffer> | undefined | null): Record<string, Staffer> {
	const seeded = seedStaff();
	if (!existing || Object.keys(existing).length === 0) return seeded;
	const out = { ...existing };
	for (const [id, p] of Object.entries(seeded)) {
		if (!out[id]) {
			out[id] = p;
			continue;
		}
		const have = new Set(out[id].roles);
		for (const r of p.roles) if (!have.has(r)) out[id].roles.push(r);
		if (p.voiceId && !out[id].voiceId) out[id].voiceId = p.voiceId;
		if (!out[id].blurb) out[id].blurb = p.blurb;
	}
	for (const id of Object.keys(out)) {
		const p = out[id]!;
		if (p.promotionId !== "jsw") continue;
		if (p.name === "Jack Mercer" || id === "stf-jsw-jack-mercer") delete out[id];
		if (p.name === "Nell Park" || id === "stf-jsw-nell-park") delete out[id];
	}
	hydrateBooth({ staff: out });
	return out;
}
export function staffOf(s: Pick<GameSave, "staff">, promoId: string): Staffer[] {
	return Object.values(s.staff ?? {}).filter((p) => p.promotionId === promoId);
}
export function staffWithRole(s: Pick<GameSave, "staff">, promoId: string, role: StaffRole): Staffer | undefined {
	return staffOf(s, promoId).find((p) => p.roles.includes(role));
}
export function staffByLane(s: Pick<GameSave, "staff">, promoId: string, lane: StaffLane): Staffer[] {
	return staffOf(s, promoId).filter((p) => p.roles.some((r) => ROLE_META[r].lane === lane));
}
export function applyPlayerToStaff(staff: Record<string, Staffer>, setup: BookerSetup) {
	const name = setup.playerName.trim() || (setup.role === "owner" ? "The Owner" : "The Booker");
	for (const p of Object.values(staff)) {
		if (p.promotionId !== setup.companyId) continue;
		if (setup.role === "owner" && p.roles.includes("owner")) p.name = name;
		if (setup.role === "booker" && p.roles.includes("head-booker")) p.name = name;
	}
}
export function crewOf(s: Pick<GameSave, "staff">, promoId: string): ShowCrew {
	const play = staffWithRole(s, promoId, "play-by-play");
	const color = staffWithRole(s, promoId, "color");
	const agent = staffWithRole(s, promoId, "senior-road-agent") ?? staffWithRole(s, promoId, "road-agent");
	const referee = staffWithRole(s, promoId, "senior-referee") ?? staffWithRole(s, promoId, "referee");
	return {
		play: play ? {
			name: play.name,
			voiceId: play.voiceId ?? "mills-radio"
		} : {
			name: "the local call",
			voiceId: "mills-radio"
		},
		color: color ? {
			name: color.name,
			voiceId: color.voiceId ?? "june-cheap"
		} : null,
		announcer: staffWithRole(s, promoId, "ring-announcer")?.name ?? null,
		agent: agent?.name ?? null,
		referee: referee?.name ?? null,
		interviewer: staffWithRole(s, promoId, "interviewer")?.name ?? null,
		host: staffWithRole(s, promoId, "host")?.name ?? null,
		manager: staffWithRole(s, promoId, "manager")?.name ?? null
	};
}
export function rolesInLane(p: Staffer, lane: StaffLane): StaffRole[] {
	return p.roles.filter((r) => ROLE_META[r].lane === lane).sort((a, b) => ROLE_ORDER.indexOf(a) - ROLE_ORDER.indexOf(b));
}
export function boothLine(crew: ShowCrew) {
	const bits = [`Called by ${crew.play.name}${crew.color ? ` with ${crew.color.name}` : ""}`];
	if (crew.announcer) bits.push(`${crew.announcer} on the stick`);
	if (crew.host) bits.push(`${crew.host} hosting`);
	if (crew.referee) bits.push(`${crew.referee} officiating`);
	return bits.join(" · ");
}
export function officeLine(s: Pick<GameSave, "staff">, promoId: string) {
	const want: StaffRole[] = [
		"owner",
		"head-booker",
		"senior-road-agent",
		"talent-relations"
	];
	const bits = [];
	const seen = new Set();
	for (const role of want) {
		const p = staffWithRole(s, promoId, role);
		if (!p || seen.has(p.id)) continue;
		seen.add(p.id);
		bits.push(`${p.name}, ${ROLE_META[role].label.toLowerCase()}`);
	}
	return bits.join(" · ");
}
