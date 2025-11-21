// CONFIGURATION
const GAME_ID = "hive_nexus_rpg_v1";
const API_URL = `https://hafsql-api.mahdiyari.info/operations/custom_json/${GAME_ID}`;

// GAME STATE
let player = {
  username: "",
  level: 1,
  xp: 0,
  xpToNext: 100,
  hp: 100,
  maxHp: 100,
  gold: 0.0,
  atk: 1,
  def: 1,
  stage: 1,
  miningLevel: 0,
  autoAtkLevel: 0,
  isAutoAtkActive: false,
  autoHealLevel: 0,
  prestige: 1.0,
  rebornCount: 0,
};
let currentEnemy = null;
let gameLoopInterval = null;

const enemies = [
  { name: "Bug", emoji: "🐛", hp: 30, xp: 10, gold: 5, dmg: 2 },
  { name: "Glitch", emoji: "👾", hp: 60, xp: 20, gold: 12, dmg: 5 },
  { name: "Firewall", emoji: "🧱", hp: 120, xp: 45, gold: 25, dmg: 8 },
  { name: "Ghost", emoji: "👻", hp: 250, xp: 80, gold: 50, dmg: 15 },
  { name: "Daemon", emoji: "👺", hp: 550, xp: 130, gold: 80, dmg: 20 },
  { name: "IA Core", emoji: "🤖", hp: 1000, xp: 500, gold: 200, dmg: 30 },
  { name: "Alien", emoji: "👽", hp: 1300, xp: 600, gold: 300, dmg: 35 },
  {
    name: "Corruptor de Memória",
    emoji: "🧠",
    hp: 1800,
    xp: 900,
    gold: 450,
    dmg: 40,
  },
  {
    name: "Lorde do Código Sombrio",
    emoji: "💀",
    hp: 2500,
    xp: 1200,
    gold: 600,
    dmg: 50,
  },
  {
    name: "Sentinela Quântica",
    emoji: "🛰️",
    hp: 3300,
    xp: 1600,
    gold: 800,
    dmg: 65,
  },
  {
    name: "Colosso Nuclear",
    emoji: "☢️",
    hp: 4200,
    xp: 2000,
    gold: 1000,
    dmg: 80,
  },
  {
    name: "Parasita Dimensional",
    emoji: "🌀",
    hp: 5500,
    xp: 2700,
    gold: 1300,
    dmg: 95,
  },
  {
    name: "Titã Cibernético",
    emoji: "🦾",
    hp: 7000,
    xp: 3500,
    gold: 1700,
    dmg: 110,
  },
  {
    name: "Deus do Vazio Digital",
    emoji: "🌑",
    hp: 9000,
    xp: 5000,
    gold: 2200,
    dmg: 130,
  },
];

// --- UTILITY & UI FUNCTIONS (DEFINED FIRST) ---

function log(msg, cls = "") {
  const el = document.getElementById("game-log");
  if (!el) return;
  const d = document.createElement("div");
  d.className = `log-entry ${cls}`;
  d.innerText = `> ${msg}`;
  el.appendChild(d);
  el.scrollTop = el.scrollHeight;
}

function clearLog() {
  const el = document.getElementById("game-log");
  if (el) el.innerHTML = "";
}

function showFloatingText(txt, col) {
  const c = document.getElementById("dmg-popup-container");
  if (!c) return;
  const e = document.createElement("div");
  e.innerText = `-${txt}`;
  e.className = `absolute ${
    col === "purple" ? "text-2xl" : "text-4xl"
  } font-bold text-${col}-500 shadow-black drop-shadow-md`;
  e.style.left = `${50 + (Math.random() * 30 - 15)}%`;
  e.style.top = `${40 + (Math.random() * 30 - 15)}%`;
  c.appendChild(e);
  requestAnimationFrame(() => {
    e.style.transform = `translateY(-80px) scale(1.2)`;
    e.style.opacity = "0";
    e.style.transition = "all 0.5s";
  });
  setTimeout(() => e.remove(), 500);
}

