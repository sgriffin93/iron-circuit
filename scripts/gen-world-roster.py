#!/usr/bin/env python3
"""Emit src/lib/game/world-roster.ts from compact rows."""
from __future__ import annotations

from pathlib import Path

STYLE = {
    "powerhouse": dict(power=68, technical=38, aerial=22, charisma=48, stamina=54, psychology=40, toughness=66),
    "technician": dict(power=40, technical=70, aerial=38, charisma=44, stamina=52, psychology=66, toughness=44),
    "highflyer": dict(power=32, technical=48, aerial=74, charisma=56, stamina=46, psychology=40, toughness=34),
    "brawler": dict(power=62, technical=34, aerial=28, charisma=50, stamina=60, psychology=34, toughness=70),
    "allrounder": dict(power=50, technical=52, aerial=48, charisma=50, stamina=52, psychology=50, toughness=50),
}

LOOK_STYLE = {
    "powerhouse": "powerhouse",
    "technician": "technician",
    "highflyer": "highflyer",
    "lucha": "highflyer",
    "striker": "allrounder",
    "brawler": "brawler",
    "monster": "powerhouse",
    "veteran": "allrounder",
}


def clamp(n, lo, hi):
    return max(lo, min(hi, n))


def hue_of(i: str) -> int:
    n = 2166136261
    for c in i:
        n = ((n ^ ord(c)) * 16777619) & 0xFFFFFFFF
    return int(n % 81) - 40


def stats_for(style: str, pop: int, age: int, legend: bool = False) -> dict:
    base = STYLE[style]
    skill = 30 + pop * 0.46 + min(age, 34) * 0.42
    if legend:
        skill = 58 + pop * 0.22
    scale = skill / 58
    out = {}
    for k, v in base.items():
        n = int(round(v * scale + (pop - 36) * 0.07))
        if legend:
            if k in ("psychology", "charisma"):
                n = clamp(n + 18, 54, 94)
            if k in ("aerial", "stamina"):
                n = clamp(n - 16, 12, 62)
            if k == "technical":
                n = clamp(n + 8, 40, 90)
        out[k] = clamp(n, 14, 94)
    return out


