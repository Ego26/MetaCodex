// Erzeugt Data/Catalog.lua aus den DB2-Tabellen des laufenden Spielstands.
//
//     node tools/build-catalog.js <Pfad zum AddOn-Ordner> [Build]
//
// Quelle ist wago.tools: dieselben Tabellen, die der Client selbst benutzt,
// als CSV und ohne Anmeldung. Damit stehen im Katalog echte Item-IDs des
// aktuellen Patches - kein Abschreiben aus einem Guide, kein Raten.
//
// Ausdruecklich NICHT hier drin: welche Spezialisierung was nehmen soll.
// Der Katalog sagt, was es gibt und was es tut. Was davon gut ist, ist eine
// andere Frage und kommt aus einer anderen Quelle (siehe docs/01).

const fs = require('fs');
const path = require('path');
const https = require('https');
const { worthRetrying, waitSeconds } = require('./lib/http-retry');

const BASE = process.argv[2];
if (!BASE) {
  console.error('Aufruf: node tools/build-catalog.js <Pfad zum AddOn-Ordner> [Build]');
  process.exit(1);
}

// ----------------------------------------------------------------- Abruf

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Ein Versuch, ohne Geduld. */
function fetchOnce(url) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'MetaCodex-build-catalog' } }, (res) => {
      if (res.statusCode !== 200) {
        res.resume();
        const err = new Error(url + ' -> HTTP ' + res.statusCode);
        err.status = res.statusCode;
        return reject(err);
      }
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (c) => (body += c));
      res.on('end', () => resolve(body));
    }).on('error', reject);
  });
}

/**
 * Dieselbe Frage, bis zu viermal.
 *
 * Die Spieldaten kommen von einem freien Dienst, und ein freier Dienst
 * hat schlechte Minuten: in der Nacht auf den 26.09. antwortete
 * SpellEffect mit HTTP 504, und damit fiel der ganze Katalog aus - samt
 * der Wertekarte, ohne die Handwerksstuecke im Tooltip wieder
 * "Zufallswert 1" zeigen. Ein Torfehler ist kein Grund, eine Nacht zu
 * verlieren, also fragen wir noch einmal, mit wachsender Pause. Ein 404
 * wird nicht wiederholt: der bleibt einer.
 */
// Die Geduld steht in lib/http-retry und nicht hier.
//
// Hier stand eine eigene: vier Versuche mit 10, 20 und 30 Sekunden,
// zusammen eine Minute. In der Nacht zum 13. Oktober antwortete
// wago.tools dreimal mit HTTP 503, der Katalog gab nach genau dieser
// Minute auf - und die gemeinsame Regel, die fuer diesen Fall
// geschrieben wurde, haette 4,4 Minuten gewartet. Zwei Geduldsproben
// fuer dasselbe Problem sind eine zu viel.
const VERSUCHE = 5;

async function get(url) {
  let last;
  for (let i = 0; i < VERSUCHE; i += 1) {
    try {
      return await fetchOnce(url);
    } catch (err) {
      last = err;
      // worthRetrying liest err.statusCode; hier heisst das Feld
      // err.status, also wird beides mitgegeben.
      if (!worthRetrying({ statusCode: err.status || err.statusCode })
        || i === VERSUCHE - 1) break;
      const warte = waitSeconds(i);
      console.log('  Noch einmal (' + (i + 2) + '/' + VERSUCHE + ') in ' + warte + 's: ' + err.message);
      await sleep(warte * 1000);
    }
  }
  throw last;
}

// Ein CSV-Leser statt einer Abhaengigkeit: die Dateien sind gut erzogen,
// gebraucht wird nur Anfuehrungszeichen und verdoppeltes Anfuehrungszeichen.
function parseCSV(text) {
  const rows = [];
  let row = [], cur = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"') {
        if (text[i + 1] === '"') { cur += '"'; i++; } else quoted = false;
      } else cur += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n') { row.push(cur); cur = ''; rows.push(row); row = []; }
    else if (c !== '\r') cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  const head = rows.shift();
  return rows.filter((r) => r.length > 1)
    .map((r) => Object.fromEntries(head.map((h, i) => [h, r[i]])));
}

// ------------------------------------------------------------- Kennwerte

// ITEM_MOD_*, so wie SpellItemEnchantment.EffectArg sie fuehrt. Nur die,
// die auf einem Einkaufszettel vorkommen koennen.
const MOD = {
  3: 'agi', 4: 'str', 5: 'int', 7: 'sta',
  32: 'crit', 36: 'haste', 40: 'vers', 49: 'mastery',
  61: 'speed', 62: 'leech', 63: 'avoid',
  71: 'primary', 72: 'primary', 73: 'primary', 74: 'primary',
};

const EFFECT_STAT = '5';   // ITEM_ENCHANTMENT_TYPE_STAT
const EFFECT_SPELL = '3';  // ITEM_ENCHANTMENT_TYPE_EQUIP_SPELL

// Die Handwerksstufe steckt im Namen als Symbol-Markup. Sie gehoert nicht
// in den Katalog, aber sie sagt, welche Zeile die staerkste ist.
const stripTier = (s) => s.replace(/\s*\|A:[^|]*\|a/g, '').trim();
const tierOf = (s) => { const m = s.match(/Tier(\d)/); return m ? Number(m[1]) : 0; };

function describe(ench) {
  if (!ench) return { stat: 'unknown', power: 0 };
  for (let i = 0; i < 3; i++) {
    if (ench['Effect_' + i] === EFFECT_STAT) {
      const stat = MOD[ench['EffectArg_' + i]];
      if (stat && stat !== 'sta') {
        return { stat, power: Number(ench['EffectScalingPoints_' + i]) || 0 };
      }
    }
  }
  for (let i = 0; i < 3; i++) {
    if (ench['Effect_' + i] === EFFECT_SPELL) return { stat: 'proc', power: 0 };
  }
  return { stat: 'unknown', power: 0 };
}

// --------------------------------------------------------------- Ausgabe

function luaString(s) {
  return '"' + String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"') + '"';
}

function emitEnchants(groups) {
  const lines = [];
  for (const slot of Object.keys(groups)) {
    const list = groups[slot];
    if (!list.length) continue;
    lines.push(`    ${slot} = {`);
    for (const e of list) {
      const alt = e.alt ? `, alt = ${e.alt}` : '';
      const power = e.power ? `, power = ${e.power.toFixed(3)}` : '';
      lines.push(`      { id = ${e.id}${alt}, stat = ${luaString(e.stat)}${power}, name = ${luaString(e.name)} },`);
    }
    lines.push('    },');
  }
  return lines.join('\n');
}

// ------------------------------------------------------------------ Lauf