function animateGoldTicker() {
  const goldEl = document.getElementById("display-gold");
  if (goldEl) {
    goldEl.classList.remove("ticking");
    void goldEl.offsetWidth;
    goldEl.classList.add("ticking");
  }
}

function updateEnemyUI() {
  if (!currentEnemy) return;
  const nameEl = document.getElementById("enemy-name");
  const emojiEl = document.getElementById("enemy-emoji");
  const hpBar = document.getElementById("enemy-hp-bar");
  const hpText = document.getElementById("enemy-hp-text");

  if (nameEl) nameEl.innerText = currentEnemy.name.toUpperCase();
  if (emojiEl) emojiEl.innerText = currentEnemy.emoji;
  if (hpBar && hpText) {
    const hpPct = (currentEnemy.hp / currentEnemy.maxHp) * 100;
    hpBar.style.width = `${hpPct}%`;
    hpText.innerText = `${currentEnemy.hp}/${currentEnemy.maxHp}`;
  }
}

function updateUI() {
  const p = player.prestige;

  // HELPER TO SAFELY SET TEXT
  const setTxt = (id, txt) => {
    const el = document.getElementById(id);
    if (el) el.innerText = txt;
  };

  setTxt("display-lvl", player.level);
  setTxt("display-gold", player.gold.toFixed(1));
  setTxt("display-prestige", p.toFixed(2) + "x");

  setTxt("lvl-atk", player.atk);
  setTxt("atk-mult-display", `(${Math.floor(player.atk * p)})`);

  setTxt("lvl-def", player.def);
  setTxt("def-mult-display", `(${Math.floor(player.def * p)})`);

  setTxt("lvl-hp", player.maxHp);

  setTxt("lvl-miner-rate", (player.miningLevel * 0.1 * p).toFixed(1));
  setTxt("miner-mult-display", p > 1 ? `(${p.toFixed(1)}x)` : "");

  const xpPct = Math.min(100, (player.xp / player.xpToNext) * 100);
  const xpBar = document.getElementById("xp-bar");
  if (xpBar) xpBar.style.width = `${xpPct}%`;
  setTxt("display-xp-text", `${player.xp}/${player.xpToNext}`);

  const maxH = Math.floor(player.maxHp * p);
  const hpPct = Math.max(0, (player.hp / maxH) * 100);
  const bar = document.getElementById("battle-hp-bar");
  if (bar) {
    bar.style.width = `${hpPct}%`;
    bar.className = `h-full w-full transition-all duration-200 ${
      hpPct < 30 ? "bg-red-600" : hpPct < 60 ? "bg-yellow-500" : "bg-green-500"
    }`;
  }
  setTxt("battle-hp-text", `${player.hp}/${maxH}`);
  setTxt("hp-mult-display", p > 1 ? `[x${p.toFixed(1)}]` : "");

  setTxt("btn-upg-atk", `UP (${(50 * player.atk).toFixed(0)})`);
  setTxt("btn-upg-def", `UP (${(50 * player.def).toFixed(0)})`);
  setTxt("btn-upg-hp", `UP (${(50 * (player.maxHp / 20)).toFixed(0)})`);
  setTxt(
    "btn-upg-miner",
    `BUY (${Math.floor(100 * Math.pow(1.5, player.miningLevel))})`
  );
  setTxt(
    "btn-upg-autoAtk",
    `Lvl ${player.autoAtkLevel + 1} (${Math.floor(
      300 * Math.pow(1.4, player.autoAtkLevel)
    )})`
  );

  const rb = document.getElementById("btn-reborn");
  setTxt("reborn-prediction", `Bonus: +${(player.level * 0.01).toFixed(2)}x`);
  if (rb) {
    if (player.level < 15) {
      rb.classList.add("btn-disabled");
      rb.onclick = () => log("Lvl 15 Req.", "log-danger");
    } else {
      rb.classList.remove("btn-disabled");
      rb.onclick = rebornPlayer;
    }
  }

  const tb = document.getElementById("btn-toggle-autoAtk");
  if (tb) {
    if (player.autoAtkLevel > 0) {
      tb.classList.remove("hidden");
      tb.innerText = player.isAutoAtkActive
        ? "STATUS: ATIVADO"
        : "STATUS: PARADO";
      tb.className = `w-full mt-1 btn-action py-1 border text-[10px] font-bold rounded ${
        player.isAutoAtkActive
          ? "border-green-600 bg-green-900 text-green-400"
          : "border-gray-600 bg-gray-900 text-gray-400"
      }`;
    } else tb.classList.add("hidden");
  }

  const hb = document.getElementById("btn-upg-autoHeal");
  if (hb) {
    if (player.autoHealLevel > 0) {
      hb.innerText = "INSTALADO";
      hb.classList.add("btn-disabled");
    } else hb.innerText = "BUY (500)";
  }
}