# id, name, ring, town, gimmick, align, style, look, gender, pop, age, promo, excl, finish, sig, bg, exp
SIGNED = [
    # IVA — school, 6 named already. Add 6 → 12.
    ("cal-boone", "Calvin Boone", "Cal Boone", "Lima, OH", "Farm-strong intern", "face", "powerhouse", "powerhouse", "man", 6, 20, "iva", 0, "Silo Slam", "Shoulder block", "High school football", 4),
    ("dee-marks", "Deandra Marks", "Dee Marks", "Fort Wayne, IN", "Quiet hands, loud kicks", "tweener", "allrounder", "striker", "woman", 7, 22, "iva", 0, "Mark Kick", "Roundhouse", "Kickboxing", 6),
    ("otis-crane", "Otis Crane", "Otis Crane", "Toledo, OH", "Takes the extra hour", "face", "technician", "technician", "man", 5, 19, "iva", 0, "Crane Bar", "Wristlock", "Catch gym", 3),
    ("pia-soto", "Pia Soto", "Pia Soto", "Lorain, OH", "Tumble first, think later", "face", "highflyer", "highflyer", "woman", 6, 21, "iva", 0, "Soto Press", "Springboard", "Amateur gymnastics", 5),
    ("wes-quinn", "Wes Quinn", "Wes Quinn", "Dayton, OH", "Bar-fight posture, gym manners", "heel", "brawler", "brawler", "man", 8, 24, "iva", 0, "Quinn Cut", "Forearm storm", "Toughman contest", 8),
    ("june-pell", "June Pell", "June Pell", "Findlay, OH", "Chain wrestling, no smile", "tweener", "technician", "technician", "woman", 5, 20, "iva", 0, "Pell Lock", "Dragon screw", "High school wrestling", 4),

    # Frontier — 4 named. Add 8 → 12 + locals.
    ("dutch-ralston", "Dutch Ralston", "Dutch Ralston", "Sioux City, IA", "Armory brawler, rented van", "heel", "brawler", "brawler", "man", 24, 32, "frontier", 0, "Dutch Oven", "Chairless chair shot", "Bar circuit", 28),
    ("hob-keene", "Hobart Keene", "Hob Keene", "Cedar Rapids, IA", "The hold nobody taught him", "face", "technician", "technician", "man", 20, 29, "frontier", 0, "Keene Knot", "Armbar takeover", "Catch club", 22),
    ("millie-shaw", "Millie Shaw", "Millie Shaw", "Ames, IA", "Fairgrounds face with a dropkick", "face", "allrounder", "highflyer", "woman", 22, 26, "frontier", 0, "Shaw Stop", "Tope", "The independents", 14),
    ("ray-dobbs", "Ray Dobbs", "Ray Dobbs", "Peoria, IL", "Shift-change power", "face", "powerhouse", "powerhouse", "man", 18, 31, "frontier", 0, "Dobbs Driver", "Fallaway slam", "Amateur lifting", 16),
    ("fen-ortiz", "Fen Ortiz", "Fen Ortiz", "Kansas City, KS", "Switchblade babyface, smaller towns", "tweener", "brawler", "striker", "woman", 19, 27, "frontier", 0, "Fen Cut", "Elbow in the ropes", "The independents", 15),
    ("skip-madden", "Skip Madden", "Skip Madden", "Springfield, MO", "House-show comic who can go", "face", "allrounder", "veteran", "man", 16, 38, "frontier", 0, "Skip Town", "Delayed vertical", "House-show hand", 40),
    ("coral-voss", "Coral Voss", "Coral Voss", "Des Moines, IA", "Corn-fed, no nonsense", "heel", "powerhouse", "powerhouse", "woman", 21, 28, "frontier", 0, "Coral Crush", "Running powerslam", "College softball", 12),
    ("benny-pike", "Benny Pike", "Benny Pike", "Youngstown, OH", "Anvil's cousin, still green", "face", "powerhouse", "powerhouse", "man", 11, 23, "frontier", 0, "Little Anvil", "Shoulder tackle", "Amateur lifting", 7),

    # Pacific — 3 named, all women. Add 8, mostly men.
    ("kai-nunez", "Kai Nuñez", "Kai Nuñez", "San Diego, CA", "Unmasked, still flying", "face", "highflyer", "lucha", "man", 28, 27, "pacific", 0, "Pacific Press", "Tope con giro", "Family gym", 16),
    ("dash-okada", "Dash Okada", "Dash Okada", "Sacramento, CA", "Junior heavyweight on a visa", "tweener", "technician", "highflyer", "man", 26, 25, "pacific", 0, "Okada-gatame", "PK kick", "Junior heavyweight dojo", 18),
    ("lena-shore", "Lena Shore", "Lena Shore", "Santa Cruz, CA", "Cold-water striker", "heel", "allrounder", "striker", "woman", 24, 28, "pacific", 0, "Rip Current", "Enzuigiri", "Kickboxing", 14),
    ("cortez-bell", "Cortez Bell", "Cortez Bell", "Oakland, CA", "West-coast power, no pyro", "face", "powerhouse", "powerhouse", "man", 22, 30, "pacific", 0, "Bell Clapper", "Big boot", "College football", 12),
    ("mimi-park", "Mimi Park", "Mimi Park", "Seattle, WA", "Black-box darling", "face", "highflyer", "highflyer", "woman", 25, 24, "pacific", 0, "Park Press", "Asai moonsault", "Cheer tumbling", 10),
    ("palmer-reid", "Palmer Reid", "Palmer Reid", "Portland, OR", "Workrate in a rec center", "tweener", "technician", "technician", "man", 23, 29, "pacific", 0, "Reid Lock", "Octopus stretch", "Amateur wrestling", 20),
    ("jett-arroyo", "Jett Arroyo", "Jett Arroyo", "Fresno, CA", "Dive first", "face", "highflyer", "highflyer", "man", 20, 23, "pacific", 0, "Arroyo Cutter", "Springboard cutter", "Dive team", 8),
    ("sol-marin", "Sol Marin", "Sol Marin", "Los Angeles, CA", "Honor, mask optional", "heel", "allrounder", "lucha", "man", 27, 31, "pacific", 0, "Sol Eclipse", "Hurricanrana", "Lucha lineage", 22),

    # Steel City — 3 named. Add 8.
    ("gunn-hallett", "Gunn Hallett", "Gunn Hallett", "Pittsburgh, PA", "Warehouse stiff", "heel", "brawler", "brawler", "man", 26, 33, "steel", 0, "Hallett Hammer", "Forearm in the ropes", "Football bench", 24),
    ("rory-mack", "Rory Mack", "Rory Mack", "Erie, PA", "Mean, funny, never impressed", "tweener", "brawler", "striker", "woman", 23, 28, "steel", 0, "Mack Truck", "Elbow smash", "Toughman contest", 14),
    ("stein-voss", "Stein Voss", "Stein Voss", "Cleveland, OH", "Foundry strongman", "face", "powerhouse", "monster", "man", 25, 34, "steel", 0, "Ingot", "Chokeslam tease", "Amateur lifting", 18),
    ("nix-harper", "Nix Harper", "Nix Harper", "Youngstown, OH", "Quiet knife, warehouse lights", "heel", "technician", "technician", "woman", 21, 27, "steel", 0, "Harper Cross", "Bridging cradle", "Amateur wrestling", 13),
    ("chuck-doran", "Chuck Doran", "Chuck Doran", "Altoona, PA", "The shift nobody cuts", "face", "brawler", "veteran", "man", 19, 41, "steel", 0, "Doran Drop", "Uppercut on the apron", "House-show hand", 46),
    ("bela-krug", "Bela Krug", "Bela Krug", "Pittsburgh, PA", "Imported wrecking, smaller building", "heel", "powerhouse", "monster", "woman", 24, 30, "steel", 0, "Krug Driver", "Release German", "Amateur lifting", 16),
    ("pete-gant", "Pete Gant", "Pete Gant", "Wheeling, WV", "Stiff, a little mean", "tweener", "allrounder", "brawler", "man", 18, 29, "steel", 0, "Gantlet", "Lariat", "Bar circuit", 15),
    ("dax-mullins", "Dax Mullins", "Dax Mullins", "Johnstown, PA", "Junior heavy, industrial ropes", "face", "highflyer", "highflyer", "man", 17, 24, "steel", 0, "Mullins Press", "Shooting star", "Amateur gymnastics", 9),

    # CCW — 3 named. Add 14.
    ("edwin-harrow", "Edwin Harrow", "Edwin Harrow", "Boston, MA", "Amateur pedigree, television later", "face", "technician", "technician", "man", 44, 32, "ccw", 1, "Harrow Bar", "Exploder suplex", "Amateur wrestling", 28),
    ("simone-blair", "Simone Blair", "Simone Blair", "Philadelphia, PA", "Sports-like, titles matter", "face", "allrounder", "striker", "woman", 40, 29, "ccw", 1, "Blair Kick", "PK kick", "Kickboxing", 18),
    ("nigel-croft", "Nigel Croft", "Nigel Croft", "Hartford, CT", "Second-row heat in a jacket", "heel", "technician", "veteran", "man", 38, 36, "ccw", 1, "Croft Cross", "Figure four", "The territories", 32),
    ("aisha-pendle", "Aisha Pendle", "Aisha Pendle", "Newark, NJ", "Power, no wasted motion", "tweener", "powerhouse", "powerhouse", "woman", 36, 28, "ccw", 1, "Pendle Bomb", "Falling powerslam", "College softball", 14),
    ("thomas-bray", "Thomas Bray", "Thomas Bray", "Providence, RI", "Broadway in twenty", "face", "allrounder", "technician", "man", 34, 31, "ccw", 1, "Bray Breaker", "Northern lights", "Catch gym", 22),
    ("maeve-quinlan", "Maeve Quinlan", "Maeve Quinlan", "Albany, NY", "Velvet knife, Atlantic edition", "heel", "technician", "striker", "woman", 42, 30, "ccw", 1, "Quinlan Cross", "Octopus stretch", "Amateur wrestling", 20),
    ("duncan-shaw", "Duncan Shaw", "Duncan Shaw", "Baltimore, MD", "Old territory, still going", "face", "brawler", "veteran", "man", 32, 42, "ccw", 1, "Shaw Local", "Forearm storm", "The territories", 48),
    ("priya-nair", "Priya Nair", "Priya Nair", "Queens, NY", "Technical, no pyro copy", "tweener", "technician", "technician", "woman", 35, 27, "ccw", 1, "Nair-gatame", "Armbar takeover", "Amateur wrestling", 16),
    ("colin-adebayo", "Colin Adebayo", "Colin Adebayo", "Brooklyn, NY", "Power hired off a college tape", "heel", "powerhouse", "powerhouse", "man", 37, 26, "ccw", 1, "Bay Drop", "Spear", "College football", 8),
    ("renee-holt", "Renee Holt", "Renee Holt", "Richmond, VA", "Undercard specialist, protects it", "face", "allrounder", "highflyer", "woman", 30, 25, "ccw", 1, "Holt Press", "Moonsault", "Amateur gymnastics", 11),
    ("jasper-wilde", "Jasper Wilde", "Jasper Wilde", "Wilmington, DE", "The appointment, smaller crown", "tweener", "allrounder", "technician", "man", 33, 33, "ccw", 1, "Wilde Card", "Suplex chain", "The independents", 24),
    ("flora-beck", "Flora Beck", "Flora Beck", "Portland, ME", "Quiet workrate", "face", "technician", "technician", "woman", 28, 26, "ccw", 1, "Beck Lock", "Bridging cradle", "Catch club", 12),
    ("harriet-pike", "Harriet Pike", "Harriet Pike", "Buffalo, NY", "Foundry family, Atlantic now", "heel", "powerhouse", "powerhouse", "woman", 31, 29, "ccw", 1, "Pike Driver", "Anvil drop", "Amateur lifting", 15),
    ("sebastian-cho", "Sebastian Cho", "Sebastian Cho", "Washington, DC", "Sports language only", "face", "technician", "technician", "man", 39, 34, "ccw", 1, "Cho Breaker", "Dragon screw", "Amateur wrestling", 26),

    # Heartland — 4 named. Add 10. Keep Lucky/Miles opening feud.
    ("calvin-lang", "Calvin Lang", "Cal Lang", "Des Moines, IA", "Buddy's nephew, the fairgrounds", "face", "allrounder", "technician", "man", 32, 24, "hwa", 1, "Lang Press", "Running knee", "Family office, real work", 10),
    ("holly-evers", "Holly Evers", "Holly Evers", "Omaha, NE", "Babyface who sweats", "face", "highflyer", "highflyer", "woman", 30, 26, "hwa", 1, "Evergreen", "Tope", "Fairgrounds / tumbling", 12),
    ("dustin-colter", "Dustin Colter", "Dusty Colter", "Lincoln, NE", "Second-chair workrate", "tweener", "technician", "technician", "man", 26, 29, "hwa", 1, "Colter Knot", "Wristlock takeover", "Catch gym", 18),
    ("maya-shipp", "Maya Shipp", "Maya Shipp", "Wichita, KS", "County-fair striker", "heel", "allrounder", "striker", "woman", 28, 27, "hwa", 1, "Shipp Shape", "Elbow barrage", "Kickboxing", 14),
    ("red-boone", "Red Boone", "Red Boone", "Springfield, IL", "House-show engine, smaller towns", "face", "brawler", "brawler", "man", 24, 36, "hwa", 1, "Boone Last", "Drink ticket", "House-show circuit", 30),
    ("cassie-fair", "Cassie Fair", "Cassie Fair", "Cedar Falls, IA", "The hometown they can chant", "face", "allrounder", "highflyer", "woman", 34, 23, "hwa", 1, "Fair Catch", "Springboard lariat", "Amateur gymnastics", 8),
    ("glen-harlan", "Glen Harlan", "Glen Harlan", "Ames, IA", "Gage's cousin, still territory", "tweener", "allrounder", "technician", "man", 27, 28, "hwa", 1, "Harlan Song", "Dropkick", "Country radio", 16),
    ("tina-peck", "Tina Peck", "Tina Peck", "Kansas City, MO", "Quiet knife from the independents", "heel", "technician", "technician", "woman", 25, 30, "hwa", 1, "Peck Order", "Dragon screw", "The independents", 18),
    ("billy-evers", "Billy Evers", "Billy Evers", "Omaha, NE", "Holly's brother, tag insurance", "face", "powerhouse", "powerhouse", "man", 22, 25, "hwa", 1, "Evers Driver", "Falling powerslam", "Amateur lifting", 9),
    ("nora-dale", "Nora Dale", "Nora Dale", "Council Bluffs, IA", "Walks like the cheap seats are kin", "face", "allrounder", "veteran", "woman", 29, 33, "hwa", 1, "Dale Hymn", "Snap mare into kick", "Theater", 20),

    # Lucha — 2 named. Add 13.
    ("jaguar-oro", "Luis Herrera", "Jaguar de Oro", "Mexico City", "Gold jaguar, honor first", "face", "highflyer", "lucha", "man", 46, 29, "lucha", 1, "Garra de Oro", "Asai moonsault", "Lucha lineage", 22),
    ("flor-negra", "Elena Vásquez", "Flor Negra", "Puebla", "Ruda who makes the building hiss", "heel", "allrounder", "lucha", "woman", 42, 27, "lucha", 1, "Flor Mortal", "Hurricanrana", "Family gym", 16),
    ("rayo-verde", "Diego Salinas", "Rayo Verde", "Guadalajara", "The green bolt", "face", "highflyer", "lucha", "man", 40, 26, "lucha", 1, "Rayo Press", "Tope suicida", "Lucha lineage", 14),
    ("luna-roja", "Carmen Ortiz", "Luna Roja", "León", "Mask, honor, velocity", "face", "highflyer", "lucha", "woman", 44, 25, "lucha", 1, "Luna Azul", "Moonsault", "Lucha lineage", 12),
    ("titan-nortes", "Héctor Peña", "Titán del Norte", "Monterrey", "Power under a mask", "tweener", "powerhouse", "monster", "man", 38, 32, "lucha", 1, "Titán Bomb", "Sitout powerbomb", "Amateur lifting", 18),
    ("corona-azul", "Sofia Delgado", "Corona Azul", "Tijuana", "The other sun's cousin", "face", "highflyer", "lucha", "woman", 41, 24, "lucha", 1, "Corona Press", "Springboard cutter", "Lucha lineage", 10),
    ("puma-blanco", "Andrés Ruiz", "Puma Blanco", "Ciudad Juárez", "White puma, rudo grin", "heel", "brawler", "lucha", "man", 36, 30, "lucha", 1, "Puma Claw", "Corner avalanche", "Family gym", 20),
    ("avispa", "Isabel Mora", "Avispa", "El Paso, TX", "The wasp, no wasted sting", "heel", "allrounder", "striker", "woman", 35, 26, "lucha", 1, "Aguijón", "Enzuigiri", "Kickboxing", 13),
    ("drago-del-sur", "Mateo Cruz Jr.", "Drago del Sur", "Mexico City", "Fire, honor, a little mean", "tweener", "allrounder", "lucha", "man", 39, 28, "lucha", 1, "Drago Driver", "Wheelbarrow cutter", "Lucha lineage", 17),
    ("estrella-valle", "Luz Marin", "Estrella del Valle", "Albuquerque, NM", "The valley star", "face", "highflyer", "highflyer", "woman", 33, 23, "lucha", 1, "Estrella Press", "450 splash", "Amateur gymnastics", 8),
    ("brujo-negro", "Ramón Ibarra", "Brujo Negro", "Oaxaca", "Occult rudo, all theater", "heel", "allrounder", "monster", "man", 37, 34, "lucha", 1, "Último Rito", "Wheelbarrow stunner", "Theater", 24),
    ("sirena-dorada", "Ana Beltrán", "Sirena Dorada", "Mazatlán", "Gold siren, técnicos nod", "face", "highflyer", "lucha", "woman", 34, 27, "lucha", 1, "Canto Dorado", "Asai moonsault", "Lucha lineage", 15),
    ("mascara-plata", "Javier Rios Sr. wait", "Máscara de Plata", "Guadalajara", "Silver mask, second-generation", "face", "technician", "lucha", "man", 32, 22, "lucha", 1, "Plata Lock", "Octopus stretch", "Lucha lineage", 6),

    # Nexus — 4 named. Add 19.
    ("emil-voss", "Emil Voss", "Emil Voss", "Minneapolis, MN", "Long matches, no squash", "face", "technician", "technician", "man", 52, 31, "nexus", 1, "Voss-gatame", "Exploder", "Amateur wrestling", 24),
    ("yuki-hara", "Yuki Hara", "Yuki Hara", "Osaka", "Junior heavyweight poetry", "tweener", "highflyer", "highflyer", "woman", 50, 27, "nexus", 1, "Hara-gatame", "PK kick", "Junior heavyweight dojo", 20),
    ("oskar-lind", "Oskar Lind", "Oskar Lind", "Stockholm", "Strong style without the hospital", "heel", "allrounder", "striker", "man", 48, 33, "nexus", 1, "Lind Kick", "Roundhouse", "Kickboxing", 22),
    ("amara-diallo", "Amara Diallo", "Amara Diallo", "Dakar", "Imported workrate", "face", "technician", "technician", "woman", 46, 28, "nexus", 1, "Diallo Bar", "Armbar takeover", "Amateur wrestling", 16),
    ("jun-park", "Jun Park", "Jun Park", "Seoul", "Cold workrate, no wasted motion", "tweener", "technician", "technician", "man", 47, 29, "nexus", 1, "Park Lock", "Bridging cradle", "Dojo", 18),
    ("sienna-croft", "Sienna Croft", "Sienna Croft", "Chicago, IL", "Act structure in the ring", "heel", "allrounder", "striker", "woman", 44, 30, "nexus", 1, "Croft Knife", "Quiet kick", "The independents", 19),
    ("paolo-ricci", "Paolo Ricci", "Paolo Ricci", "Bologna", "Chain wrestling, European", "face", "technician", "technician", "man", 43, 34, "nexus", 1, "Ricci Knot", "Northern lights", "Catch gym", 26),
    ("nora-ike", "Nora Ike", "Nora Ike", "Toronto", "Tag specialist, isolation means something", "face", "highflyer", "highflyer", "woman", 41, 26, "nexus", 1, "Ike Press", "Moonsault", "Amateur gymnastics", 12),
    ("cassian-bell", "Cassian Bell", "Cassian Bell", "Austin, TX", "Indie darling, national now", "tweener", "allrounder", "striker", "man", 49, 27, "nexus", 1, "Bell Curve", "Corkscrew senton", "The independents", 15),
    ("hana-sato", "Hana Sato", "Hana Sato", "Tokyo", "Junior heavy, women's division", "face", "highflyer", "highflyer", "woman", 45, 25, "nexus", 1, "Sato-gatame", "Shooting star", "Junior heavyweight dojo", 14),
    ("evan-quinn", "Evan Quinn", "Evan Quinn", "Minneapolis, MN", "Thea's brother, colder", "heel", "technician", "technician", "man", 40, 29, "nexus", 1, "Quinn Cross", "Figure four", "Amateur wrestling", 17),
    ("lydia-mar", "Lydia Mar", "Lydia Mar", "Montreal", "Technical, bilingual heat", "tweener", "technician", "technician", "woman", 42, 31, "nexus", 1, "Mar Lock", "Octopus stretch", "Catch club", 21),
    ("ryo-takeda", "Ryo Takeda", "Ryo Takeda", "Kobe", "Strong style, morning drills", "face", "allrounder", "striker", "man", 51, 32, "nexus", 1, "Takeda Kick", "PK kick", "Dojo", 23),
    ("ines-varga", "Inés Varga", "Inés Varga", "Madrid", "Velocity, no pyro", "face", "highflyer", "highflyer", "woman", 39, 24, "nexus", 1, "Varga Press", "450 splash", "Amateur gymnastics", 9),
    ("malik-osei", "Malik Osei", "Malik Osei", "Accra", "Power who learned the hold", "tweener", "powerhouse", "powerhouse", "man", 44, 30, "nexus", 1, "Osei Drop", "Release German", "Amateur lifting", 14),
    ("tessa-wren", "Tessa Wren", "Tessa Wren", "Portland, OR", "Workrate television, long matches", "heel", "allrounder", "striker", "woman", 43, 28, "nexus", 1, "Wren Cut", "Enzuigiri", "The independents", 16),
    ("henrik-ahl", "Henrik Ahl", "Henrik Ahl", "Malmö", "Broadway in twenty-five", "face", "technician", "veteran", "man", 46, 37, "nexus", 1, "Ahl Breaker", "Exploder", "Catch gym", 30),
    ("gwen-mori", "Gwen Mori", "Gwen Mori", "Osaka", "Kaito's cousin, junior heavy", "face", "highflyer", "highflyer", "woman", 48, 26, "nexus", 1, "Mori Press", "Asai moonsault", "Junior heavyweight dojo", 15),
    ("idris-bane", "Idris Bane", "Idris Bane", "London", "Heel workrate, bury a botch", "heel", "brawler", "brawler", "man", 41, 33, "nexus", 1, "Bane Street", "Barbed lariat", "The independents", 20),

    # AAW — 4 named. Add 19.
    ("jett-harper", "Jett Harper", "Jett Harper", "Las Vegas, NV", "Camera-ready, a real dropkick", "face", "allrounder", "striker", "man", 58, 28, "aaw", 1, "Harper Lights", "Springboard lariat", "The independents", 16),
    ("vanessa-gold", "Vanessa Gold", "Vanessa Gold", "Miami, FL", "National television, practiced smile", "face", "allrounder", "technician", "woman", 62, 29, "aaw", 1, "Goldfall", "Corkscrew senton", "Pageants / television", 14),
    ("boomer-tate", "Boomer Tate", "Boomer Tate", "Tulsa, OK", "Football hire who learned the hold", "heel", "powerhouse", "powerhouse", "man", 60, 32, "aaw", 1, "Tate Crash", "Spear", "College football", 10),
    ("kiki-lane", "Kiki Lane", "Kiki Lane", "Columbus, OH", "Pretty Lane's sister, better worker", "tweener", "highflyer", "highflyer", "woman", 48, 24, "aaw", 1, "Lane Change", "Moonsault", "Modeling", 8),
    ("dax-monroe", "Dax Monroe", "Dax Monroe", "Phoenix, AZ", "Promo packages, then a fight", "heel", "brawler", "brawler", "man", 54, 30, "aaw", 1, "Monroe Doctrine", "Streetlight", "The independents", 18),
    ("storm-ellis", "Storm Ellis", "Storm Ellis", "Denver, CO", "Women's television, protects the segment", "face", "allrounder", "striker", "woman", 56, 27, "aaw", 1, "Ellis Storm", "Enzuigiri", "Kickboxing", 15),
    ("canon-blake", "Canon Blake", "Canon Blake", "Dallas, TX", "Stars, heat, the people at home", "face", "allrounder", "technician", "man", 64, 31, "aaw", 1, "Blake Out", "Fancy clothesline", "National television", 20),
    ("ruby-vane", "Ruby Vane", "Ruby Vane", "Albuquerque, NM", "Dust-bowl lucha, national now", "face", "highflyer", "highflyer", "woman", 50, 26, "aaw", 1, "Ruby Press", "Tope con giro", "Unmasked lucha", 14),
    ("tito-marquez", "Tito Marquez", "Tito Marquez", "San Antonio, TX", "Aisle heat, never quiet", "heel", "brawler", "brawler", "man", 52, 29, "aaw", 1, "Marquez Cut", "Forearm storm", "The independents", 17),
    ("gina-vale", "Gina Vale", "Gina Vale", "Detroit, MI", "Mara's cousin, camera-ready", "heel", "allrounder", "striker", "woman", 46, 25, "aaw", 1, "Vale Storm", "Roundhouse", "Kickboxing", 11),
    ("wreck-colton", "Colton Wreck", "Wreck Colton", "Houston, TX", "The wrecking ball they hired", "heel", "powerhouse", "monster", "man", 57, 33, "aaw", 1, "Wrecking Ball", "Chokeslam tease", "Amateur lifting", 16),
    ("amber-cross", "Amber Cross", "Amber Cross", "Oakland, CA", "Nia's cousin, national grin", "face", "brawler", "brawler", "woman", 49, 27, "aaw", 1, "Crossfire", "Elbow barrage", "The independents", 13),
    ("sly-donovan", "Sly Donovan", "Sly Donovan", "Chicago, IL", "The grin before the pyro", "heel", "allrounder", "veteran", "man", 55, 35, "aaw", 1, "Sly Finish", "Thumb to the eye", "Territory heel", 26),
    ("pixie-nash", "Pixie Nash", "Pixie Nash", "Des Moines, IA", "Hammer's kid sister, all flash", "face", "highflyer", "highflyer", "woman", 44, 23, "aaw", 1, "Pixie Dust", "450 splash", "Amateur gymnastics", 7),
    ("duke-ashford", "Duke Ashford", "Duke Ashford", "Atlanta, GA", "Glenn's nephew, practiced heat", "heel", "allrounder", "technician", "man", 59, 26, "aaw", 1, "Ashford Appointment", "Delayed vertical", "National television", 9),
    ("lana-holt", "Lana Holt", "Lana Holt", "Nashville, TN", "Writes television with her boots on", "tweener", "allrounder", "striker", "woman", 53, 28, "aaw", 1, "Holt Line", "Springboard lariat", "The independents", 14),
    ("mason-pope", "Mason Pope", "Mason Pope", "Charlotte, NC", "Sports entertainment, live crowd", "face", "powerhouse", "powerhouse", "man", 51, 30, "aaw", 1, "Pope Drop", "Jackhammer tease", "College football", 12),
    ("taryn-vale", "Taryn Vale", "Taryn Vale", "Detroit, MI", "Precision violence, national", "heel", "allrounder", "striker", "woman", 47, 26, "aaw", 1, "Taryn Kick", "Roundhouse", "Kickboxing", 12),
    ("wesley-cross", "Wesley Cross", "Wes Cross", "Oakland, CA", "West-coast brawler gone national", "tweener", "brawler", "brawler", "man", 45, 28, "aaw", 1, "Crossroads II", "Lariat", "The independents", 15),

    # WWA — 4 named. Add 26.
    ("atlas-kane", "Atlas Kane", "Atlas Kane", "Chicago, IL", "The machine's mountain", "heel", "powerhouse", "monster", "man", 78, 34, "wwa", 1, "Atlas Drop", "Chokeslam", "Amateur lifting", 22),
    ("seraphine-quinn", "Seraphine Quinn", "Seraphine Quinn", "Paris", "World feed, unblinking", "face", "allrounder", "technician", "woman", 76, 30, "wwa", 1, "Seraph Fall", "Moonsault", "The independents", 18),
    ("hugo-brandt", "Hugo Brandt", "Hugo Brandt", "Berlin", "European television, long matches", "tweener", "technician", "technician", "man", 72, 33, "wwa", 1, "Brandt Breaker", "Exploder", "Catch gym", 26),
    ("mei-lin", "Mei Lin", "Mei Lin", "Shanghai", "International television, translates", "face", "highflyer", "highflyer", "woman", 70, 27, "wwa", 1, "Lin Press", "Shooting star", "Junior heavyweight dojo", 16),
    ("viktor-volk", "Viktor Volk", "Viktor Volk", "Brooklyn, NY", "The other wrecking crew", "heel", "powerhouse", "monster", "man", 68, 32, "wwa", 1, "Volkova III", "Release German", "Amateur lifting", 20),
    ("odessa-crane", "Odessa Crane", "Odessa Crane", "London", "Corporate heat, walks whoever's pushed", "heel", "technician", "striker", "woman", 74, 29, "wwa", 1, "Crane Cross", "Octopus stretch", "Amateur wrestling", 17),
    ("king-solomon", "Solomon King", "King Solomon", "Atlanta, GA", "The name, the city, the world", "face", "allrounder", "technician", "man", 80, 36, "wwa", 1, "King's Ransom", "Fancy clothesline", "National television", 28),
    ("isabella-march", "Isabella March", "Isabella March", "Rome", "Main-event garnish who can go", "face", "allrounder", "highflyer", "woman", 71, 28, "wwa", 1, "March Press", "Asai moonsault", "Amateur gymnastics", 14),
    ("takeo-mori", "Takeo Mori", "Takeo Mori", "Osaka", "Kaito's older brother, strong style", "tweener", "allrounder", "striker", "man", 69, 31, "wwa", 1, "Mori Kick", "PK kick", "Junior heavyweight dojo", 22),
    ("nina-sane", "Nina Sane", "Nina Sane", "Chicago, IL", "Ivy's sister, global now", "heel", "technician", "technician", "woman", 66, 27, "wwa", 1, "Sane Cross", "Exploder", "Dojo", 15),
    ("ramon-delgado", "Ramón Delgado", "Rayo Delgado", "Mexico City", "Mask off, world feed on", "face", "highflyer", "lucha", "man", 73, 30, "wwa", 1, "Delgado Azul", "Tope con giro", "Lucha lineage", 21),
    ("freya-lind", "Freya Lind", "Freya Lind", "Oslo", "Cold workrate, stadium count", "tweener", "technician", "striker", "woman", 67, 29, "wwa", 1, "Lind Storm", "PK kick", "Kickboxing", 18),
    ("cyrus-greer", "Cyrus Greer", "Cyrus Greer", "Los Angeles, CA", "Corporate heat in boots", "heel", "brawler", "veteran", "man", 75, 38, "wwa", 1, "Greer Deal", "Streetlight", "National television", 30),
    ("amina-hassan", "Amina Hassan", "Amina Hassan", "Cairo", "International television, honor", "face", "allrounder", "technician", "woman", 65, 26, "wwa", 1, "Hassan Lock", "Armbar", "Amateur wrestling", 12),
    ("juno-ash", "Juno Ash", "Juno Ash", "Atlanta, GA", "Celeste's cousin, the machine", "face", "allrounder", "technician", "woman", 72, 27, "wwa", 1, "Ashlight", "Springboard lariat", "Pageants / television", 13),
    ("leo-varga", "Leo Varga", "Leo Varga", "Buenos Aires", "Velocity on a world card", "face", "highflyer", "highflyer", "man", 64, 25, "wwa", 1, "Varga Cutter", "Springboard cutter", "The independents", 11),
    ("catalina-rios", "Catalina Rios", "Catalina Rios", "Guadalajara", "El Sol's cousin, world feed", "face", "highflyer", "lucha", "woman", 69, 26, "wwa", 1, "Rios Azul", "Asai moonsault", "Lucha lineage", 14),
    ("griffin-hale", "Griffin Hale", "Griffin Hale", "Boston, MA", "Sports entertainment, live crowd", "tweener", "allrounder", "technician", "man", 71, 32, "wwa", 1, "Hale Mary", "Delayed vertical", "College football", 16),
    ("yuna-sato", "Yuna Sato", "Yuna Sato", "Tokyo", "Junior heavy, women's world", "tweener", "highflyer", "highflyer", "woman", 68, 24, "wwa", 1, "Sato Storm", "450 splash", "Junior heavyweight dojo", 12),
    ("dorian-flint", "Dorian Flint", "Dorian Flint", "Manchester", "The appointment, worldwide", "heel", "technician", "veteran", "man", 77, 37, "wwa", 1, "Flintlock", "Figure four", "The territories", 32),
    ("elena-kane", "Elena Kane", "Elena Kane", "Chicago, IL", "Velvet knife, world title picture", "heel", "technician", "striker", "woman", 74, 31, "wwa", 1, "Kane's World", "Octopus stretch", "Amateur wrestling", 22),
    ("cassian-ortiz", "Cassian Ortiz", "Cass Ortiz", "Miami, FL", "Unmasked, still flying, bigger building", "face", "highflyer", "lucha", "man", 63, 28, "wwa", 1, "Ortiz Press", "Tope", "Family gym", 15),
    ("noor-alavi", "Noor Alavi", "Noor Alavi", "Tehran", "Honor, hold, world feed", "face", "technician", "technician", "woman", 62, 27, "wwa", 1, "Alavi Bar", "Bridging cradle", "Amateur wrestling", 14),
    ("bram-keene", "Bram Keene", "Bram Keene", "Cardiff", "Old territory leftover, still over", "tweener", "brawler", "veteran", "man", 66, 40, "wwa", 1, "Keene End", "Lariat", "The territories", 44),
    ("odette-voss", "Odette Voss", "Odette Voss", "Paris", "Imported wrecking, practiced smile", "heel", "powerhouse", "monster", "woman", 70, 30, "wwa", 1, "Voss World", "Release German", "Amateur lifting", 16),
    ("nolan-croft", "Nolan Croft", "Nolan Croft", "Sydney", "World champion language", "face", "allrounder", "technician", "man", 79, 35, "wwa", 1, "Croft World", "Circuit cutter", "National television", 27),
]

