
const $ = id => document.getElementById(id);

const game = {
  gold: 0, gems: 100, level: 1, exp: 0, stage: 1,
  attack: 10, defense: 2, maxHp: 100, hp: 100,
  enemyHp: 50, enemyMaxHp: 50,
  enemyName: "スライム", enemyArt: "🟢",
  lastMessage: "勇者が冒険を始めた！",
  kills: 0,
  weapon: null,
  armor: null,
  inventory: [],
  rebirth: 0,
  bonusAttack: 0,
  bonusDefense: 0
};

const enemies = [
  { name: "スライム", art: "🟢", hp: 50, attack: 5, gold: 10 },
  { name: "ゴブリン", art: "👺", hp: 90, attack: 9, gold: 18 },
  { name: "オオカミ", art: "🐺", hp: 150, attack: 14, gold: 30 },
  { name: "スケルトン", art: "💀", hp: 240, attack: 20, gold: 45 },
  { name: "ドラゴン", art: "🐉", hp: 500, attack: 35, gold: 100 }
];

const rarities = [
  { name: "N", color: "#b7bdc9", weight: 45, multiplier: 1 },
  { name: "R", color: "#57a9ff", weight: 30, multiplier: 2 },
  { name: "SR", color: "#b77aff", weight: 16, multiplier: 4 },
  { name: "SSR", color: "#ffc64d", weight: 7, multiplier: 8 },
  { name: "UR", color: "#ff718b", weight: 2, multiplier: 16 }
];

let saveTimer = 0;

function currentEnemy() {
  return enemies[Math.min(Math.floor((game.stage - 1) / 5), enemies.length - 1)];
}

function spawnEnemy() {
  const base = currentEnemy();
  const multiplier = 1 + (game.stage - 1) * 0.22;
  game.enemyName = base.name;
  game.enemyArt = base.art;
  game.enemyMaxHp = Math.floor(base.hp * multiplier);
  game.enemyHp = game.enemyMaxHp;
}

function getAttack() {
  return 10 + (game.level - 1) * 3 +
    (game.weapon?.power || 0) + game.bonusAttack;
}

function getDefense() {
  return 2 + (game.level - 1) +
    (game.armor?.power || 0) + game.bonusDefense;
}

function getMaxHp() {
  return 100 + (game.level - 1) * 15 +
    (game.armor?.hp || 0) + game.rebirth * 50;
}

function gainExp(amount) {
  game.exp += amount;
  while (game.exp >= game.level * 20) {
    game.exp -= game.level * 20;
    game.level++;
    game.hp = getMaxHp();
    game.lastMessage = `レベルアップ！ Lv.${game.level}`;
  }
}

function attackEnemy() {
  const damage = Math.max(1, getAttack() - Math.floor(game.stage * 0.5));
  game.enemyHp = Math.max(0, game.enemyHp - damage);
  if (game.enemyHp <= 0) defeatEnemy();
  else game.lastMessage = `勇者の攻撃！ ${damage} ダメージ！`;
}

function enemyAttack() {
  const enemy = currentEnemy();
  const damage = Math.max(1,
    Math.floor(enemy.attack * (1 + (game.stage - 1) * 0.12))
    - getDefense()
  );
  game.hp = Math.max(0, game.hp - damage);
  if (game.hp <= 0) {
    game.hp = getMaxHp();
    game.lastMessage = "勇者は倒れた… HPが回復した！";
  } else {
    game.lastMessage = `敵の攻撃！ ${damage} ダメージ！`;
  }
}

function defeatEnemy() {
  const enemy = currentEnemy();
  game.gold += Math.floor(enemy.gold * (1 + (game.stage - 1) * 0.1));
  game.gems += 1;
  game.kills++;
  gainExp(10 + game.stage * 2);
  game.lastMessage = `${game.enemyName}を撃破！`;
  game.stage++;
  spawnEnemy();
}

function rollRarity() {
  let number = Math.random() * 100;
  for (const rarity of rarities) {
    number -= rarity.weight;
    if (number < 0) return rarity;
  }
  return rarities[0];
}

function summon() {
  if (game.gems < 10) {
    game.lastMessage = "宝石が足りません！";
    updateScreen();
    return;
  }

  game.gems -= 10;
  const rarity = rollRarity();
  const weapon = {
    id: Date.now() + Math.random(),
    name: `${rarity.name}の剣`,
    rarity: rarity.name,
    color: rarity.color,
    power: Math.floor(5 * rarity.multiplier),
    hp: 0,
    type: "weapon"
  };

  game.inventory.push(weapon);
  game.lastMessage = `${rarity.name}装備「${weapon.name}」を獲得！`;
  saveGame();
  updateScreen();
  showEquipment();
}

function equipItem(id) {
  const item = game.inventory.find(item => item.id === id);
  if (!item) return;

  if (item.type === "weapon") game.weapon = item;
  if (item.type === "armor") game.armor = item;

  game.hp = Math.min(game.hp, getMaxHp());
  game.lastMessage = `${item.name}を装備した！`;
  saveGame();
  updateScreen();
  showEquipment();
}

function rebirth() {
  if (game.level < 10) {
    game.lastMessage = "転生にはレベル10が必要です！";
    updateScreen();
    return;
  }

  game.rebirth++;
  game.level = 1;
  game.exp = 0;
  game.stage = 1;
  game.gold = 0;
  game.weapon = null;
  game.armor = null;
  game.inventory = [];
  game.bonusAttack += 10;
  game.bonusDefense += 3;
  game.hp = getMaxHp();
  spawnEnemy();
  game.lastMessage = "転生成功！永久能力が上昇した！";
  saveGame();
  updateScreen();
  showRebirth();
}