// --- GAME LOGIC FUNCTIONS ---

function spawnEnemy() {
  let difficulty = Math.floor(player.level / 2);
  if (difficulty >= enemies.length) difficulty = enemies.length - 1;
  if (Math.random() > 0.7 && difficulty > 0) difficulty--;
  const template = enemies[difficulty];
  const scale = 1 + player.stage * 0.1;
  currentEnemy = {
    ...template,
    maxHp: Math.floor(template.hp * scale),
    hp: Math.floor(template.hp * scale),
    dmg: Math.floor(template.dmg * scale),
  };
  updateEnemyUI();
  log(`Alvo: ${currentEnemy.name}`, "text-white");
}

function checkLevelUp() {
  if (player.xp >= player.xpToNext) {
    player.level++;
    player.xp -= player.xpToNext;
    player.xpToNext = Math.floor(player.xpToNext * 1.5);
    player.maxHp += 20;
    player.hp = Math.floor(player.maxHp * player.prestige);
    player.atk++;
    log(`LEVEL UP! ${player.level}`, "log-info");
    if (navigator.vibrate) navigator.vibrate([50]);
  }
}

function winBattle() {
  player.gold += currentEnemy.gold;
  player.xp += currentEnemy.xp;
  player.stage++;
  log(
    `Venceu! +${currentEnemy.xp} XP, +${currentEnemy.gold} CR`,
    "text-green-300"
  );
  checkLevelUp();
  spawnEnemy();
  updateUI();
}

function respawnPlayer() {
  const lost = Math.floor(player.gold * 0.3);
  player.gold = Math.max(0, player.gold - lost);
  player.hp = Math.floor(player.maxHp * player.prestige);
  player.stage = -2;
  document.getElementById("game-over-screen").style.display = "none";
  document.getElementById("game-screen").style.filter = "none";
  log(`Reiniciado. Perda: -${lost.toFixed(1)}`, "text-yellow-500");
  spawnEnemy();
  updateUI();
}

function triggerGameOver() {
  log(`FALHA CRÍTICA.`, "log-danger");
  document.getElementById("game-screen").style.filter = "blur(4px)";
  document.getElementById("game-over-screen").style.display = "flex";
}

function enemyTurn() {
  const blocked = Math.floor(player.def * player.prestige * 1.5);
  let damage = Math.floor(
    Math.max(1, currentEnemy.dmg - Math.random() * blocked)
  );
  player.hp -= damage;
  if (player.hp <= 0) {
    player.hp = 0;
    if (player.isAutoAtkActive) toggleAutoAtk();
    updateUI();
    if (navigator.vibrate) navigator.vibrate(100);
    triggerGameOver();
  } else updateUI();
}

function applyDamage(amount, source) {
  if (!currentEnemy) return;
  currentEnemy.hp -= amount;
  showFloatingText(amount, source === "manual" ? "red" : "purple");
  if (currentEnemy.hp <= 0) winBattle();
  else enemyTurn();
  updateEnemyUI();
}