FA = [
    ("shane-vickers", "Shane Vickers", "Shane Vickers", "Indianapolis, IN", "Between offices, still going", "tweener", "allrounder", "technician", "man", 38, 31, "", 0, "Vickers Knot", "Suplex chain", "The independents", 22),
    ("lola-brent", "Lola Brent", "Lola Brent", "Memphis, TN", "Handshake only, on purpose", "face", "highflyer", "highflyer", "woman", 34, 26, "", 0, "Brent Press", "Moonsault", "The independents", 12),
    ("hiro-nishi", "Hiro Nishi", "Hiro Nishi", "Fukuoka", "Visa, junior heavy, open market", "face", "technician", "highflyer", "man", 46, 28, "", 0, "Nishi-gatame", "PK kick", "Junior heavyweight dojo", 18),
    ("gwen-hart", "Gwen Hart", "Gwen Hart", "Tulsa, OK", "Released, not retired", "heel", "brawler", "brawler", "woman", 32, 29, "", 0, "Hart Break", "Elbow smash", "The independents", 16),
    ("omar-farid", "Omar Farid", "Omar Farid", "Detroit, MI", "Power, no exclusive", "tweener", "powerhouse", "powerhouse", "man", 36, 27, "", 0, "Farid Drop", "Fallaway slam", "Amateur lifting", 11),
    ("becks-mallory", "Becks Mallory", "Becks Mallory", "Halifax, NS", "Atlantic leftover", "face", "technician", "technician", "woman", 28, 30, "", 0, "Mallory Bar", "Armbar", "Catch gym", 19),
    ("tito-salas", "Tito Salas", "Tito Salas", "El Paso, TX", "Unmasked, between buildings", "face", "highflyer", "lucha", "man", 30, 25, "", 0, "Salas Press", "Tope", "Family gym", 10),
    ("june-rivers", "June Rivers", "June Rivers", "Little Rock, AR", "Green athlete, real jumper", "face", "highflyer", "highflyer", "woman", 16, 21, "", 0, "River Press", "Springboard", "Amateur gymnastics", 4),
    ("carl-hobbs", "Carl Hobbs", "Carl Hobbs", "Birmingham, AL", "Southern engine, open handshake", "heel", "brawler", "brawler", "man", 26, 34, "", 0, "Hobbs End", "Drink ticket", "Bar circuit", 24),
    ("nita-cho", "Nita Cho", "Nita Cho", "Vancouver", "Workrate, no office", "tweener", "technician", "technician", "woman", 40, 27, "", 0, "Cho Lock", "Octopus", "Amateur wrestling", 15),
    ("dex-harlan", "Dex Harlan", "Dex Harlan", "Nashville, TN", "Gage's other cousin, unsigned", "face", "allrounder", "technician", "man", 22, 24, "", 0, "Dex Song", "Dropkick", "Country radio", 8),
    ("pilar-vega", "Pilar Vega", "Pilar Vega", "San Jose, CA", "West-coast flash, between dates", "face", "highflyer", "highflyer", "woman", 24, 23, "", 0, "Vega Press", "Asai moonsault", "Cheer tumbling", 7),
    ("mack-donnelly", "Mack Donnelly", "Mack Donnelly", "Boston, MA", "Released from a written", "heel", "powerhouse", "powerhouse", "man", 44, 32, "", 0, "Donnelly Bomb", "Powerslam", "College football", 14),
    ("rhea-quinn", "Rhea Quinn", "Rhea Quinn", "Minneapolis, MN", "Thea-adjacent, unsigned", "tweener", "allrounder", "striker", "woman", 33, 26, "", 0, "Rhea Kick", "Roundhouse", "Amateur wrestling", 12),
    ("vito-palmer", "Vito Palmer", "Vito Palmer", "Newark, NJ", "Old handshake, still answers", "heel", "brawler", "veteran", "man", 29, 39, "", 0, "Palmer Last", "Forearm storm", "House-show hand", 36),
    ("aya-mori", "Aya Mori", "Aya Mori", "Osaka", "Dojo graduate, no office yet", "face", "highflyer", "highflyer", "woman", 18, 22, "", 0, "Aya-gatame", "PK kick", "Junior heavyweight dojo", 5),
    ("len-briggs", "Len Briggs", "Len Briggs", "Gary, IN", "Enhancement who got over anyway", "face", "allrounder", "brawler", "man", 20, 28, "", 0, "Briggs Finish", "Lariat", "Warehouse circuit", 14),
    ("suki-park", "Suki Park", "Suki Park", "Los Angeles, CA", "Black-box leftover", "heel", "technician", "striker", "woman", 27, 25, "", 0, "Park Knife", "Enzuigiri", "Kickboxing", 9),
    ("floyd-keene", "Floyd Keene", "Floyd Keene", "Toledo, OH", "Doc let him go. He still trains.", "tweener", "technician", "technician", "man", 14, 23, "", 0, "Keene Bar", "Wristlock", "Catch gym", 6),
    ("mira-solis", "Mira Solis", "Mira Solis", "Tucson, AZ", "Lucha-trained, open market", "face", "highflyer", "lucha", "woman", 31, 24, "", 0, "Solis Azul", "Hurricanrana", "Lucha lineage", 11),
]