function updateScreen() {
  $("gold").textContent = Math.floor(game.gold);
  $("gems").textContent = game.gems;
  $("stage").textContent = `STAGE ${game.stage}`;
  $("enemyName").textContent = game.enemyName;
  $("enemyLabel").textContent = game.enemyName;
  $("enemyArt").textContent = game.enemyArt;
  $("level").textContent = `Lv.${game.level}`;
  $("exp").textContent = `EXP ${game.exp} / ${game.level * 20}`;
  $("attack").textContent = getAttack();
  $("defense").textContent = getDefense();
  $("maxHp").textContent = getMaxHp();
  $("critical").textContent = "5%";
  $("heroHp").textContent = `${game.hp} / ${getMaxHp()}`;
  $("enemyHp").textContent = `${game.enemyHp} / ${game.enemyMaxHp}`;
  $("heroHpBar").style.width = `${game.hp / getMaxHp() * 100}%`;
  $("enemyHpBar").style.width = `${game.enemyHp / game.enemyMaxHp * 100}%`;
  $("expBar").style.width = `${game.exp / (game.level * 20) * 100}%`;
  $("battleMessage").textContent = game.lastMessage;
}

function saveGame() {
  localStorage.setItem("houchiYushaSave", JSON.stringify(game));
}

function loadGame() {
  const saved = localStorage.getItem("houchiYushaSave");
  if (!saved) {
    spawnEnemy();
    return;
  }

  try {
    const data = JSON.parse(saved);
    Object.assign(game, data);
    if (!Array.isArray(game.inventory)) game.inventory = [];
    if (game.weapon) game.weapon = game.inventory.find(i => i.id === game.weapon.id) || game.weapon;
    if (game.armor) game.armor = game.inventory.find(i => i.id === game.armor.id) || game.armor;
  } catch (error) {
    console.error("セーブデータ読み込みエラー", error);
    spawnEnemy();
  }
}

function battleTick() {
  attackEnemy();
  if (game.enemyHp > 0) enemyAttack();
  updateScreen();
  saveTimer++;
  if (saveTimer >= 10) {
    saveGame();
    saveTimer = 0;
  }
}

function showEquipment() {
  const content = $("content");
  content.innerHTML = `
    <div class="section-title">🛡️ 装備管理</div>
    <p>武器：${game.weapon?.name || "なし"}</p>
    <p>防具：${game.armor?.name || "なし"}</p>
    <p>攻撃力：${getAttack()} / 防御力：${getDefense()}</p>
    <hr>
    <h3>所持装備 (${game.inventory.length})</h3>
    <div id="inventoryList"></div>
  `;

  const list = $("inventoryList");
  if (game.inventory.length === 0) {
    list.textContent = "装備を持っていません。召喚で手に入れよう！";
    return;
  }

  game.inventory.forEach(item => {
    const row = document.createElement("div");
    row.style.cssText = "padding:10px;margin-top:8px;background:#111b31;border-radius:9px;border:1px solid #53688f;";
    const name = document.createElement("strong");
    name.textContent = `${item.name}（攻撃 +${item.power}）`;
    name.style.color = item.color;
    const button = document.createElement("button");
    button.textContent = "装備する";
    button.style.cssText = "float:right;padding:6px 10px;border-radius:7px;border:0;background:#98743b;color:white;cursor:pointer;";
    button.addEventListener("click", () => equipItem(item.id));
    row.append(name, button);
    list.appendChild(row);
  });
}

function showGacha() {
  $("content").innerHTML = `
    <div class="section-title">🎁 装備召喚</div>
    <p>10宝石で武器を1つ召喚できます。</p>
    <p>N 45% / R 30% / SR 16% / SSR 7% / UR 2%</p>
    <p>現在の宝石：${game.gems}</p>
    <button id="summonButton" style="margin-top:15px;padding:13px 20px;border:0;border-radius:10px;background:#a77a35;color:white;font-weight:bold;cursor:pointer;">10宝石で召喚！</button>
  `;
  $("summonButton").addEventListener("click", summon);
}

function showRebirth() {
  $("content").innerHTML = `
    <div class="section-title">🔄 転生</div>
    <p>転生回数：${game.rebirth}</p>
    <p>転生するとレベル・ステージ・所持装備がリセットされます。</p>
    <p>永久攻撃力 +10、防御力 +3 を獲得します。</p>
    <p>必要レベル：10</p>
    <button id="rebirthButton" style="margin-top:15px;padding:13px 20px;border:0;border-radius:10px;background:#7655a8;color:white;font-weight:bold;cursor:pointer;">転生する</button>
  `;
  $("rebirthButton").addEventListener("click", rebirth);
}

function setupMenu() {
  document.querySelectorAll(".menu-button").forEach(button => {
    button.addEventListener("click", () => {
      document.querySelectorAll(".menu-button").forEach(item => item.classList.remove("active"));
      button.classList.add("active");

      if (button.dataset.tab === "battle") {
        $("content").innerHTML = `
          <div class="section-title">冒険の記録</div>
          <p>撃破数：${game.kills}体</p>
          <p>勇者は自動で戦い続けています。</p>
        `;
      }
      if (button.dataset.tab === "equipment") showEquipment();
      if (button.dataset.tab === "gacha") showGacha();
      if (button.dataset.tab === "rebirth") showRebirth();
    });
  });
}

loadGame();
if (!game.enemyHp || !game.enemyMaxHp) spawnEnemy();
setupMenu();
updateScreen();
setInterval(battleTick, 1000);
window.addEventListener("beforeunload", saveGame);