function playerClickAttack() {
  if (!currentEnemy || player.hp <= 0) return;
  if (navigator.vibrate) navigator.vibrate(10);
  const totalAtk = Math.floor(player.atk * player.prestige);
  const damage = Math.floor(totalAtk * 5 * (Math.random() * 0.4 + 0.8));
  const ec = document.getElementById("enemy-container");
  if (ec) {
    ec.classList.remove("glitch-effect");
    void ec.offsetWidth;
    ec.classList.add("glitch-effect");
    setTimeout(() => ec.classList.remove("glitch-effect"), 300);
  }
  applyDamage(damage, "manual");
}

function startGameLoop() {
  if (gameLoopInterval) clearInterval(gameLoopInterval);
  gameLoopInterval = setInterval(() => {
    if (player.hp <= 0) return;
    if (player.miningLevel > 0) {
      player.gold += player.miningLevel * 0.1 * player.prestige;
      animateGoldTicker();
    }
    if (
      player.autoAtkLevel > 0 &&
      player.isAutoAtkActive &&
      currentEnemy &&
      currentEnemy.hp > 0
    ) {
      const variance = Math.random() * 1.5 + 0.8;
      const dmg = Math.max(
        1,
        Math.floor(
          Math.floor(player.atk * player.prestige) *
            player.autoAtkLevel *
            variance
        )
      );
      applyDamage(dmg, "auto");
    }
    if (player.autoHealLevel > 0) {
      const totalMaxHp = Math.floor(player.maxHp * player.prestige);
      if (player.hp < totalMaxHp * 0.3 && player.gold >= 30) {
        player.gold -= 30;
        player.hp = totalMaxHp;
        log("AUTO-REPAIR (-30)", "log-auto");
        updateUI();
      }
    }
    updateUI();
  }, 1000);
}

function healPlayer() {
  const max = Math.floor(player.maxHp * player.prestige);
  if (player.hp >= max) return;
  if (player.gold >= 20) {
    player.gold -= 20;
    player.hp = max;
    updateUI();
  } else log("Sem saldo.", "log-danger");
}

function upgradeStat(type) {
  let cost = 0;
  if (type === "atk") cost = 50 * player.atk;
  if (type === "def") cost = 50 * player.def;
  if (type === "hp") cost = 50 * (player.maxHp / 20);
  if (type === "miner")
    cost = Math.floor(100 * Math.pow(1.5, player.miningLevel));
  if (type === "autoAtk")
    cost = Math.floor(300 * Math.pow(1.4, player.autoAtkLevel));
  if (type === "autoHeal") cost = player.autoHealLevel === 0 ? 500 : 999999;

  if (player.gold >= cost) {
    player.gold -= cost;
    if (type === "atk") player.atk++;
    if (type === "def") player.def++;
    if (type === "hp") player.maxHp += 20;
    if (type === "miner") player.miningLevel++;
    if (type === "autoAtk") player.autoAtkLevel++;
    if (type === "autoHeal") player.autoHealLevel = 1;
    updateUI();
  } else {
    log(`Sem saldo (${cost.toFixed(0)})`, "log-danger");
  }
}

function toggleAutoAtk() {
  player.isAutoAtkActive = !player.isAutoAtkActive;
  updateUI();
}

function rebornPlayer() {
  if (player.level < 15) {
    log("Nível 15 necessário.", "log-danger");
    return;
  }
  if (!confirm("REBORN: Resetar para ganhar multiplicador?")) return;
  player.prestige += player.level * 0.01;
  player.rebornCount++;
  player.level = 1;
  player.xp = 0;
  player.xpToNext = 100;
  player.gold = 0;
  player.atk = 1;
  player.def = 1;
  player.maxHp = 100;
  player.hp = Math.floor(100 * player.prestige);
  player.stage = 1;
  player.miningLevel = 0;
  player.autoAtkLevel = 0;
  player.autoHealLevel = 0;
  player.isAutoAtkActive = false;
  log(`REBOOT COMPLETO! Mult: ${player.prestige.toFixed(2)}x`, "log-reborn");
  spawnEnemy();
  updateUI();
}