LEGENDS = [
    ("smoked-joe", "Joe Harlan", "Smoked Joe", "Des Moines, IA", "The territory still chants him", "face", "brawler", "veteran", "man", 72, 61, "", 0, "Smokehouse", "Forearm storm", "The territories", 78),
    ("anita-crowe", "Anita Crowe", "Anita Crowe", "Toledo, OH", "Doc's sister. The hold is a family.", "tweener", "technician", "veteran", "woman", 58, 59, "", 0, "Crowe Knot", "Figure four", "Catch-as-catch-can", 72),
    ("el-terremoto", "Miguel Rios", "El Terremoto", "Mexico City", "The earthquake. Mask still on.", "face", "highflyer", "lucha", "man", 80, 57, "", 0, "Terremoto", "Tope con giro", "Lucha lineage", 70),
    ("wes-million", "Wes Ashford", "Million Dollar Wes", "Atlanta, GA", "Glenn's brother. The grin printed money.", "heel", "allrounder", "veteran", "man", 84, 54, "", 0, "Million Drop", "Delayed vertical", "National television", 64),
    ("mako-sato", "Mako Sato", "Mako Sato", "Tokyo", "Junior heavyweight poetry, first edition", "face", "highflyer", "highflyer", "woman", 76, 52, "", 0, "Mako-gatame", "Shooting star", "Junior heavyweight dojo", 60),
    ("deacon-bell", "Deacon Bell", "Deacon Bell", "Memphis, TN", "Southern storm, still walks slow", "face", "brawler", "veteran", "man", 64, 63, "", 0, "Last Hymn", "Anchor drop", "The territories", 82),
    ("tommy-chair", "Tommy Rourke", "Chair Rourke", "Pittsburgh, PA", "He brought the furniture. They still talk about it.", "heel", "brawler", "veteran", "man", 70, 60, "", 0, "Folding Chair", "Streetlight", "Warehouse circuit", 74),
    ("magda-volk", "Magda Volk", "Magda Volk", "Brooklyn, NY", "The wrecking crew's mother", "heel", "powerhouse", "monster", "woman", 68, 56, "", 0, "Volkova Prime", "Release German", "Amateur lifting", 58),
    ("titus-silver", "Titus Silver", "Silverback Titus", "Oakland, CA", "Power, honor, a little mean", "face", "powerhouse", "powerhouse", "man", 74, 58, "", 0, "Silverback", "Chokeslam", "Amateur lifting", 66),
    ("nicky-paper", "Nicky Vale", "Paper Champ Nicky", "New Orleans, LA", "He held a belt. The paper still says so.", "heel", "allrounder", "veteran", "man", 62, 55, "", 0, "Paper Finish", "Thumb to the eye", "Territory heel", 62),
    ("queenie-dunn", "Queenie Dunn", "Queenie Dunn", "Dayton, OH", "Riley's aunt. Too fast, then.", "face", "highflyer", "veteran", "woman", 50, 54, "", 0, "Queen Press", "Moonsault", "Amateur gymnastics", 56),
    ("goldie-march", "Goldie March", "Lady Gold", "Manhattan, NY", "Main-event garnish who became the event", "face", "allrounder", "veteran", "woman", 78, 52, "", 0, "Gold Standard", "Springboard lariat", "Pageants / television", 54),
]