(async () => {
  let build = process.argv[3];
  if (!build) {
    const builds = JSON.parse(await get('https://wago.tools/api/builds'));
    build = builds.wow[0].version;
  }
  console.log('Build:', build);

  const db2 = async (table, filter, extra) => {
    let url = `https://wago.tools/db2/${table}/csv?build=${build}`;
    if (filter) {
      for (const [k, v] of Object.entries(filter)) {
        url += `&filter%5B${encodeURIComponent(k)}%5D=${encodeURIComponent(v)}`;
      }
    }
    if (extra) url += '&' + extra;
    return parseCSV(await get(url));
  };

  // Die aktuelle Erweiterung ist die hoechste, die in ItemSparse vorkommt.
  // Fest verdrahtet waere sie beim naechsten Addon falsch.
  const probe = await db2('ItemSparse', { Display_lang: 'Enchant Ring' });
  const expansion = Math.max(...probe.map((r) => Number(r.ExpansionID) || 0));
  console.log('Erweiterung:', expansion);

  const [items, gemProps, sieRows, itemEffects, itemLinks, spellEffects, itemClasses,
    chrSpecs, chrClasses, journalItems, journalEncounters, journalInstances, itemSets,
    maps, journalTiers, tierXInstance,
    craftingQuality, qualityAtlasSets, atlasElements,
    craftQualities, craftingData, levelDeltas,
    trackRows, statBonusRows, effectBonusRows, traitDefs, pvpTalents, spellNames,
    traitNodes, traitNodeXEntry, traitEntries, traitLoadouts, subTreesEN, subTreesDE,
    itemXBonusTree, bonusTreeNodes, trackRanks]
    = await Promise.all([
      db2('ItemSparse', { ExpansionID: String(expansion) }),
      db2('GemProperties'),
      db2('SpellItemEnchantment'),
      db2('ItemEffect'),
      db2('ItemXItemEffect'),
      db2('SpellEffect'),
      db2('Item'),
      db2('ChrSpecialization'),
      db2('ChrClasses'),
      db2('JournalEncounterItem'),
      db2('JournalEncounter'),
      db2('JournalInstance'),
      db2('ItemSet'),
      // Wozu die Karten? Um zu wissen, ob eine Instanz ein Dungeon oder
      // ein Schlachtzug ist.
      //
      // Das Journal sagt es nicht: JournalInstance fuehrt Namen, Bilder
      // und ein Flag, das beides mischt - "Scarlet Halls" (Dungeon) und
      // "Dragon Soul" (Schlachtzug) tragen dieselbe Null. Die Karte
      // dahinter sagt es dagegen klar: Map.InstanceType ist 1 fuer eine
      // Gruppeninstanz und 2 fuer einen Schlachtzug.
      //
      // Gebraucht wird das im Fundort-Waehler: ohne diese Auskunft stand
      // "Die Zeitgebundene Grotte" unter "Sonstiges", obwohl sie ein
      // Schlachtzug ist.
      db2('Map'),
      // Und wozu die Journal-Abschnitte? Um "aktuell" nicht zu raten.
      //
      // Das Journal ordnet jede Instanz einem Abschnitt zu: einer je
      // Erweiterung, dazu "Current Season" fuer den laufenden
      // Schluesselstein-Pool. Was dort nicht steht, ist alter Inhalt -
      // die Feuerlande zum Beispiel, die letzte Woche als Zeitwanderung
      // liefen und deren Beute deshalb wirklich gemessen wurde.
      db2('JournalTier'),
      db2('JournalTierXInstance'),
      // Die Handwerksstufe, wie das Spiel sie fuehrt.
      //
      // Geraten haben wir sie vorher: gezaehlt, wie viele Stufen
      // derselben Ware darunter liegen. Das ging schief, sobald die
      // Gegenstands-IDs nicht in der Reihenfolge der Stufen vergeben
      // sind - und es ging ganz schief, als die Skala sich aenderte.
      // In dieser Erweiterung hat eine Ware ZWEI Stufen, nicht drei,
      // und ihre Zeichen heissen anders als die alten Sterne.
      //
      // Item.CraftingQualityID zeigt auf CraftingQuality: dort stehen
      // die Stufe und die Nummer des Zeichensatzes. Welche Zeichen das
      // sind, sagt CraftingQualityAtlasSet, und wie sie heissen,
      // UiTextureAtlasElement.
      db2('CraftingQuality'),
      db2('CraftingQualityAtlasSet'),
      db2('UiTextureAtlasElement'),
      // Was Berufe herstellen. NICHT ueber den Gegenstand selbst:
      // ItemSparse fuehrt fuer ein Handwerksstueck weder eine
      // Qualitaetsstufe noch einen Beruf - beides kommt erst beim
      // Herstellen ueber Bonus-IDs dazu. Wer am Gegenstand fragt,
      // bekommt 1188 Treffer, von denen KEIN EINZIGER in den
      // Ausruestungsdaten vorkommt; genau so stand der Abschnitt
      // "Handwerk" leer da, obwohl die Besten Handwerk tragen.
      db2('CraftingDataItemQuality'),
      db2('CraftingData'),
      db2('ItemBonusListLevelDelta'),
      // Typ 34 ist der Aufwertungspfad: Value_0 der Pfad, Value_1 sein
      // Name als SharedString. Die Liste, an der die Zeile haengt, ist
      // die Bonus-ID, die man an einen Link haengt.
      db2('ItemBonus', { Type: '34' }),
      // Typ 25 ist die Wertevergabe: je Zeile ein Wert, Value_0 seine
      // Nummer. Ein Handwerksstueck traegt seine Zweitwerte NUR so -
      // am Gegenstand selbst stehen "Zufallswert 1" und "Zufallswert 2".
      db2('ItemBonus', { Type: '25' }),
      // Typ 23 haengt eine Wirkung an: Value_0 ist die ItemEffect-ID.
      // Darunter sind die Verzierungen, aber nicht nur sie.
      db2('ItemBonus', { Type: '23' }),
      // Fuer die Namenskarte der Talente: murlok nennt Talente beim
      // englischen Namen, das Addon braucht die Zauber-ID. SpellName ist
      // gross, aber einmal am Tag ist das egal.
      db2('TraitDefinition'),
      db2('PvpTalent'),
      db2('SpellName'),
      // Die Talentbaeume selbst: fuer den Decoder der Importstrings und
      // fuer die Held-Baeume. Einmal englisch, einmal deutsch - der
      // Client kann einen fremden Held-Baum nicht benennen.
      db2('TraitNode'),
      db2('TraitNodeXTraitNodeEntry'),
      db2('TraitNodeEntry'),
      db2('TraitTreeLoadout'),
      db2('TraitSubTree'),
      db2('TraitSubTree', null, 'locale=deDE'),
      // Vom Gegenstand zu seinen Bonus-Listen.
      //
      // Ein "Anlegen:"-Effekt haengt bei den besonderen Stuecken dieser
      // Saison NICHT am Gegenstand (ItemXItemEffect ist fuer sie leer),
      // sondern an einer Bonus-Liste, die mit der Beute kommt. Wer den
      // Link selbst baut - und das tun wir, damit die gewaehlte Stufe
      // im Tooltip steht -, verliert den Effekt, wenn er diese Liste
      // nicht mitgibt.
      db2('ItemXBonusTree'),
      db2('ItemBonusTreeNode'),
      // Rang und Art jeder Pfad-Bonus-ID. SequenceValue ist der Rang, wie
      // ihn das Tooltip zaehlt ("Mythos 4/6"); Flag 1 markiert die Raenge
      // ueber dem letzten regulaeren, die nur Waffen und Schmuckstuecke
      // erreichen - mit dem Aufsteigenden Giftstein (12.1.7). Fehlt die
      // Tabelle, bleibt alles wie vorher: jeder Rang gilt fuer alles.
      db2('ItemBonusListGroupEntry').catch((e) => {
        console.warn('ItemBonusListGroupEntry fehlt (' + e.message + ') - Raenge ohne Obergrenze');
        return null;
      }),
    ]);
  console.log('Gegenstaende:', items.length);

  // --- Vom Gegenstand zur Verzauberung -------------------------------
  //
  // Der Weg ueber den Namen ("Enchant Ring - ...") deckt nur Rollen ab.
  // Beinverstaerkungen heissen "Sunfire Silk Spellthread" und fallen
  // durch - genau deshalb fehlte die Beinverzauberung in den Raiddaten.
  //
  // Dieser Weg geht ueber die Wirkung statt ueber den Namen: Gegenstand ->
  // ItemEffect -> Zauber -> SpellEffect mit Effekt 53 (ENCHANT_ITEM) ->
  // die Verzauberung. Der haengt an keiner Benennung und deckt alles ab,
  // was ueberhaupt verzaubert.
  // 53 ist die dauerhafte Verzauberung, 54 die zeitweilige.
  //
  // 54 fehlte, und damit fehlten die Waffenoele: Warcraft Logs meldet sie
  // als `temporaryEnchant` am Ausruestungsteil, und ihre IDs standen in
  // keiner Karte. Auf Archon steht genau dort "Weapon Buff".
  const ENCHANT_ITEM = '53';
  const ENCHANT_TEMPORARY = '54';
  const enchantBySpell = new Map();
  for (const row of spellEffects) {
    if (row.Effect !== ENCHANT_ITEM && row.Effect !== ENCHANT_TEMPORARY) continue;
    const enchID = Number(row.EffectMiscValue_0);
    if (enchID) enchantBySpell.set(Number(row.SpellID), enchID);
  }
  const spellByEffect = new Map(itemEffects.map((r) => [r.ID, Number(r.SpellID)]));
  const enchantsByItem = new Map();
  for (const link of itemLinks) {
    const spellID = spellByEffect.get(link.ItemEffectID);
    const enchID = spellID && enchantBySpell.get(spellID);
    if (!enchID) continue;
    const itemID = Number(link.ItemID);
    const list = enchantsByItem.get(itemID) || [];
    list.push(enchID);
    enchantsByItem.set(itemID, list);
  }
  console.log('Gegenstaende mit Verzauberungswirkung:', enchantsByItem.size);

  // Verzauberungen nach Namen, immer die staerkste Handwerksstufe.
  const enchByName = new Map();
  // Und daneben ALLE Stufen je Name.
  //
  // Die Logs melden eine Verzauberung als ID, und zwar die der Stufe, die
  // der Spieler wirklich drauf hat. Nur die staerkste zu kennen hiesse,
  // jeden zweiten Datensatz zu verlieren.
  const tiersByName = new Map();
  for (const e of sieRows) {
    const name = stripTier(e.Name_lang);
    const tier = tierOf(e.Name_lang);
    const old = enchByName.get(name);
    if (!old || old.__tier < tier) { e.__tier = tier; enchByName.set(name, e); }

    const list = tiersByName.get(name) || [];
    list.push(Number(e.ID));
    tiersByName.set(name, list);
  }

  // --- Verzauberungsrollen -------------------------------------------
  //
  // Der Gegenstandsname traegt den Slot: "Enchant Ring - Thalassian Haste".
  // Von jedem Namen gibt es zwei Gegenstandsstufen; die hoehere ist die
  // gekaufte, die niedrigere bleibt als guenstige Alternative stehen.
  const SLOT = {
    Weapon: 'weapon', Ring: 'ring', Chest: 'chest', Boots: 'boots',
    Helm: 'helm', Shoulders: 'shoulders', Tool: 'tool',
  };
  const byKey = new Map();
  for (const it of items) {
    const m = it.Display_lang.match(/^Enchant ([^-]+) - (.+)$/);
    if (!m) continue;
    const slot = SLOT[m[1].trim()];
    if (!slot) continue;
    const key = slot + '|' + m[2].trim();
    const entry = byKey.get(key) || { slot, name: m[2].trim(), full: it.Display_lang, ranks: [] };
    entry.ranks.push({ id: Number(it.ID), ilvl: Number(it.ItemLevel) });
    byKey.set(key, entry);
  }

  // Die Runenschmiede des Todesritters.
  //
  // Sie sind Verzauberungen wie jede andere - nur kauft man sie nicht,
  // man schmiedet sie an die Waffe. Es gibt also keinen Gegenstand, und
  // genau deshalb fielen sie bisher aus jeder Karte heraus: der Blut-DK
  // bekam unter "Waffe" die Frage, welche Verzauberung er wolle, und
  // keine Antwort, die er haette geben koennen.
  //
  // Gespeichert wird die Zauber-ID, nicht der Name: den Namen holt der
  // Client, und damit steht er auf jedem Client in seiner Sprache.
  const runeforges = {};
  for (const e of sieRows) {
    if (!/^Rune of /.test(String(e.Name_lang || ''))) continue;
    const spell = Number(e.EffectArg_0) || 0;
    if (spell > 0) runeforges[Number(e.ID)] = spell;
  }
  console.log('Runenschmiede:', Object.keys(runeforges).length);

  // Was zeitweilig auf der Waffe liegt.
  //
  // Ein Oel, ein Wetzstein - und bei manchen Klassen etwas, das man gar
  // nicht kaufen kann: der Schamane legt Flammenzunge auf, der Schurke
  // sein Gift. Beides belegt denselben Platz, und in den Berichten steht
  // beides an derselben Stelle: gear[].temporaryEnchant.
  //
  // Erkannt an der DAUER, nicht am Namen. Eine feste Verzauberung hat
  // Duration 0, eine zeitweilige eine Zahl - das ist der Unterschied,
  // und er steht in den Spieldaten.
  //
  // Gespeichert wird die Zauber-ID: zu einer Klassenfaehigkeit gibt es
  // keinen Gegenstand, und der Name kommt ohnehin vom Client.
  const weaponBuffs = {};
  for (const e of sieRows) {
    if (!(Number(e.Duration) > 0)) continue;
    const spell = Number(e.EffectArg_0) || 0;
    if (spell > 0) weaponBuffs[Number(e.ID)] = spell;
  }
  console.log('Waffenbuffs auf Zeit:', Object.keys(weaponBuffs).length);

  // Verzauberungs-ID -> kaufbare Rolle. Nicht fuer das Addon, sondern
  // fuer die Sammler: die Logs melden IDs, gekauft wird ein Gegenstand.
  const enchantMap = {};
  const enchants = {};
  for (const entry of byKey.values()) {
    entry.ranks.sort((a, b) => b.ilvl - a.ilvl);
    // Nachgeschlagen wird mit dem NAMEN DER VERZAUBERUNG, nicht mit dem
    // des Gegenstands: die Tabelle ist nach "Rite of the Hash'ey"
    // geschluesselt, der Gegenstand heisst "Enchant Weapon - Rite of the
    // Hash'ey". Mit dem langen Namen traf der Griff nie, und die Stufen
    // kamen nur ueber den zweiten Weg herein - wo der schweigt, fehlten
    // sie ganz.
    const { stat, power } = describe(enchByName.get(entry.name) || enchByName.get(entry.full));
    for (const enchID of tiersByName.get(entry.name) || tiersByName.get(entry.full) || []) {
      enchantMap[enchID] = entry.ranks[0].id;
    }
    // Zweiter Weg als Ergaenzung: was der Name nicht hergibt, gibt
    // die Wirkung her.
    for (const rank of entry.ranks) {
      for (const enchID of enchantsByItem.get(rank.id) || []) {
        enchantMap[enchID] = entry.ranks[0].id;
      }
    }
    (enchants[entry.slot] ||= []).push({
      id: entry.ranks[0].id,
      alt: entry.ranks[1] ? entry.ranks[1].id : null,
      stat, power, name: entry.name,
    });
  }
  // Innerhalb eines Slots die staerkste Zeile je Kennwert zuerst: die
  // Oberflaeche kann dann "stark" und "guenstig" ohne eigene Logik trennen.
  for (const list of Object.values(enchants)) {
    list.sort((a, b) => a.stat.localeCompare(b.stat) || b.power - a.power);
  }

  // --- Beinverstaerkung ----------------------------------------------
  //
  // Kein "Enchant"-Name, deshalb eigener Griff. Welcher Ruestungsklasse
  // was gehoert, sagt der Katalog NICHT - das weiss der Client besser,
  // und geraten waere es falsch (siehe docs/01, offene Punkte).
  const legs = new Map();
  for (const it of items) {
    if (!/Spellthread|Armor Kit/.test(it.Display_lang)) continue;
    if (/^(Pattern|Formula|Plans|Recipe):/.test(it.Display_lang)) continue;
    const entry = legs.get(it.Display_lang) || { name: it.Display_lang, ranks: [] };
    entry.ranks.push({ id: Number(it.ID), ilvl: Number(it.ItemLevel), q: Number(it.OverallQualityID) });
    legs.set(it.Display_lang, entry);
  }
  enchants.legs = [...legs.values()].map((e) => {
    e.ranks.sort((a, b) => b.ilvl - a.ilvl);
    // Auch die Beinverstaerkung gehoert in die Karte. Ihre
    // Verzauberungs-IDs kommen ueber die Wirkung, nicht ueber den
    // Namen - sie heisst ja nicht "Enchant Legs - ...".
    for (const rank of e.ranks) {
      for (const enchID of enchantsByItem.get(rank.id) || []) {
        enchantMap[enchID] = e.ranks[0].id;
      }
    }
    return { id: e.ranks[0].id, alt: e.ranks[1] ? e.ranks[1].id : null, stat: 'legs', power: 0, name: e.name };
  }).sort((a, b) => a.name.localeCompare(b.name));

  // --- Sockelsteine ---------------------------------------------------
  //
  // Der Stein selbst traegt keine Werte; sie haengen an der Verzauberung,
  // auf die GemProperties zeigt. Zwei Werte heisst Haupt- und Nebenwert,
  // ein Wert heisst reiner Stein.
  const gpById = new Map(gemProps.map((r) => [r.ID, r]));
  const sieById = new Map(sieRows.map((r) => [r.ID, r]));
  const gems = [];
  for (const it of items) {
    if (!it.Gem_properties || it.Gem_properties === '0') continue;
    const gp = gpById.get(it.Gem_properties);
    if (!gp) continue;
    const ench = sieById.get(gp.Enchant_ID);
    if (!ench) continue;
    const stats = [];
    for (let i = 0; i < 3; i++) {
      if (ench['Effect_' + i] === EFFECT_STAT) {
        const s = MOD[ench['EffectArg_' + i]];
        if (s) stats.push({ stat: s, scale: Number(ench['EffectScalingPoints_' + i]) || 0 });
      }
    }
    if (!stats.length) continue;
    // Nach Groesse sortieren, nicht nach Reihenfolge in der Tabelle.
    //
    // Heute steht der groessere Wert zufaellig vorn - und der ist, anders
    // als der Name vermuten laesst, der der FARBE (Peridot = Tempo), nicht
    // der des Praefix. Wer sich auf die Reihenfolge verliesse, bekaeme beim
    // naechsten Patch stillschweigend vertauschte Steine.
    stats.sort((a, b) => b.scale - a.scale);
    gems.push({
      id: Number(it.ID),
      major: stats[0].stat,
      minor: (stats[1] || stats[0]).stat,
      q: Number(it.OverallQualityID),
      ilvl: Number(it.ItemLevel),
      name: it.Display_lang,
    });
  }
  gems.sort((a, b) => a.major.localeCompare(b.major) || a.minor.localeCompare(b.minor)
    || b.q - a.q || b.ilvl - a.ilvl);

  // --- Speccs -----------------------------------------------------------
  //
  // Die ENGLISCHEN Namen, kleingeschrieben und mit Bindestrichen. Sie
  // sind der Schluessel zu jeder Guide-Seite da draussen - Wowhead und
  // Method bauen ihre Adressen genauso.
  //
  // Warum sie hier stehen und nicht zur Laufzeit gebaut werden: der
  // Client nennt die Spec in SEINER Sprache. "Gleichgewicht/balance"
  // ergaebe auf einem deutschen Client eine Adresse, die es nicht gibt.
  const SLUG = (text) => String(text).toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const classByID = new Map(chrClasses.map((c) => [String(c.ID), c.Name_lang]));
  const specs = [];
  for (const spec of chrSpecs) {
    const cls = classByID.get(String(spec.ClassID));
    // OrderIndex ueber 3 ist die Anfaengerspec - die fuehrt niemand.
    if (!cls || !spec.Name_lang || Number(spec.OrderIndex) > 3) continue;
    // Das Hauptattribut steht in PrimaryStatPriority.
    //
    // Die Zahl ist keine Stat-ID, sondern der Index einer Rangfolge der
    // drei Attribute: 0 und 1 fuehren mit Intelligenz, 2 und 3 mit
    // Beweglichkeit, 4 und 5 mit Staerke. Gegengerechnet an allen
    // vierzig Speccs - neunzehn Intelligenz, dreizehn Beweglichkeit,
    // acht Staerke, und jede einzelne stimmt.
    //
    // Gebraucht wird das, weil der Client es seit 12.1 nicht mehr
    // herausgibt: GetSpecializationInfoByID liefert die Stelle leer, und
    // im Fenster stand "Hauptattribut" statt "Intelligenz".
    const PRIMARY = ['int', 'int', 'agi', 'agi', 'str', 'str'];
    // Die Rolle, aus derselben Tabelle.
    //
    // Wowheads Guide-Adresse endet seit Midnight auf die Rolle -
    // overview-pve-dps, -healer, -tank. Ohne sie fuehrt der Link ins
    // Leere, und zwar bei ALLEN vierzig Speccs.
    //
    // Die Zahlen sind gegengerechnet, nicht angenommen: acht Nullen sind
    // genau die acht Tanks, sieben Einsen genau die sieben Heiler, der
    // Rest Schaden. Vom Client kommt die Rolle nicht - der liefert seit
    // 12.1 schon das Hauptattribut nicht mehr heraus.
    const ROLE = ['tank', 'healer', 'dps'];
    specs.push({
      id: Number(spec.ID),
      slug: `${SLUG(cls)}/${SLUG(spec.Name_lang)}`,
      cls: SLUG(cls),
      spec: SLUG(spec.Name_lang),
      stat: PRIMARY[Number(spec.PrimaryStatPriority)] || null,
      role: ROLE[Number(spec.Role)] || null,
    });
  }
  specs.sort((a, b) => a.id - b.id);
  console.log('Speccs:', specs.length);

  // --- Gegenstandsstufe verschieben -------------------------------------
  //
  // Die eine Tabelle, mit der sich ein Gegenstand auf einer ANDEREN
  // Stufe zeigen laesst. Eine Bonus-ID je Stufendifferenz; haengt man
  // sie an den Gegenstandslink, rechnet der Client Stufe und Werte
  // selbst aus - genau wie bei KeystoneLoot.
  //
  // Die Grundstufe muss NICHT mitgespeichert werden: die kennt der
  // Client ohnehin, und genau sie stand bisher im Tooltip ("Stufe 28").
  // Gebraucht wird nur der Weg von dort zum Ziel.
  const levelDelta = {};
  for (const row of levelDeltas) {
    const delta = Number(row.ItemLevelDelta);
    const id = Number(row.ID);
    if (!id || !Number.isFinite(delta)) continue;
    // Mehrere Listen koennen dieselbe Differenz tragen; die kleinste
    // ID ist die aelteste und stabilste.
    if (!levelDelta[delta] || id < levelDelta[delta]) levelDelta[delta] = id;
  }
  console.log('Stufendifferenzen:', Object.keys(levelDelta).length);

  // --- Aufwertungspfade ----------------------------------------------
  //
  // Je Pfad die Bonus-IDs in Rangfolge. Die Stufe je Rang steht hier
  // NICHT: die rechnet der Client, und er rechnet sie fuer jede Saison
  // richtig. Hier steht nur, welche IDs es gibt und wie sie heissen.
  //
  // ALLE Pfade, nicht nur der hoechste je Name. Der erste Versuch nahm
  // den hoechsten und bekam die NAECHSTE Saison - sie liegt in den
  // Spieldaten schon bereit. Welche Saison laeuft, weiss nur der Client:
  // es ist die, deren Stufen die Schluesselbelohnungen treffen. Also
  // entscheidet er, siehe Compat.SeasonTracks.
  const byPath = new Map();
  for (const row of trackRows) {
    const path = Number(row.Value_0), name = Number(row.Value_1);
    const list = Number(row.ParentItemBonusListID);
    if (!path || !name || !list) continue;
    if (!byPath.has(path)) byPath.set(path, { path, name, lists: [] });
    byPath.get(path).lists.push(list);
  }
  const tracks = [...byPath.values()].sort((a, b) => a.path - b.path);
  // Reihenfolge nach dem Rang des Spiels, nicht nach der ID: der
  // Mythos-Pfad bekam mit 12.1.7 einen neunten Rang mit einer viel
  // hoeheren ID - nach ID sortiert passte das zufaellig, verlassen kann
  // man sich darauf nicht. Was die Tabelle nicht kennt, kommt ans Ende.
  //
  // top: bis zu welchem Rang der Pfad fuer JEDEN Gegenstand gilt. Was
  // darueber liegt (Flag 1), erreichen nur Waffen und Schmuckstuecke -
  // ein Ring endet bei Mythos 6/6. Vorher zeigte das Fenster einen Ring
  // auf "Mythisch 9 - 344", eine Stufe, die es fuer ihn nicht gibt.
  const rankOf = new Map();
  for (const r of trackRanks || []) {
    rankOf.set(Number(r.ItemBonusListID), { seq: Number(r.SequenceValue) || 0, flags: Number(r.Flags) || 0 });
  }
  for (const t of tracks) {
    const key = (id) => (rankOf.has(id) ? rankOf.get(id).seq : 1e9 + id);
    t.lists.sort((a, b) => key(a) - key(b));
    if (!trackRanks) continue;
    let top = 0;
    for (const id of t.lists) {
      const r = rankOf.get(id);
      if (!r || (r.flags & 1)) break;
      top += 1;
    }
    if (top > 0 && top < t.lists.length) t.top = top;
  }
  console.log('Aufwertungspfade:', tracks.length, 'Pfade,',
    new Set(tracks.map((t) => t.name)).size, 'Namen');

  // --- Die Talentbaeume, fuer den Decoder --------------------------------
  //
  // Je Baum die Knoten in aufsteigender ID - so laeuft Blizzards Export
  // durch den Baum -, je Knoten seine Eintraege in ihrer Reihenfolge, je
  // Eintrag Rangzahl, Held-Baum und Zauber. Dazu, welcher Baum zu welcher
  // Spec gehoert. Geprueft gegen 60 raider.io-Profile: jeder Knoten stimmt.
  const defSpell = new Map();
  for (const row of traitDefs) {
    const id = Number(row.SpellID) || Number(row.VisibleSpellID) || 0;
    if (id) defSpell.set(Number(row.ID), id);
  }
  const entryInfo = new Map();
  for (const row of traitEntries) {
    entryInfo.set(Number(row.ID), {
      id: Number(row.ID), maxRanks: Number(row.MaxRanks) || 1,
      subTree: Number(row.TraitSubTreeID) || 0, spell: defSpell.get(Number(row.TraitDefinitionID)) || 0,
    });
  }
  const entriesOfNode = new Map();
  for (const row of traitNodeXEntry) {
    const list = entriesOfNode.get(Number(row.TraitNodeID)) || [];
    list.push({ index: Number(row._Index) || 0, entry: Number(row.TraitNodeEntryID) });
    entriesOfNode.set(Number(row.TraitNodeID), list);
  }
  const treesOut = {};
  for (const row of traitNodes) {
    const treeID = Number(row.TraitTreeID);
    if (!treeID) continue;
    const tree = treesOut[treeID] || (treesOut[treeID] = { nodes: [] });
    const entries = (entriesOfNode.get(Number(row.ID)) || []).sort((a, b) => a.index - b.index)
      .map((e) => entryInfo.get(e.entry)).filter(Boolean)
      .map((e) => ({ id: e.id, maxRanks: e.maxRanks, subTree: e.subTree, spell: e.spell }));
    tree.nodes.push({ id: Number(row.ID), type: Number(row.Type) || 0, subTree: Number(row.TraitSubTreeID) || 0, entries });
  }
  for (const tree of Object.values(treesOut)) tree.nodes.sort((a, b) => a.id - b.id);

  // --- Der Omnium-Foliant: sein Aufbau ------------------------------------
  //
  // Reihen und Knoten aus den Spieldaten, nicht aus einer Liste hier. Mit
  // 12.1.7 kamen zwei Knoten dazu - einer neben Reihe 4, einer als Reihe 6
  // -, und im Fenster fehlten sie, weil der Aufbau fest im Sammler stand.
  // Eine Reihe ist eine Hoehe (PosY) in der Hauptspalte; ein Knoten
  // daneben gehoert zur Reihe auf seiner Hoehe. Gemessen wird hier nichts:
  // was die Besten waehlen, kommt weiter aus den Logs.
  const FOLIO_TREE = 1186;
  const folio = [];
  {
    const nodes = traitNodes.filter((r) => Number(r.TraitTreeID) === FOLIO_TREE)
      .map((r) => ({ id: Number(r.ID), x: Number(r.PosX) || 0, y: Number(r.PosY) || 0 }));
    const count = new Map();
    for (const n of nodes) count.set(n.x, (count.get(n.x) || 0) + 1);
    const mainX = [...count.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
    const rowYs = [...new Set(nodes.filter((n) => n.x === mainX).map((n) => n.y))].sort((a, b) => a - b);
    nodes.sort((a, b) => a.y - b.y || a.x - b.x);
    for (const n of nodes) {
      const spells = (entriesOfNode.get(n.id) || []).sort((a, b) => a.index - b.index)
        .map((e) => (entryInfo.get(e.entry) || {}).spell).filter((x) => x > 0);
      if (!spells.length) continue;
      // Die Reihe auf seiner Hoehe, sonst die naechste darueber.
      let row = 0;
      rowYs.forEach((y, i) => { if (y <= n.y) row = i + 1; });
      if (!row) continue;
      folio.push({ row, side: n.x !== mainX, spells });
    }
  }
  console.log('Omnium-Foliant:', folio.length, 'Knoten,',
    folio.filter((n) => n.spells.length === 1).length, 'ohne Wahl');
  // EIN Baum je Spec, und nie ein Testbaum. Die Tabelle fuehrt fuer den
  // Furor-Krieger zwei, und der letzte war Blizzards "UI Test"-Baum: die
  // Furor-Builds wurden gegen den falschen Baum gelesen, ohne Heldenbaum
  // (20. Oktober). Vorrang hat der Baum, den die Klasse teilt.
  const testTrees = new Set(subTreesEN.filter((r) => /\btest\b/i.test(r.Name_lang || ''))
    .map((r) => Number(r.TraitTreeID)));
  const candidates = new Map();
  for (const row of traitLoadouts) {
    const spec = Number(row.ChrSpecializationID), tree = Number(row.TraitTreeID);
    if (!spec || !tree || !treesOut[tree] || testTrees.has(tree)) continue;
    if (!candidates.has(spec)) candidates.set(spec, new Set());
    candidates.get(spec).add(tree);
  }
  const sharedBy = new Map();
  for (const trees of candidates.values()) for (const t of trees) sharedBy.set(t, (sharedBy.get(t) || 0) + 1);
  // Before that: the tree with hero trees. The monks keep loadouts of an
  // old tree (781) beside the live one (1000); both are shared by all three
  // specs, the lower ID won, and every monk build was read without its
  // hero talents - the Brewmaster's rotation stood empty (23 October).
  const withHero = new Set(Object.entries(treesOut)
    .filter(([, t]) => t.nodes.some((n) => n.subTree)).map(([id]) => Number(id)));
  const treeBySpec = {};
  for (const [spec, trees] of candidates) {
    treeBySpec[spec] = [...trees].sort((a, b) => (withHero.has(b) - withHero.has(a))
      || (sharedBy.get(b) - sharedBy.get(a)) || (a - b))[0];
  }
  const subTrees = {};
  const deName = new Map(subTreesDE.map((r) => [Number(r.ID), r.Name_lang]));
  for (const row of subTreesEN) {
    const id = Number(row.ID);
    if (!id || /DNT/.test(row.Name_lang || '')) continue;
    subTrees[id] = { en: row.Name_lang, de: deName.get(id) || row.Name_lang, tree: Number(row.TraitTreeID) || 0 };
  }
  // Nur Baeume, die eine Spec spielt - die Tabelle kennt auch Testbaeume.
  const used = new Set(Object.values(treeBySpec));
  for (const id of Object.keys(treesOut)) if (!used.has(Number(id))) delete treesOut[id];



  // --- Set-Teil oder Handwerksstueck ------------------------------------
  //
  // Das ist eine Eigenschaft des GEGENSTANDS, nicht der Beobachtung -
  // genau wie der Fundort. Deshalb steht es hier und nicht beim
  // Sammler: eine Auskunft aus zwei Quellen waere eine zuviel, und
  // beim naechsten Mal widersprechen sie einander.
  //
  // Strukturell, nicht ueber Namen: ItemSet fuehrt seine Mitglieder in
  // ItemID_0..N, und ein Handwerksstueck traegt eine CraftingQualityID.
  // Die IDs dieser Erweiterung. Beide folgenden Bloecke fragen danach:
  // was nicht mehr aktuell ist, gehoert in keinen von beiden.
  const current = new Set(items.map((r) => Number(r.ID)));

  const kinds = new Map();
  for (const row of itemClasses) {
    const id = Number(row.ID);
    if (current.has(id) && Number(row.CraftingQualityID) > 0) kinds.set(id, 'craft');
  }
  // Ein Beruf als Voraussetzung ist auch Handwerk - die PvP-Stuecke
  // tragen keine Qualitaetsstufe, aber einen RequiredSkill.
  for (const row of items) {
    const id = Number(row.ID);
    if (!kinds.has(id) && Number(row.RequiredSkill) > 0) kinds.set(id, 'craft');
  }
  // Und das, was die Berufe dieser Erweiterung wirklich herstellen.
  //
  // Die beiden Regeln darueber fragen den GEGENSTAND, und moderne
  // Handwerksruestung sagt am Gegenstand nichts: die Qualitaet haengt
  // an Bonus-IDs, die erst beim Herstellen dazukommen. Gefragt werden
  // muss das Rezept, und das steht in CraftingData.
  let fromRecipes = 0;
  const craftedIDs = new Set();
  for (const row of craftQualities) {
    const id = Number(row.ItemID);
    if (id) craftedIDs.add(id);
  }
  for (const row of craftingData) {
    const id = Number(row.CraftedItemID);
    if (id) craftedIDs.add(id);
  }
  for (const id of craftedIDs) {
    if (current.has(id) && !kinds.has(id)) { kinds.set(id, 'craft'); fromRecipes += 1; }
  }
  console.log('Handwerk aus Rezepten:', fromRecipes, 'von', craftedIDs.size);

  // --- Welche Bonus-ID setzt welche Werte? -------------------------------
  //
  // Ein Handwerksstueck bekommt seine Zweitwerte beim Herstellen, ueber
  // eine Bonus-ID. Am Gegenstand steht "Zufallswert 1" und "Zufallswert
  // 2" - und genau das zeigte unser Tooltip, mit Stufe und allem, aber
  // ohne einen Wert, den man in eine Rangfolge bringen koennte.
  //
  // Typ 25 fuehrt je Zeile einen Wert. Zwei Zeilen an derselben Liste
  // sind die beiden Zweitwerte: 8790 ist Krit und Tempo, 8791 Krit und
  // Meisterschaft, und so weiter.
  const STAT_BY_ID = { [32]: 'crit', [36]: 'haste', [40]: 'vers', [49]: 'mastery' };
  const statBonus = new Map();
  for (const row of statBonusRows) {
    const key = STAT_BY_ID[Number(row.Value_0)];
    if (!key) continue;
    const list = Number(row.ParentItemBonusListID);
    if (!list) continue;
    const have = statBonus.get(list) || [];
    if (!have.includes(key)) have.push(key);
    statBonus.set(list, have);
  }
  // Nur die Paare. Eine Liste mit einem einzigen Wert waere keine Wahl
  // zwischen Werten, sondern etwas anderes - und wir wuessten nicht was.
  for (const [list, keys] of statBonus) if (keys.length !== 2) statBonus.delete(list);
  console.log('Werte-Bonuslisten:', statBonus.size);

  // --- Und welche haengt eine Verzierung an? -----------------------------
  //
  // Typ 23 haengt eine Wirkung an den Gegenstand, und darunter ist
  // allerlei: Gift, "Masterful", Proc-Effekte aus Dungeons. Die
  // Verzierungen erkennt man daran, dass es ihre Wirkung auch als
  // GEGENSTAND gibt - als das Reagenz, das der Handwerker einsetzt.
  // "Arcanoweave Lining" ist ein Zauber und ein Gegenstand;
  // "Venomcursed Haste" ist nur ein Zauber.
  //
  // Gespeichert wird die Gegenstands-ID, nicht der Name: der Client
  // kennt sie in seiner Sprache, und ein Symbol hat er auch.
  const effectSpell = new Map(itemEffects.map((r) => [r.ID, Number(r.SpellID)]));
  const spellNameOf = new Map(spellNames.map((r) => [Number(r.ID), r.Name_lang]));
  // Die Handwerksstufe je Gegenstand. Hier schon gebraucht, weiter unten
  // noch einmal fuer das Zeichen an der Zeile.
  const qualityOf = new Map();
  for (const row of craftingQuality) {
    qualityOf.set(Number(row.ID), {
      tier: Number(row.QualityTier) || 0,
      set: Number(row.CraftingQualityAtlasSetID) || 0,
    });
  }
  const craftQualityID = new Map();
  for (const row of itemClasses) {
    const q = Number(row.CraftingQualityID);
    if (q > 0) craftQualityID.set(Number(row.ID), q);
  }
  const craftTier = (id) => (qualityOf.get(craftQualityID.get(id)) || {}).tier || 0;

  // Von gleichnamigen Gegenstaenden der mit der HOECHSTEN Stufe.
  //
  // Ein Reagenz gibt es mehrfach: "Arkanostofffutter" ist 240166 (Stufe 1)
  // und 240167 (Stufe 2) - gleicher Name, gleiche Verzierung. Wer den
  // ersten Treffer nimmt, nimmt die niedrige Stufe, und dann haengt an
  // der Zeile ein Reagenz mit der schlechteren Marke, als haetten die
  // Gemessenen damit gearbeitet.
  //
  // Gemessen ist nur, WELCHE Verzierung auf dem Stueck sitzt. Mit welcher
  // Stufe des Reagenz es gefertigt wurde, steht in keiner Bonus-ID und
  // ist von aussen nicht zu sehen. Eine Wahl ist trotzdem noetig - der
  // Name allein hat kein Symbol und keinen Tooltip -, und dann die, die
  // zu einem fertigen Stueck dieser Stufe passt.
  const itemByName = new Map();
  for (const row of items) {
    const name = row.Display_lang;
    if (!name) continue;
    const id = Number(row.ID);
    const have = itemByName.get(name);
    if (have === undefined || craftTier(id) > craftTier(have)) itemByName.set(name, id);
  }
  const embellish = new Map();
  for (const row of effectBonusRows) {
    const spell = effectSpell.get(row.Value_0);
    const name = spell && spellNameOf.get(spell);
    const reagent = name && itemByName.get(name);
    if (!reagent) continue;
    embellish.set(Number(row.ParentItemBonusListID), reagent);
  }
  console.log('Verzierungen:', embellish.size);

  // --- Der "Anlegen:"-Effekt je Gegenstand ---------------------------
  //
  // Weg: Gegenstand -> ItemXBonusTree -> ItemBonusTreeNode (auch ueber
  // Unterbaeume) -> Bonus-Liste; traegt die Liste einen Typ-23-Eintrag,
  // ist sie die Effektliste.
  //
  // NUR BEI EINDEUTIGKEIT. Faende man zwei verschiedene Effektlisten an
  // einem Stueck, muesste man raten, welche die richtige ist - und ein
  // geratener Effekt im Tooltip ist schlimmer als gar keiner.
  // Nachgerechnet an allen 7818 Stuecken der Erweiterung: neun tragen
  // genau eine, keines mehrere.
  const effektListen = new Set(effectBonusRows.map((r) => Number(r.ParentItemBonusListID)));
  const knotenJeBaum = new Map();
  for (const row of bonusTreeNodes) {
    const tree = Number(row.ParentItemBonusTreeID);
    if (!knotenJeBaum.has(tree)) knotenJeBaum.set(tree, []);
    knotenJeBaum.get(tree).push(row);
  }
  const listenCache = new Map();
  const listenVon = (tree, tiefe) => {
    // Die Tiefe ist eine Bremse gegen einen Kreis in den Daten, nicht
    // eine Annahme ueber ihre Form.
    if (tiefe > 6) return [];
    if (listenCache.has(tree)) return listenCache.get(tree);
    const out = [];
    for (const n of knotenJeBaum.get(tree) || []) {
      const liste = Number(n.ChildItemBonusListID) || 0;
      if (liste) out.push(liste);
      const sub = Number(n.ChildItemBonusTreeID) || 0;
      if (sub) for (const l of listenVon(sub, tiefe + 1)) out.push(l);
    }
    listenCache.set(tree, out);
    return out;
  };
  const baeumeJeItem = new Map();
  for (const row of itemXBonusTree) {
    const id = Number(row.ItemID);
    if (!current.has(id)) continue;
    if (!baeumeJeItem.has(id)) baeumeJeItem.set(id, []);
    baeumeJeItem.get(id).push(Number(row.ItemBonusTreeID));
  }
  const effectBonus = new Map();
  let mehrdeutig = 0;
  for (const [id, baeume] of baeumeJeItem) {
    const gefunden = new Set();
    for (const tree of baeume) {
      for (const liste of listenVon(tree, 0)) {
        if (effektListen.has(liste)) gefunden.add(liste);
      }
    }
    if (gefunden.size === 1) effectBonus.set(id, [...gefunden][0]);
    else if (gefunden.size > 1) mehrdeutig += 1;
  }
  console.log('Gegenstaende mit Anlegen-Effekt:', effectBonus.size,
    '| nicht eindeutig (weggelassen):', mehrdeutig);

  // Fuer den Sammler: er liest die Bonus-IDs der Spieler und braucht
  // beide Karten. Fuer das Addon stehen sie weiter unten im Katalog.
  // Das Verzeichnis anlegen, bevor hineingeschrieben wird.
  //
  // tools/data steht nicht im Git - es entsteht beim Sammeln. Wer den
  // Katalog als ERSTES baut, in einem frischen Verzeichnis, hatte es
  // also nicht: das Skript starb genau hier, lange bevor es Catalog.lua
  // schrieb. Im Release ist das frisch ausgecheckt, und deshalb kam
  // v1.1.2 mit dem Katalog der Nacht statt mit dem eigenen.
  fs.mkdirSync(path.join(BASE, 'tools', 'data'), { recursive: true });
  fs.writeFileSync(path.join(BASE, 'tools', 'data', 'bonus-map.json'), JSON.stringify({
    stats: Object.fromEntries([...statBonus].map(([k, v]) => [k, v])),
    embellish: Object.fromEntries([...embellish]),
  }, null, 1), 'utf8');
  // Das Set gewinnt: ein Tier-Teil bleibt ein Tier-Teil, auch wenn es
  // nebenbei eine Handwerksstufe traegt.
  for (const row of itemSets) {
    for (const [column, value] of Object.entries(row)) {
      if (!column.startsWith('ItemID_')) continue;
      const id = Number(value);
      if (id && current.has(id)) kinds.set(id, 'set');
    }
  }
  console.log('Set-/Handwerksteile:',
    [...kinds.values()].filter((k) => k === 'set').length, 'Set,',
    [...kinds.values()].filter((k) => k === 'craft').length, 'Handwerk');

  // Und welches davon das Tier-Set DIESER Saison ist.
  //
  // "In einem Set" ist zu weit gefasst: unter den Sets dieser
  // Erweiterung stehen die Klassensets der laufenden Saison, die der
  // vorigen, die PvP-Ruestungen und kleine Schmucksets aus den
  // Dungeons. Im Reiter "Tier-Set" standen sie alle - samt einem Ring.
  //
  // Zwei Fragen trennen sie, und beide beantworten die Spieldaten:
  //
  //   Ist es ein KLASSENset? Ein Tier-Teil ist auf eine Klasse
  //   beschraenkt (AllowableClass traegt ihre Maske). Die PvP-Ruestung
  //   und die Schmucksets stehen jedem offen: -1.
  //
  //   Ist es das AKTUELLE? Blizzard vergibt die Set-IDs aufsteigend,
  //   also gewinnt je Klasse die hoechste. Nachgesehen am 28.09.:
  //   2055-2067 sind die Sets dieser Saison, 1978-1990 die der vorigen.
  const forClass = new Map(items.map((r) => [Number(r.ID), Number(r.AllowableClass)]));
  const bestOfClass = new Map();   // Klassenmaske -> { setID, ids }
  for (const row of itemSets) {
    const setID = Number(row.ID);
    const ids = [];
    let mask = null, einig = true;
    for (const [column, value] of Object.entries(row)) {
      if (!column.startsWith('ItemID_')) continue;
      const id = Number(value);
      if (!id || !current.has(id)) continue;
      ids.push(id);
      const m = forClass.get(id);
      if (m === undefined) continue;
      if (mask === null) mask = m;
      else if (mask !== m) einig = false;
    }
    // Kein Klassenset: offen fuer alle (-1), oder die Teile widersprechen
    // einander.
    if (!ids.length || !einig || mask === null || mask <= 0) continue;
    const known = bestOfClass.get(mask);
    if (!known || setID > known.setID) bestOfClass.set(mask, { setID, ids });
  }
  // HERGESTELLTE AUSRUESTUNG, am Flag des Gegenstands erkannt.
  //
  // Im Fenster standen die Handwerksstuecke dieser Erweiterung unter
  // "ohne bekannten Fundort": murlok liefert die Marke nur manchmal
  // mit, das Abenteuerjournal kennt sie nicht (sie fallen ja nirgends),
  // und ein Rezept-Zauber, der sie erzeugt, steht in dieser Erweiterung
  // nicht mehr in SpellEffect.
  //
  // ItemSparse fuehrt sie aber: Flags_3, Bit 24. Nachgerechnet an allen
  // 7818 Stuecken der Erweiterung - 350 tragen das Bit, und KEIN
  // EINZIGES davon steht im Abenteuerjournal. Ein Stueck, das ein Boss
  // fallen laesst, traegt es also nie; das ist die Gegenprobe, die aus
  // einer Beobachtung eine brauchbare Regel macht.
  const CRAFTED_FLAG = 16777216;
  const craftedGear = new Set();
  for (const row of items) {
    // Nur Ausruestung: InventoryType 0 ist kein Ruestungsplatz, und
    // Verbrauchsgueter haben ihre eigene Einteilung.
    if ((Number(row.InventoryType) || 0) <= 0) continue;
    if (((Number(row.Flags_3) || 0) & CRAFTED_FLAG) === 0) continue;
    craftedGear.add(Number(row.ID));
  }
  console.log('Hergestellte Ausruestung am Flag:', craftedGear.size, 'Stuecke');

  const tierNow = new Set();
  for (const entry of bestOfClass.values()) {
    for (const id of entry.ids) tierNow.add(id);
  }
  console.log('Tier-Sets dieser Saison:', bestOfClass.size, 'Klassen,',
    tierNow.size, 'Teile');

  // --- Woher ein Gegenstand kommt ---------------------------------------
  //
  // Das Abenteuerjournal fuehrt je Gegenstand die Begegnung, und die
  // Begegnung ihre Instanz. Beides sind IDs, und beide loest der Client
  // auf - EJ_GetEncounterInfo und EJ_GetInstanceInfo. Also stehen hier
  // nur Zahlen, und im Fenster steht dann "Sszorak, Die Giftige Tiefe"
  // auf deutsch und "Sszorak, The Venomous Abyss" auf englisch.
  //
  // Nur Gegenstaende dieser Erweiterung: die Tabelle fuehrt 23977 Zeilen
  // bis zurueck zu den Todesminen, und die will niemand mitladen.
  const encByID = new Map(journalEncounters.map((r) => [Number(r.ID), r]));
  // Welche Instanz ist was - ueber ihre Karte.
  const mapType = new Map();
  for (const row of maps) mapType.set(Number(row.ID), Number(row.InstanceType) || 0);
  // Die Handwerksstufe je Gegenstand, mit dem Zeichen, das dazugehoert.
  const atlasName = new Map(atlasElements.map((r) => [Number(r.ID), r.Name]));
  const setIcon = new Map();
  for (const row of qualityAtlasSets) {
    // Die BEUTEL-Variante, nicht die kleine.
    //
    // Jeder Satz fuehrt mehrere: eine grosse fuer das Berufsfenster,
    // eine kleine fuer Fliesstext, eine fuer den Chat - und IconInv,
    // die auf einem Gegenstandssymbol sitzt. Genau die zeichnet der
    // Beutel in die Ecke, und genau die soll hier stehen: dasselbe
    // Zeichen am selben Gegenstand, egal wo man hinsieht.
    const name = atlasName.get(Number(row.IconInv))
      || atlasName.get(Number(row.IconSmall))
      || atlasName.get(Number(row.Icon));
    if (name) setIcon.set(Number(row.ID), name);
  }
  const itemQuality = {};   // Gegenstand -> Zeichensatz
  const qualitySets = {};   // Zeichensatz -> { tier, icon }
  for (const row of itemClasses) {
    const id = Number(row.ID);
    if (!current.has(id)) continue;
    const q = qualityOf.get(Number(row.CraftingQualityID));
    if (!q || !q.tier || !q.set) continue;
    const icon = setIcon.get(q.set);
    if (!icon) continue;
    itemQuality[id] = q.set;
    qualitySets[q.set] = { tier: q.tier, icon };
  }
  console.log('Handwerksstufen:', Object.keys(itemQuality).length, 'Gegenstaende in',
    Object.keys(qualitySets).length, 'Stufen (' +
    Object.values(qualitySets).map((q) => q.icon).join(', ') + ')');

  // Welche Instanzen zum laufenden Inhalt gehoeren.
  //
  // Zwei Abschnitte zaehlen: der der laufenden Erweiterung (seine
  // Nummer ist die Erweiterung mal hundert - dieselbe, die oben aus
  // ItemSparse kam) und "Current Season", der Pool der Schluesselsteine.
  // Der zweite ist noetig, weil drei der acht Saisondungeons aus
  // aelteren Erweiterungen stammen; ohne ihn faenden sie sich unter
  // "Sonstiges" wieder.
  // Der Abschnitt "Current Season" - erkennbar an einer Erweiterungs-
  // nummer, die keine ist: 9000.
  let seasonTier = 0;
  for (const row of journalTiers) {
    if ((Number(row.Expansion) || 0) >= 9000) seasonTier = Number(row.ID);
  }

  // Und in ihm: die Eintraege der LAUFENDEN Saison.
  //
  // Der Abschnitt fuehrt mehrere Saisons nebeneinander, jede mit ihrer
  // eigenen Verfuegbarkeitsbedingung. Der Client prueft sie und zeigt
  // nur die aktive; wir koennen sie nicht pruefen - aber die hoechste
  // Nummer ist die zuletzt hinzugefuegte, und das ist die laufende.
  // Nachgesehen am 27.09.: Bedingung 156363 fuehrt die acht
  // Saisondungeons, den Giftigen Abgrund und die Gezeitengebundene
  // Grotte; 149388 die Instanzen der Saison davor, darunter die
  // Leerenspitze. Genau diese Trennung fehlte, als beide unter
  // "Schlachtzuege" standen.
  let newest = 0;
  for (const row of tierXInstance) {
    if (Number(row.JournalTierID) !== seasonTier) continue;
    newest = Math.max(newest, Number(row.AvailabilityCondition) || 0);
  }
  const instCurrent = {};
  for (const row of tierXInstance) {
    if (Number(row.JournalTierID) !== seasonTier) continue;
    if ((Number(row.AvailabilityCondition) || 0) !== newest) continue;
    instCurrent[Number(row.JournalInstanceID)] = true;
  }
  console.log('Laufende Saison:', Object.keys(instCurrent).length,
    'Instanzen (Abschnitt', seasonTier + ', Bedingung', newest + ')');

  const instKind = {};
  // Und die Bosse je Schlachtzug, in der Reihenfolge des Journals.
  //
  // Gebraucht im Fundort-Waehler: dort sollen ALLE Bosse stehen, nicht
  // nur die, von denen in der gerade gezeigten Liste etwas stammt. Sonst
  // zeigt ein Schlachtzug mit acht Bossen mal sechs und mal sieben, je
  // nachdem, was die Besten diese Woche anhaben - und wer den fehlenden
  // sucht, weiss nicht, ob er ihn uebersehen hat oder ob er fehlt.
  const bossesOf = {};
  for (const row of journalInstances) {
    const kind = mapType.get(Number(row.MapID));
    if (kind === 1) instKind[Number(row.ID)] = 'dungeon';
    else if (kind === 2) instKind[Number(row.ID)] = 'raid';
  }
  console.log('Instanzen nach Art:', Object.keys(instKind).length,
    '(' + Object.values(instKind).filter((x) => x === 'raid').length + ' Schlachtzuege)');

  // Nur fuer Schlachtzuege: ein Dungeon wird als Ganzes gefiltert - "was
  // faellt hier" -, und vier Bosse je Dungeon waeren nur eine laengere
  // Liste ohne eine neue Antwort.
  for (const row of journalEncounters) {
    const inst = Number(row.JournalInstanceID) || 0;
    if (instKind[inst] !== 'raid' || !instCurrent[inst]) continue;
    (bossesOf[inst] = bossesOf[inst] || []).push({
      id: Number(row.ID), order: Number(row.OrderIndex) || 0,
    });
  }
  for (const list of Object.values(bossesOf)) list.sort((a, b) => a.order - b.order);
  console.log('Schlachtzuege mit Bossliste:', Object.keys(bossesOf).length);

  const drops = new Map();
  for (const row of journalItems) {
    const itemID = Number(row.ItemID);
    if (!current.has(itemID) || drops.has(itemID)) continue;
    const enc = encByID.get(Number(row.JournalEncounterID));
    if (!enc) continue;
    drops.set(itemID, {
      enc: Number(enc.ID),
      inst: Number(enc.JournalInstanceID) || 0,
    });
  }
  console.log('Gegenstaende mit Fundort:', drops.size);

  // Das GANZE Journal, fuer den Zusammenbau. Der Katalog fuehrt nur die
  // laufende Erweiterung - aber drei der acht Saisondungeons sind alt,
  // und ihre Beute stand mit "gesehen in Mythisch+" da, obwohl das
  // Journal den Boss kennt. Der Zusammenbau nimmt daraus, was die
  // Empfehlungen wirklich nennen; alles waere zu gross.
  const journalAll = {};
  for (const row of journalItems) {
    const itemID = Number(row.ItemID);
    if (journalAll[itemID]) continue;
    const enc = encByID.get(Number(row.JournalEncounterID));
    if (!enc) continue;
    journalAll[itemID] = { enc: Number(enc.ID), inst: Number(enc.JournalInstanceID) || 0 };
  }

  // PvP-Ware am Namen. Die Spieldaten fuehren keinen Haendler, aber
  // Blizzard benennt die Stufen seit Jahren gleich: "Gladiator's" ist
  // Eroberung, "Combatant's"/"Aspirant's" ist Ehre, "Competitor's"
  // ist das Handwerksstueck dazu. Gepruft wird der ENGLISCHE Name hier,
  // nicht im Client - dort hiesse es "Gladiator" nur auf einem Client.
  const origins = new Map();
  for (const row of items) {
    const id = Number(row.ID), name = row.Display_lang || '';
    if (name.includes("Gladiator's")) origins.set(id, 'conquest');
    else if (name.includes("Combatant's") || name.includes("Aspirant's")) origins.set(id, 'honor');
    else if (name.includes("Competitor's")) origins.set(id, 'pvpcraft');
  }
  console.log('PvP-Herkunft am Namen:', origins.size);

  // --- Verbrauchsgueter ------------------------------------------------
  //
  // Die Einteilung kommt aus der Item-Tabelle, nicht aus dem Namen:
  // Klasse 0 ist "Verbrauchsgut", die Unterklasse sagt welches.
  //
  // Warum Speisen ueberhaupt in den Katalog muessen, Flaeschchen aber
  // nicht: die Logs melden ein Flaeschchen als seinen eigenen Zauber,
  // und daraus faellt die Gegenstands-ID heraus. Speisen melden sich
  // alle unter DEMSELBEN Buff ("Hearty Well Fed"), der an keinem
  // Gegenstand haengt - kein Weg durch die Spieldaten fuehrt von ihm
  // zurueck. Aus den Logs ist also nur zu erfahren, DASS jemand
  // gegessen hat. Was kaufbar ist, muss von hier kommen.
  // 8 ist die Sammelklasse: Waffenoele, Runen, Schleifsteine.
  const SUBCLASS = { 1: 'potion', 3: 'flask', 5: 'food', 8: 'other', 9: 'vantus' };
  const classOf = new Map();
  for (const row of itemClasses) {
    if (Number(row.ClassID) !== 0) continue;
    const kind = SUBCLASS[Number(row.SubclassID)];
    if (kind) classOf.set(Number(row.ID), kind);
  }
  // Gegenstand je Wirkungszeile - gebraucht, um die Heilwirkung
  // zurueck auf den Trank zu fuehren.
  const itemByEffectID = new Map();
  for (const link of itemLinks) {
    itemByEffectID.set(link.ItemEffectID, Number(link.ItemID));
  }
  const consumables = { potion: [], flask: [], food: [], other: [], vantus: [] };
  for (const it of items) {
    const kind = classOf.get(Number(it.ID));
    if (!kind) continue;
    const name = it.Display_lang;
    // Baupläne und Rezepte sind keine Verbrauchsgueter, sie stehen nur
    // in derselben Klasse.
    if (/^(Recipe|Technique|Plans|Formula|Pattern|Schematic|Design):/i.test(name)) continue;
    consumables[kind].push({
      id: Number(it.ID), name,
      ilvl: Number(it.ItemLevel) || 0,
      q: Number(it.OverallQualityID) || 0,
      // "Hearty" ist der hoehere Rang - die Aura heisst genauso.
      rank: /^Hearty /i.test(name) ? 2 : 1,
    });
  }
  // Heiltrank oder Kampftrank?
  //
  // Die Unterklasse kennt den Unterschied nicht, beide heissen "Trank".
  // Die Wirkung trennt sie: Effekt 10 ist SPELL_EFFECT_HEAL. Ueber die
  // Wirkung und nicht ueber den Namen, denn "Refreshing Serum" heisst
  // nicht Heiltrank und ist einer.
  const HEAL_EFFECT = '10';
  const healSpells = new Set();
  for (const row of spellEffects) {
    if (row.Effect === HEAL_EFFECT) healSpells.add(Number(row.SpellID));
  }
  const healItems = new Set();
  for (const row of itemEffects) {
    if (healSpells.has(Number(row.SpellID))) {
      const itemID = itemByEffectID.get(row.ID);
      if (itemID) healItems.add(itemID);
    }
  }
  consumables.heal = [];
  consumables.potion = consumables.potion.filter((c) => {
    if (!healItems.has(c.id)) return true;
    consumables.heal.push(c);
    return false;
  });

  // Waffenoel oder Rune? Beide sitzen in Unterklasse 8 ("Sonstiges").
  // Ein Oel verzaubert die Waffe zeitweilig - Effekt 54 - und genau
  // daran erkennt man es. Archon fuehrt "Weapon Buff" als eigene
  // Tabelle; hier stand ein Oel mit 1 % unter einer Rune mit 100 %
  // und fiel aus dem Fenster.
  const oilSpells = new Set();
  for (const row of spellEffects) {
    if (row.Effect === ENCHANT_TEMPORARY) oilSpells.add(Number(row.SpellID));
  }
  const oilItems = new Set();
  for (const row of itemEffects) {
    if (oilSpells.has(Number(row.SpellID))) {
      const itemID = itemByEffectID.get(row.ID);
      if (itemID) oilItems.add(itemID);
    }
  }
  consumables.oil = [];
  consumables.other = consumables.other.filter((c) => {
    if (!oilItems.has(c.id)) return true;
    consumables.oil.push(c);
    return false;
  });
  console.log('Waffenoele:', consumables.oil.length, '| Sonstiges:', consumables.other.length);

  for (const list of Object.values(consumables)) {
    list.sort((a, b) => b.rank - a.rank || b.ilvl - a.ilvl || a.name.localeCompare(b.name));
  }
  console.log('Verbrauchsgueter: '
    + Object.entries(consumables).map(([k, v]) => `${v.length} ${k}`).join(', '));

  // --- Datei ----------------------------------------------------------
  const now = new Date();
  const stamp = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();

  const out = [];
  out.push('-- ERZEUGT von tools/build-catalog.js. Nicht von Hand aendern.');
  out.push('--');
  out.push('-- Quelle sind die DB2-Tabellen des Clients ueber wago.tools. Was hier');
  out.push('-- steht, ist nachpruefbar: jede ID kommt aus ItemSparse, jeder Kennwert');
  out.push('-- aus der Verzauberung, auf die der Gegenstand zeigt.');
  out.push('--');
  out.push('-- `id` ist die hoechste Handwerksstufe, `alt` die guenstigere darunter.');
  out.push('-- `power` ist der Skalierungswert: zwei Zeilen mit demselben Kennwert');
  out.push('-- unterscheiden sich genau darin, und nur deshalb kann die Oberflaeche');
  out.push('-- "stark" von "guenstig" trennen, ohne es zu raten.');
  out.push('');
  out.push('MetaCodex_Catalog = {');
  out.push(`  build = ${luaString(build)},`);
  out.push(`  expansion = ${expansion},`);
  out.push(`  builtOn = ${stamp},`);
  out.push('');
  out.push('  enchants = {');
  out.push(emitEnchants(enchants));
  out.push('  },');
  out.push('');
  out.push('  gems = {');
  for (const g of gems) {
    out.push(`    { id = ${g.id}, major = ${luaString(g.major)}, minor = ${luaString(g.minor)}, q = ${g.q}, ilvl = ${g.ilvl}, name = ${luaString(g.name)} },`);
  }
  out.push('  },');
  out.push('');
  out.push('  -- Was man kaufen kann. Die Anteile stehen NICHT hier, sondern in');
  out.push('  -- den Empfehlungen: dies ist der Bestand, jene die Beobachtung.');
  out.push('  -- Die englischen Bezeichner je Spec. Grundlage jeder Guide-Adresse;');
  out.push('  -- der Client nennt die Spec in seiner Sprache und taugt dafuer nicht.');
  out.push('  -- Woher ein Gegenstand kommt: Begegnung und Instanz, als IDs.');
  out.push('  -- Den Namen holt der Client, damit er in seiner Sprache steht.');
  out.push('  -- Set-Teil oder Handwerksstueck. Eigenschaft des Gegenstands,');
  out.push('  -- nicht der Beobachtung - deshalb hier und nicht bei den Anteilen.');
  out.push('  -- Bonus-ID je Stufendifferenz. Damit laesst sich ein Gegenstand');
  out.push('  -- auf einer anderen Stufe zeigen, mit richtigen Werten.');
  out.push('  levelDelta = {');
  for (const delta of Object.keys(levelDelta).map(Number).sort((a, b) => a - b)) {
    out.push(`    [${delta}] = ${levelDelta[delta]},`);
  }
  out.push('  },');
  out.push('');
  out.push('  -- Aufwertungspfade der laufenden Saison: Bonus-IDs in Rangfolge.');
  out.push('  -- Der Client rechnet daraus Stufe UND schreibt den Pfad ins Tooltip.');
  out.push('  -- PvP-Ware, am englischen Namen erkannt: Eroberung, Ehre, Handwerk.');
  out.push('  origins = {');
  for (const [id, kind] of [...origins.entries()].sort((a, b) => a[0] - b[0])) {
    out.push(`    [${id}] = ${luaString(kind)},`);
  }
  out.push('  },');
  out.push('');
  out.push('  -- Die Held-Baeume, in beiden Sprachen: der Client kann einen fremden');
  out.push('  -- Held-Baum nicht benennen, und der eigene ist nicht der einzige.');
  out.push('  subtrees = {');
  for (const [id, st] of Object.entries(subTrees).sort((a, b) => a[0] - b[0])) {
    out.push(`    [${id}] = { en = ${luaString(st.en)}, de = ${luaString(st.de)} },`);
  }
  out.push('  },');
  out.push('');
  out.push('  tracks = {');
  for (const t of tracks) {
    out.push(`    { path = ${t.path}, name = ${t.name}, lists = { ${t.lists.join(', ')} }`
      + (t.top ? `, top = ${t.top}` : '') + ' },');
  }
  out.push('  },');
  out.push('');
  // Welche Bonus-ID welche Zweitwerte setzt.
  //
  // Sechs Zeilen - mehr Paare gibt es aus vier Zweitwerten nicht. Das
  // Addon braucht sie zweimal: um zu sagen, WELCHE Werte auf einem
  // Handwerksstueck stehen, und um den Link zu bauen, mit dem das
  // Tooltip sie auch zeigt.
  out.push('  craftStats = {');
  for (const [list, keys] of [...statBonus.entries()].sort((a, b) => a[0] - b[0])) {
    out.push(`    [${list}] = { ${keys.map(luaString).join(', ')} },`);
  }
  out.push('  },');
  out.push('');
  out.push('  kinds = {');
  for (const [id, kind] of [...kinds.entries()].sort((a, b) => a[0] - b[0])) {
    out.push(`    [${id}] = ${luaString(kind)},`);
  }
  out.push('  },');
  out.push('');
  // Dungeon oder Schlachtzug, je Journal-Instanz. Eine Eigenschaft der
  // Instanz gehoert in den Katalog, nicht in den Sammler: der Sammler
  // kennt nur die Instanzen, in denen er gemessen hat, und eine, in der
  // niemand gemessen hat, fiele damit in "Sonstiges".
  // Die Handwerksstufen: je Zeichensatz die Stufe und ihr Zeichen,
  // je Gegenstand der Satz.
  out.push('  qualitySets = {');
  for (const [set, q] of Object.entries(qualitySets).sort((a, b) => a[0] - b[0])) {
    out.push(`    [${set}] = { tier = ${q.tier}, icon = ${luaString(q.icon)} },`);
  }
  out.push('  },');
  out.push('');
  out.push('  quality = {');
  for (const [id, set] of Object.entries(itemQuality).sort((a, b) => a[0] - b[0])) {
    out.push(`    [${id}] = ${set},`);
  }
  out.push('  },');
  out.push('');

  // Was zum laufenden Inhalt gehoert.
  out.push('  instCurrent = {');
  for (const id of Object.keys(instCurrent).sort((a, b) => a - b)) {
    out.push(`    [${id}] = true,`);
  }
  out.push('  },');
  out.push('');

  // Die Bosse je Schlachtzug, in der Reihenfolge des Journals.
  out.push('  bosses = {');
  for (const [inst, list] of Object.entries(bossesOf).sort((a, b) => a[0] - b[0])) {
    out.push(`    [${inst}] = { ${list.map((b) => b.id).join(', ')} },`);
  }
  out.push('  },');
  out.push('');

  out.push('  instKind = {');
  for (const [id, kind] of Object.entries(instKind).sort((a, b) => a[0] - b[0])) {
    out.push(`    [${id}] = ${luaString(kind)},`);
  }
  out.push('  },');
  out.push('');

  // Die Bonus-Liste, die einem Stueck seinen "Anlegen:"-Effekt gibt.
  out.push('  effectBonus = {');
  for (const [id, liste] of [...effectBonus.entries()].sort((a, b) => a[0] - b[0])) {
    out.push(`    [${id}] = ${liste},`);
  }
  out.push('  },');
  out.push('');

  // Was hergestellt wird - siehe oben, Flag statt Rezept.
  out.push('  crafted = {');
  for (const id of [...craftedGear].sort((a, b) => a - b)) {
    out.push(`    [${id}] = true,`);
  }
  out.push('  },');
  out.push('');

  // Die Teile des laufenden Tier-Sets.
  out.push('  tierNow = {');
  for (const id of [...tierNow].sort((a, b) => a - b)) {
    out.push(`    [${id}] = true,`);
  }
  out.push('  },');
  out.push('');

  out.push('  drops = {');
  for (const [itemID, where] of [...drops.entries()].sort((a, b) => a[0] - b[0])) {
    out.push(`    [${itemID}] = { enc = ${where.enc}, inst = ${where.inst} },`);
  }
  out.push('  },');
  out.push('');
  out.push('  specs = {');
  for (const sp of specs) {
    const stat = sp.stat ? `, stat = ${luaString(sp.stat)}` : '';
    const role = sp.role ? `, role = ${luaString(sp.role)}` : '';
    out.push(`    [${sp.id}] = { cls = ${luaString(sp.cls)}, spec = ${luaString(sp.spec)}${stat}${role} },`);
  }
  out.push('  },');
  out.push('');
  // Welche Verzauberung zu welchem Gegenstand gehoert.
  //
  // Im Link steht die SpellItemEnchantment-ID, im Katalog stehen
  // Gegenstaende. Ohne die Uebersetzung kann das Addon nur sagen, DASS
  // etwas drauf ist - nicht, ob es das Richtige ist. Genau das hat
  // gefehlt: auf der Hose sass eine andere Verzauberung, und die Zeile
  // sagte "bereits drauf".
  // Der Aufbau des Omnium-Folianten (Baum 1186): je Knoten seine Reihe,
  // ob er neben der Hauptspalte steht, und seine Runen.
  out.push('  folio = {');
  for (const n of folio) {
    out.push(`    { row = ${n.row}${n.side ? ', side = true' : ''}, spells = { ${n.spells.join(', ')} } },`);
  }
  out.push('  },');
  out.push('');
  out.push('  runeforge = {');
  for (const [enchID, spellID] of Object.entries(runeforges)) {
    out.push(`    [${enchID}] = ${spellID},`);
  }
  out.push('  },');
  out.push('');

  out.push('  weaponBuff = {');
  for (const [enchID, spellID] of Object.entries(weaponBuffs)) {
    out.push(`    [${enchID}] = ${spellID},`);
  }
  out.push('  },');
  out.push('');

  out.push('  enchantItem = {');
  for (const [enchID, itemID] of Object.entries(enchantMap)) {
    out.push(`    [${enchID}] = ${itemID},`);
  }
  out.push('  },');
  out.push('');

  // RASSEN.
  //
  // Fuer den Abschnitt "Rassen" (19. Oktober): welche Rasse die Besten
  // spielen, was sie in der Simulation bringt, und was sie kann. Das
  // Letzte steht in ChrRaceRacialAbility - dieselben Texte, die die
  // Charaktererstellung zeigt -, auf Englisch und Deutsch, denn der
  // Client kennt die Faehigkeiten fremder Rassen nicht.
  //
  // Spielbar ist, was eine Spielbarkeitsstelle hat und Faehigkeiten.
  // Eine Rasse mit Eintraegen fuer beide Seiten (Dracthyr, Irdene,
  // Haranir) und der Pandaren (Alliance 2) stehen auf beiden Seiten.
  const [racesEN, racesDE, racialEN, racialDE] = await Promise.all([
    db2('ChrRaces'), db2('ChrRaces', null, 'locale=deDE'),
    db2('ChrRaceRacialAbility'), db2('ChrRaceRacialAbility', null, 'locale=deDE'),
  ]);
  const raceDE = new Map(racesDE.map((r) => [r.ID, r.Name_lang]));
  // Eine Zeile je Text: ein Zeilenumbruch in einer Lua-Zeichenkette bricht den Katalog.
  const flach = (t) => String(t || "").replace(/\r?\n/g, " ").replace(/\s+/g, " ").trim();
  const deAbility = new Map(racialDE.map((r) => [r.ID, r]));
  const abilitiesOf = new Map();
  for (const a of racialEN) {
    const list = abilitiesOf.get(a.ChrRacesID) || [];
    list.push(a);
    abilitiesOf.set(a.ChrRacesID, list);
  }
  const raceByName = new Map();
  for (const r of racesEN) {
    if (!abilitiesOf.has(r.ID)) continue;
    if (!(Number(r.PlayableRaceBit) >= 0)) continue;
    const name = r.Name_lang;
    const side = Number(r.Alliance) === 0 ? 'alliance' : Number(r.Alliance) === 1 ? 'horde' : 'both';
    const known = raceByName.get(name);
    if (known) {
      known.ids.push(Number(r.ID));
      if (known.side !== side) known.side = 'both';
      continue;
    }
    raceByName.set(name, {
      id: Number(r.ID), ids: [Number(r.ID)], name, nameDE: raceDE.get(r.ID) || name, side,
      abilities: (abilitiesOf.get(r.ID) || [])
        .sort((x, y) => Number(x._Order) - Number(y._Order))
        .map((a) => {
          const de = deAbility.get(a.ID) || {};
          return {
            icon: Number(a.Icon) || 0,
            en: flach(a.Name_lang), de: flach(de.Name_lang || a.Name_lang),
            enDesc: flach(a.Description_lang), deDesc: flach(de.Description_lang || a.Description_lang),
          };
        }),
    });
  }
  out.push('  races = {');
  for (const r of raceByName.values()) {
    out.push(`    [${r.id}] = { name = ${luaString(r.name)}, nameDE = ${luaString(r.nameDE)}, side = "${r.side}",`);
    out.push(`      ids = { ${r.ids.join(', ')} },`);
    out.push('      abilities = {');
    for (const a of r.abilities) {
      out.push(`        { icon = ${a.icon}, en = ${luaString(a.en)}, de = ${luaString(a.de)},`);
      out.push(`          enDesc = ${luaString(a.enDesc)}, deDesc = ${luaString(a.deDesc)} },`);
    }
    out.push('      },');
    out.push('    },');
  }
  out.push('  },');
  out.push('');
  // Und fuer die Sammler: englischer Name -> Nummer und Seite. raider.io
  // und bloodmallet nennen Rassen beim englischen Namen.
  fs.writeFileSync(path.join(BASE, 'tools', 'data', 'races.json'), JSON.stringify(
    Object.fromEntries([...raceByName.values()].map((r) => [r.name, { id: r.id, side: r.side }])),
    null, 1), 'utf8');
  console.log('Rassen:', raceByName.size);

  out.push('  consumables = {');
  for (const [kind, list] of Object.entries(consumables)) {
    if (!list.length) continue;
    out.push(`    ${kind} = {`);
    for (const c of list) {
      out.push(`      { id = ${c.id}, rank = ${c.rank}, q = ${c.q}, name = ${luaString(c.name)} },`);
    }
    out.push('    },');
  }
  out.push('  },');
  out.push('}');
  out.push('');

  const file = path.join(BASE, 'MetaCodex_Data', 'Catalog.lua');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, out.join('\n'), 'utf8');

  // Und zuletzt alles uebrige, was ueberhaupt verzaubert.
  //
  // Die Karte wurde bis hierher nur aus den Platz-Gruppen gefuellt -
  // Kopf, Schultern, Brust und so fort. Ein Waffenoel gehoert in keine
  // davon, und genau deshalb fehlte "Weapon Buff", das Archon zeigt:
  // seine Verzauberungs-ID stand in keiner Karte, obwohl die Logs sie
  // meldeten.
  //
  // Die Gruppen gewinnen, wo sie etwas wissen: sie kennen den hoechsten
  // Handwerksrang, dieser Durchgang nur den Gegenstand selbst.
  let extra = 0;
  for (const [itemID, enchIDs] of enchantsByItem) {
    for (const enchID of enchIDs) {
      if (enchantMap[enchID]) continue;
      enchantMap[enchID] = itemID;
      extra++;
    }
  }
  console.log('Verzauberungs-IDs zusaetzlich ueber die Wirkung:', extra);

  const mapDir = path.join(BASE, 'tools', 'data');
  fs.mkdirSync(mapDir, { recursive: true });
  // --- Namenskarte der Talente, fuer die Sammler ---------------------
  //
  // Nur Talentzauber, nicht alle 400 000: TraitDefinition (Talentbaum)
  // und PvpTalent. Gleiche Namen ueber Klassen hinweg loest der Sammler
  // auf - er weiss, welche Zauber die Spec wirklich spielt.
  const nameOf = new Map(spellNames.map((r) => [Number(r.ID), r.Name_lang]));
  const talentNames = {};
  for (const row of traitDefs) {
    const id = Number(row.SpellID);
    if (!id) continue;
    const name = (row.OverrideName_lang || '').trim() || nameOf.get(id);
    if (name) talentNames[id] = name;
  }
  const pvpBySpec = {};
  for (const row of pvpTalents) {
    const id = Number(row.SpellID), spec = Number(row.SpecID);
    if (!id || !spec) continue;
    const name = nameOf.get(id);
    if (name) talentNames[id] = name;
    (pvpBySpec[spec] = pvpBySpec[spec] || []).push(id);
  }
  fs.writeFileSync(path.join(mapDir, 'trait-map.json'), JSON.stringify({
    build, trees: treesOut, treeBySpec, subTrees,
  }), 'utf8');
  console.log('Talentbaeume:', Object.keys(treesOut).length, '| Speccs mit Baum:', Object.keys(treeBySpec).length, '| Held-Baeume:', Object.keys(subTrees).length);
  fs.writeFileSync(path.join(mapDir, 'journal-drops.json'), JSON.stringify(journalAll), 'utf8');

  // Bosse und Instanzen unter ihrem englischen Namen.
  //
  // Warcraft Logs nennt Zone und Begegnung englisch, und so standen sie
  // auch im deutschen Fenster: "Nek'zali the Soulcoiler" statt des
  // Namens, den der Spieler im Spiel liest. Mit der Journal-ID holt das
  // Addon den Namen beim Client - dieselbe Regel wie ueberall hier:
  // IDs wandern, Namen kommen von dort, wo sie hingehoeren.
  //
  // Die Karte traegt nebenbei die Instanz je Boss, und damit weiss der
  // Zusammenbau auch ohne den Sammler, welcher Boss zu welchem Raid
  // gehoert.
  const journalNames = { encounters: {}, instances: {} };
  for (const row of journalInstances) {
    const name = row.Name_lang;
    if (name) journalNames.instances[name] = Number(row.ID);
  }
  for (const row of journalEncounters) {
    const name = row.Name_lang;
    if (!name) continue;
    journalNames.encounters[name] = {
      enc: Number(row.ID), inst: Number(row.JournalInstanceID) || 0,
      // Die Reihenfolge im Raid. Alphabetisch waere sie sonst, und zwar
      // alphabetisch nach dem ENGLISCHEN Namen - eine Liste, die weder
      // der Reihenfolge im Spiel noch dem deutschen Alphabet folgt.
      order: Number(row.OrderIndex) || 0,
    };
  }
  fs.writeFileSync(path.join(mapDir, 'journal-names.json'),
    JSON.stringify(journalNames), 'utf8');
  console.log(`  Journalnamen: ${Object.keys(journalNames.encounters).length} Begegnungen, `
    + `${Object.keys(journalNames.instances).length} Instanzen`);
  console.log('Journal gesamt:', Object.keys(journalAll).length, 'Gegenstaende');
  fs.writeFileSync(path.join(mapDir, 'talent-map.json'), JSON.stringify({
    build, names: talentNames, pvp: pvpBySpec,
  }, null, 1), 'utf8');
  console.log('Talentnamen:', Object.keys(talentNames).length,
    '| PvP-Talente je Spec:', Object.keys(pvpBySpec).length, 'Speccs');

  const mapFile = path.join(mapDir, 'enchant-map.json');
  fs.writeFileSync(mapFile, JSON.stringify(enchantMap, null, 1), 'utf8');
  // Auch fuer die Sammler: was keine Rolle ist, aber trotzdem auf der
  // Waffe sitzt.
  fs.writeFileSync(path.join(mapDir, 'runeforge-map.json'),
    JSON.stringify(runeforges, null, 1), 'utf8');
  // Und was zeitweilig darauf liegt, ohne dass man es kaufen kann:
  // Flammenzunge, Windfury, die Gifte des Schurken.
  fs.writeFileSync(path.join(mapDir, 'weaponbuff-map.json'),
    JSON.stringify(weaponBuffs, null, 1), 'utf8');
  console.log('geschrieben: ' + mapFile + ' (' + Object.keys(enchantMap).length + ' IDs)');

  const count = Object.values(enchants).reduce((n, l) => n + l.length, 0);
  console.log(`geschrieben: ${file}`);
  console.log(`  ${count} Verzauberungen, ${gems.length} Steine`);
})().catch((err) => {
  console.error('Fehlgeschlagen:', err.message);
  process.exit(1);
});