function playLottery() {
  if (player.gold < 500) {
    log(`500 CR req.`, "log-danger");
    return;
  }
  player.gold -= 500;
  const roll = Math.random() * 100;
  let m = 0;
  let msg = "";
  let css = "";
  if (roll < 0.5) {
    m = 50;
    msg = "JACKPOT 50X!";
    css = "log-success font-bold";
  } else if (roll < 3) {
    m = 10;
    msg = "Win 10x";
    css = "log-success";
  } else if (roll < 10) {
    m = 5;
    msg = "Win 5x";
    css = "log-gold";
  } else if (roll < 25) {
    m = 1;
    msg = "Reembolso";
    css = "text-gray-400";
  } else if (roll < 55) {
    m = 0.5;
    msg = "50% Back";
    css = "text-yellow-600";
  } else {
    m = 0;
    msg = "Loss";
    css = "log-danger";
  }
  player.gold += 500 * m;
  log(`Loteria: ${msg}`, css);
  updateUI();
}

function startGame() {
  const userEl = document.getElementById("username-input");
  if (!userEl) return;
  const user = userEl.value.trim().toLowerCase();
  if (!user) {
    alert("Insira usuário.");
    return;
  }
  player.username = user;
  document.getElementById("login-screen").style.display = "none";
  document.getElementById("game-screen").style.display = "flex";
  document.getElementById("display-username").innerText = player.username;
  document.getElementById("connection-status").innerText =
    "ONLINE: " + player.username;
  document.getElementById("connection-status").style.color = "#00ff00";
  log(`Login: @${player.username}.`, "log-info");
  spawnEnemy();
  startGameLoop();
  updateUI();
}

// --- BLOCKCHAIN FUNCTIONS ---

function saveGameToHive() {
  const m = document.getElementById("blockchain-msg");
  if (!window.hive_keychain) {
    alert("Keychain req.");
    return;
  }
  m.innerText = "Enviando...";
  m.className = "mt-1 text-[10px] text-center text-yellow-500";
  const d = {
    app: "hive_nexus_rpg",
    ver: 1.9,
    ts: Date.now(),
    data: { ...player },
  };
  window.hive_keychain.requestCustomJson(
    player.username,
    GAME_ID,
    "Posting",
    JSON.stringify(d),
    "Salvar Hive RPG",
    (r) => {
      if (r.success) {
        log("Salvo!", "log-success");
        m.innerText = "OK";
        m.className = "mt-1 text-[10px] text-center text-green-500";
      } else {
        log("Erro", "log-danger");
        m.innerText = "Erro";
        m.className = "mt-1 text-[10px] text-center text-red-500";
      }
    }
  );
}

async function loadGameFromHive() {
  const m = document.getElementById("blockchain-msg");
  m.innerText = "Buscando...";
  m.className = "mt-1 text-[10px] text-yellow-500";
  try {
    const r = await fetch(API_URL);
    if (!r.ok) throw new Error("API");
    const txs = await r.json();

    // Fixed safe filtering without optional chaining for older webviews
    const saves = txs
      .filter(function (t) {
        const hasAuth =
          t.required_posting_auths &&
          t.required_posting_auths.indexOf(player.username) !== -1;
        return hasAuth || t.account === player.username;
      })
      .map(function (t) {
        try {
          return { ...t, parsedJson: JSON.parse(t.json) };
        } catch (e) {
          return null;
        }
      })
      .filter(function (i) {
        return i && i.parsedJson && i.parsedJson.app === "hive_nexus_rpg";
      })
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    if (saves.length === 0) {
      m.innerText = "404";
      m.className = "mt-1 text-[10px] text-red-500";
      return;
    }
    const d = saves[0].parsedJson.data;
    Object.assign(player, d);
    if (player.prestige === undefined) player.prestige = 1.0;
    player.hp = Math.floor(player.maxHp * player.prestige);
    updateUI();
    log("Carregado!", "log-success");
    m.innerText = "OK";
    m.className = "mt-1 text-[10px] text-green-500";
  } catch (e) {
    console.error(e);
    m.innerText = "Erro";
    m.className = "mt-1 text-[10px] text-red-500";
  }
}