def ts_stats(st: dict) -> str:
    return (
        "{ power: %d, technical: %d, aerial: %d, charisma: %d, stamina: %d, psychology: %d, toughness: %d }"
        % (st["power"], st["technical"], st["aerial"], st["charisma"], st["stamina"], st["psychology"], st["toughness"])
    )


def emit_seed(row, legend=False) -> str:
    (i, name, ring, town, gimmick, align, style, look, gender, pop, age, promo, excl, finish, sig, bg, exp) = row
    st = stats_for(style, pop, age, legend=legend)
    hue = hue_of(i)
    excl_s = "true" if excl else "false"
    lines = [
        "  {",
        f'    id: "{i}",',
        f'    name: "{name}",',
        f'    ringName: "{ring}",',
        f'    hometown: "{town}",',
        f'    gimmick: "{gimmick}",',
        f'    alignment: "{align}",',
        f'    style: "{style}",',
        f'    lookId: "{look}",',
        f"    hue: {hue},",
        f"    stats: {ts_stats(st)},",
        f"    popularity: {pop},",
        f"    age: {age},",
        f"    experience: {exp},",
        f'    finisher: "{finish}",',
        f'    signature: "{sig}",',
        f'    promotionId: "{promo}",',
        f"    exclusive: {excl_s},",
        f'    gender: "{gender}",',
        f'    background: "{bg}",',
    ]
    if legend:
        lines.append("    legend: true,")
    lines.append("  },")
    return "\n".join(lines)


