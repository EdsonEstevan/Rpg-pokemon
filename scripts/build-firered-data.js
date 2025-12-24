/*
 * Build-time data generator for FireRed/LeafGreen from PokéAPI v2.
 * Outputs JSON files into src/data/firered/generated/ for runtime usage (no network at runtime).
 */

import fs from 'fs/promises';
import path from 'path';

const POKEAPI = 'https://pokeapi.co/api/v2';
const START_ID = 1;
const END_ID = 151; // Kanto
const VERSION_GROUP = 'firered-leafgreen';
const LEARN_METHOD = 'level-up';
const MACHINE_LEARN_METHOD = 'machine';
const OUTPUT_DIR = path.join(process.cwd(), 'src', 'data', 'firered', 'generated');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Fetch failed ${res.status} for ${url}`);
  }
  return res.json();
}

async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true });
}

const normalizeMachineId = (itemName) => {
  if (!itemName) return null;
  const base = itemName.split('-')[0];
  if (!base) return null;
  const lowered = base.toLowerCase();
  if (!lowered.startsWith('tm') && !lowered.startsWith('hm')) {
    return null;
  }
  return lowered;
};

async function buildSpeciesAndLearnsets() {
  const species = [];
  const learnsets = [];
  const moveIds = new Set();
  const machineMoveMap = new Map();

  for (let id = START_ID; id <= END_ID; id += 1) {
    const pokemon = await fetchJson(`${POKEAPI}/pokemon/${id}`);
    const speciesData = await fetchJson(`${POKEAPI}/pokemon-species/${id}`);

    species.push({
      id: pokemon.id,
      name: pokemon.name,
      types: pokemon.types
        .sort((a, b) => a.slot - b.slot)
        .map((t) => t.type.name),
      baseStats: {
        hp: statValue(pokemon.stats, 'hp'),
        attack: statValue(pokemon.stats, 'attack'),
        defense: statValue(pokemon.stats, 'defense'),
        specialAttack: statValue(pokemon.stats, 'special-attack'),
        specialDefense: statValue(pokemon.stats, 'special-defense'),
        speed: statValue(pokemon.stats, 'speed'),
      },
      catchRate: speciesData.capture_rate ?? null,
      abilities: pokemon.abilities
        .filter((entry) => !entry.is_hidden)
        .filter((entry) => entry.slot === 1 || entry.slot === 2)
        .map((entry) => ({ abilityId: entry.ability?.name, slot: entry.slot, isHidden: false })),
    });

    const { levelMoves, machineMoves } = collectMoves(pokemon.moves);
    learnsets.push({ speciesId: pokemon.id, moves: levelMoves });
    levelMoves.forEach((entry) => moveIds.add(entry.moveId));

    machineMoveMap.set(pokemon.name, machineMoves);
    machineMoves.forEach((moveId) => moveIds.add(moveId));

    await sleep(50); // be gentle
  }

  return { species, learnsets, moveIds, machineMoveMap };
}

function statValue(stats, name) {
  return stats.find((s) => s.stat.name === name)?.base_stat ?? 0;
}

function collectMoves(moves) {
  const levelCollected = new Map();
  const machineCollected = new Set();

  for (const entry of moves) {
    const details = entry.version_group_details.filter((d) => d.version_group?.name === VERSION_GROUP);
    if (!details.length) continue;

    const levelDetails = details.filter((d) => d.move_learn_method?.name === LEARN_METHOD);
    if (levelDetails.length) {
      const minLevel = Math.min(...levelDetails.map((d) => d.level_learned_at || 1));
      const existing = levelCollected.get(entry.move.name);
      if (!existing || minLevel < existing.level) {
        levelCollected.set(entry.move.name, { level: minLevel, moveId: entry.move.name });
      }
    }

    const machineDetails = details.filter((d) => d.move_learn_method?.name === MACHINE_LEARN_METHOD);
    if (machineDetails.length) {
      machineCollected.add(entry.move.name);
    }
  }

  return {
    levelMoves: Array.from(levelCollected.values()).sort((a, b) => a.level - b.level),
    machineMoves: Array.from(machineCollected.values()).sort(),
  };
}

async function buildMoves(moveIds) {
  const moves = [];
  for (const moveId of moveIds) {
    const move = await fetchJson(`${POKEAPI}/move/${moveId}`);
    moves.push({
      id: move.name,
      name: move.name,
      type: move.type.name,
      power: move.power,
      accuracy: move.accuracy,
      pp: move.pp,
      category: move.damage_class?.name === 'status' ? 'status' : move.damage_class?.name === 'special' ? 'special' : 'physical',
    });
    await sleep(30);
  }
  return moves;
}

async function buildMachines() {
  const index = await fetchJson(`${POKEAPI}/machine?limit=2000`);
  const machines = [];
  const moveToMachine = new Map();
  const urls = index.results?.map((r) => r.url).filter(Boolean) ?? [];

  for (const url of urls) {
    const machine = await fetchJson(url);
    if (machine.version_group?.name !== VERSION_GROUP) {
      continue;
    }

    const machineId = normalizeMachineId(machine.item?.name);
    if (!machineId) continue;

    const moveId = machine.move?.name;
    const kind = machineId.startsWith('tm') ? 'tm' : 'hm';
    machines.push({ itemId: machineId, name: machineId.toUpperCase(), moveId, kind });

    if (moveId && !moveToMachine.has(moveId)) {
      moveToMachine.set(moveId, machineId);
    }

    await sleep(20);
  }

  machines.sort((a, b) => a.itemId.localeCompare(b.itemId));
  return { machines, moveToMachine };
}

function buildTmHmCompat(machineMoveMap, moveToMachine) {
  const compat = {};

  for (const [speciesName, moveList] of machineMoveMap.entries()) {
    const tm = [];
    const hm = [];
    for (const moveId of moveList ?? []) {
      const machineId = moveToMachine.get(moveId);
      if (!machineId) continue;
      if (machineId.startsWith('tm')) tm.push(machineId);
      else if (machineId.startsWith('hm')) hm.push(machineId);
    }
    compat[speciesName] = {
      tm: Array.from(new Set(tm)).sort(),
      hm: Array.from(new Set(hm)).sort(),
    };
  }

  return compat;
}

async function buildLevelEvolutions(speciesList) {
  const evolutions = [];
  const seenChains = new Set();
  const nameToId = new Map(speciesList.map((s) => [s.name, s.id]));

  for (const spec of speciesList) {
    if (!spec || !spec.id) continue;
    const speciesData = await fetchJson(`${POKEAPI}/pokemon-species/${spec.id}`);
    const chainUrl = speciesData.evolution_chain?.url;
    if (!chainUrl || seenChains.has(chainUrl)) continue;
    seenChains.add(chainUrl);

    const chain = await fetchJson(chainUrl);
    traverseLevelChain(chain.chain, null, evolutions, nameToId);
    await sleep(50);
  }

  // dedupe
  const uniq = new Map();
  for (const evo of evolutions) {
    uniq.set(`${evo.from}-${evo.to}`, evo);
  }
  return Array.from(uniq.values());
}

function traverseLevelChain(node, parent, evolutions, nameToId) {
  if (!node) return;
  const currentId = nameToId.get(node.species.name);
  if (parent && currentId) {
    const levelDetails = node.evolution_details?.find((d) => d.trigger?.name === 'level-up' && d.min_level);
    if (levelDetails?.min_level) {
      evolutions.push({ from: parent, to: currentId, level: levelDetails.min_level });
    }
  }
  const fromId = currentId ?? parent;
  for (const child of node.evolves_to ?? []) {
    traverseLevelChain(child, fromId, evolutions, nameToId);
  }
}

async function buildTriggeredEvolutions(speciesList) {
  const evolutions = {};
  const seenChains = new Set();
  const nameToId = new Map(speciesList.map((s) => [s.name, s.id]));

  for (const spec of speciesList) {
    if (!spec || !spec.id) continue;
    const speciesData = await fetchJson(`${POKEAPI}/pokemon-species/${spec.id}`);
    const chainUrl = speciesData.evolution_chain?.url;
    if (!chainUrl || seenChains.has(chainUrl)) continue;
    seenChains.add(chainUrl);

    const chain = await fetchJson(chainUrl);
    traverseTriggeredChain(chain.chain, null, evolutions, nameToId);
    await sleep(50);
  }

  return evolutions;
}

function traverseTriggeredChain(node, parentId, evolutions, nameToId) {
  if (!node) return;
  const currentId = nameToId.get(node.species.name) ?? null;

  if (parentId && currentId && Array.isArray(node.evolution_details)) {
    for (const detail of node.evolution_details) {
      const trigger = detail?.trigger?.name;
      if (trigger !== 'use-item' && trigger !== 'trade') continue;

      const list = evolutions[parentId] ?? [];

      if (trigger === 'use-item') {
        const itemId = detail.item?.name;
        if (!itemId) continue;
        const key = `${trigger}-${itemId}-${currentId}`;
        const already = list.find((rule) => `${rule.trigger}-${rule.itemId ?? ''}-${rule.to}` === key);
        if (!already) {
          list.push({ trigger: 'use-item', itemId, to: currentId });
        }
      }

      if (trigger === 'trade') {
        const key = `${trigger}-${currentId}`;
        const already = list.find((rule) => rule.trigger === 'trade' && rule.to === currentId);
        if (!already) {
          list.push({ trigger: 'trade', to: currentId });
        }
      }

      evolutions[parentId] = list;
    }
  }

  const nextParent = currentId ?? parentId;
  for (const child of node.evolves_to ?? []) {
    traverseTriggeredChain(child, nextParent, evolutions, nameToId);
  }
}

async function writeJson(filename, data) {
  const filePath = path.join(OUTPUT_DIR, filename);
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf8');
  console.log('Wrote', filePath);
}

async function main() {
  await ensureDir(OUTPUT_DIR);
  console.log('Fetching species and learnsets...');
  const { species, learnsets, moveIds, machineMoveMap } = await buildSpeciesAndLearnsets();

  console.log('Fetching moves...');
  const moves = await buildMoves(moveIds);

  console.log('Fetching machines...');
  const { machines, moveToMachine } = await buildMachines();

  console.log('Fetching item/trade evolutions...');
  const itemEvolutions = await buildTriggeredEvolutions(species);

  console.log('Fetching level evolutions...');
  const evolutions = await buildLevelEvolutions(species);

  await writeJson('species.json', species);
  await writeJson('moves.json', moves);
  await writeJson('learnsets.json', learnsets);
  await writeJson('evolutions.json', itemEvolutions);
  await writeJson('level-evolutions.json', evolutions);
  await writeJson('machines.json', machines);
  await writeJson('tmhm_compat.json', buildTmHmCompat(machineMoveMap, moveToMachine));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});