def check():
    ids = []
    for bag, legend in ((SIGNED, False), (FA, False), (LEGENDS, True)):
        for row in bag:
            ids.append(row[0])
            name = row[2]
            if name in ("Briggs", "Keene", "Rhodes", "Voss", "Hart", "Loomis", "Moon") or " " not in name and len(name) < 8:
                if row[0] not in ("avispa",):
                    pass
    assert len(ids) == len(set(ids)), [i for i in ids if ids.count(i) > 1]
    from collections import Counter
    c = Counter(r[11] for r in SIGNED)
    print("signed", len(SIGNED), dict(c))
    print("women signed", sum(1 for r in SIGNED if r[8] == "woman"))
    print("fa", len(FA), "legends", len(LEGENDS))
    # mascara-plata name has a joke leftover
    for r in SIGNED:
        if "wait" in r[1]:
            print("BAD NAME", r)


check()

header = '''import type { Gender, LookId, PromotionSize, RosterSeed } from "./data";
import type { Alignment, Stats, Style } from "./types";

export type WorldSeed = RosterSeed & { legend?: boolean };

/** Bookable depth so a company can put on a card without repeating people. */
export const ROSTER_MIN: Record<PromotionSize, number> = {
  school: 12,
  indie: 16,
  regional: 24,
  national: 32,
  global: 42,
};

export const WOMEN_MIN: Record<PromotionSize, number> = {
  school: 4,
  indie: 5,
  regional: 7,
  national: 10,
  global: 12,
};

'''

# Fix mascara-plata legal name
SIGNED = [tuple("Javier Plata" if r[0] == "mascara-plata" and i == 1 else v for i, v in enumerate(r)) for r in SIGNED]

parts = [header]
parts.append("export const WORLD_SEEDS: WorldSeed[] = [\n")
parts.append("\n".join(emit_seed(r) for r in SIGNED))
parts.append("\n];\n\n")
parts.append("export const FA_SEEDS: WorldSeed[] = [\n")
parts.append("\n".join(emit_seed(r) for r in FA))
parts.append("\n];\n\n")
parts.append("export const LEGEND_SEEDS: WorldSeed[] = [\n")
parts.append("\n".join(emit_seed(r, legend=True) for r in LEGENDS))
parts.append("\n];\n\n")
parts.append("export const ALL_WORLD_SEEDS: WorldSeed[] = [...WORLD_SEEDS, ...FA_SEEDS, ...LEGEND_SEEDS];\n")
parts.append("\nexport function worldWomenIds() {\n  return new Set(ALL_WORLD_SEEDS.filter((s) => s.gender === \"woman\").map((s) => s.id));\n}\n")

out = Path("/workspace/src/lib/game/world-roster.ts")
out.write_text("".join(parts))
print("wrote", out, "lines", len(out.read_text().splitlines()))
print("ids", len(SIGNED) + len(FA) + len(LEGENDS))
