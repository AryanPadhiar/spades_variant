const SUITS = ["♠", "♥", "♦", "♣"];
const RANKS = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];

const state = {
  players: [],
  dealer: 0,
  currentTurn: 0,
  phase: "setup",
  deck: [],
  trick: [],
  leadSuit: null,
  trump: null,
  bid: { winner: null, tricks: 0, min: 5 },
  biddingIndex: 0,
  bidPasses: 0,
  trickNumber: 0,
};

const ui = {
  setupPanel: document.getElementById("setup-panel"),
  biddingPanel: document.getElementById("bidding-panel"),
  tablePanel: document.getElementById("table-panel"),
  scorePanel: document.getElementById("score-panel"),
  humanCount: document.getElementById("human-count"),
  startBtn: document.getElementById("start-btn"),
  bidStatus: document.getElementById("bid-status"),
  bidControls: document.getElementById("bid-controls"),
  roundInfo: document.getElementById("round-info"),
  trickArea: document.getElementById("trick-area"),
  playControls: document.getElementById("play-controls"),
  scoreboard: document.getElementById("scoreboard"),
  nextRoundBtn: document.getElementById("next-round-btn"),
};

ui.startBtn.addEventListener("click", startGame);
ui.nextRoundBtn.addEventListener("click", () => {
  state.bid.min = 2;
  startRound();
});

function startGame() {
  const humans = Number(ui.humanCount.value);
  state.players = [];
  for (let i = 0; i < 4; i += 1) {
    state.players.push({
      id: i,
      name: i < humans ? `Player ${i + 1}` : `Bot ${i - humans + 1}`,
      isBot: i >= humans,
      hand: [],
      wonTricks: 0,
      score: 0,
    });
  }
  state.dealer = 0;
  state.bid.min = 5;
  startRound();
}

function startRound() {
  state.phase = "bidding";
  state.trump = null;
  state.bid.winner = null;
  state.bid.tricks = 0;
  state.bidPasses = 0;
  state.trick = [];
  state.leadSuit = null;
  state.trickNumber = 0;

  state.players.forEach((p) => {
    p.hand = [];
    p.wonTricks = 0;
  });

  state.deck = shuffle(makeDeck());

  for (let i = 0; i < 5; i += 1) {
    for (let p = 0; p < 4; p += 1) {
      state.players[(state.dealer + 1 + p) % 4].hand.push(state.deck.pop());
    }
  }

  state.biddingIndex = (state.dealer + 1) % 4;

  renderVisibility();
  renderBidding();
  maybeBotBid();
}

function makeDeck() {
  const deck = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ suit, rank, value: RANKS.indexOf(rank) + 2 });
    }
  }
  return deck;
}

function shuffle(deck) {
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function renderVisibility() {
  ui.biddingPanel.classList.toggle("hidden", state.phase !== "bidding");
  ui.tablePanel.classList.toggle("hidden", state.phase === "setup" || state.phase === "bidding");
  ui.scorePanel.classList.toggle("hidden", state.phase !== "scoring");
}

function renderBidding() {
  const current = state.players[state.biddingIndex];
  ui.bidStatus.innerHTML = `
    <p>Current bidder: <strong>${current.name}</strong></p>
    <p>High bid: <strong>${state.bid.tricks || "none"}</strong> ${state.trump ? `(${state.trump})` : ""}</p>
    <p class="status-muted">Opening cards are dealt. Remaining cards are dealt after bidding finishes.</p>
  `;

  ui.bidControls.innerHTML = "";

  if (current.isBot) {
    ui.bidControls.textContent = `${current.name} is thinking...`;
    return;
  }

  const minRaise = Math.max(state.bid.min, state.bid.tricks + 1);
  for (let tricks = minRaise; tricks <= 13; tricks += 1) {
    SUITS.forEach((suit) => {
      const btn = document.createElement("button");
      btn.textContent = `Bid ${tricks} ${suit}`;
      btn.addEventListener("click", () => placeBid(tricks, suit));
      ui.bidControls.appendChild(btn);
    });
  }

  const passBtn = document.createElement("button");
  passBtn.textContent = "Pass";
  passBtn.addEventListener("click", () => passBid());
  ui.bidControls.appendChild(passBtn);
}

function placeBid(tricks, suit) {
  state.bid.tricks = tricks;
  state.bid.winner = state.biddingIndex;
  state.trump = suit;
  state.bidPasses = 0;
  advanceBidding();
}

function passBid() {
  state.bidPasses += 1;
  advanceBidding();
}

function advanceBidding() {
  if (state.bid.winner !== null && state.bidPasses >= 3) {
    finishBidding();
    return;
  }

  state.biddingIndex = (state.biddingIndex + 1) % 4;

  if (state.bid.winner === null && state.bidPasses >= 4) {
    const forced = state.biddingIndex;
    state.bid.winner = forced;
    state.bid.tricks = state.bid.min;
    state.trump = "♠";
    finishBidding();
    return;
  }

  renderBidding();
  maybeBotBid();
}

function maybeBotBid() {
  const current = state.players[state.biddingIndex];
  if (!current || !current.isBot || state.phase !== "bidding") return;
  setTimeout(() => {
    const bestSuit = SUITS[Math.floor(Math.random() * SUITS.length)];
    const highCards = current.hand.filter((c) => c.value >= 11).length;
    const confidence = Math.min(13, state.bid.min + Math.floor(highCards / 2) + Math.floor(Math.random() * 3));
    const minRaise = Math.max(state.bid.min, state.bid.tricks + 1);
    if (confidence >= minRaise && Math.random() > 0.25) {
      placeBid(Math.max(minRaise, confidence), bestSuit);
    } else {
      passBid();
    }
  }, 600);
}

function finishBidding() {
  while (state.deck.length) {
    for (let p = 0; p < 4; p += 1) {
      const idx = (state.dealer + 1 + p) % 4;
      if (state.deck.length) state.players[idx].hand.push(state.deck.pop());
    }
  }

  state.players.forEach((p) => p.hand.sort(compareCards));

  state.phase = "playing";
  state.currentTurn = (state.bid.winner + 1) % 4;
  renderVisibility();
  renderTable();
  maybeBotPlay();
}

function compareCards(a, b) {
  if (a.suit === b.suit) return a.value - b.value;
  return SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit);
}

function renderTable() {
  ui.roundInfo.innerHTML = `
    <p>Trump: <strong>${state.trump}</strong></p>
    <p>Contract: <strong>${state.players[state.bid.winner].name}</strong> bids <strong>${state.bid.tricks}</strong></p>
    <p>Trick ${state.trickNumber + 1} / 13</p>
    ${state.players
      .map((p) => `<div class="player-row">${p.name}: won ${p.wonTricks} tricks (${p.hand.length} cards left)</div>`)
      .join("")}
  `;

  ui.trickArea.innerHTML = `<strong>Current trick:</strong> ${state.trick
    .map((play) => `${state.players[play.player].name}: ${fmt(play.card)}`)
    .join(" | ") || "(empty)"}`;

  ui.playControls.innerHTML = "";
  const player = state.players[state.currentTurn];
  if (player.isBot) {
    ui.playControls.textContent = `${player.name} is deciding...`;
    return;
  }

  const playableIdx = getPlayableIndexes(player.hand);
  player.hand.forEach((card, idx) => {
    const btn = document.createElement("button");
    btn.className = `card ${playableIdx.includes(idx) ? "playable" : ""}`;
    btn.textContent = fmt(card);
    btn.disabled = !playableIdx.includes(idx);
    btn.addEventListener("click", () => playCard(idx));
    ui.playControls.appendChild(btn);
  });
}

function getPlayableIndexes(hand) {
  if (!state.leadSuit) {
    return hand.map((_, idx) => idx);
  }

  const inSuit = hand
    .map((card, idx) => ({ card, idx }))
    .filter((x) => x.card.suit === state.leadSuit);

  if (inSuit.length === 0) {
    return hand.map((_, idx) => idx);
  }

  const currentWinning = getWinningPlay(state.trick);
  const beatingInSuit = inSuit
    .filter((x) => currentWinning && currentWinning.card.suit === state.leadSuit && x.card.value > currentWinning.card.value)
    .map((x) => x.idx);

  if (beatingInSuit.length > 0) return beatingInSuit;
  return inSuit.map((x) => x.idx);
}

function playCard(index) {
  const player = state.players[state.currentTurn];
  const playable = getPlayableIndexes(player.hand);
  if (!playable.includes(index)) return;

  const [card] = player.hand.splice(index, 1);
  if (state.trick.length === 0) {
    state.leadSuit = card.suit;
  }

  state.trick.push({ player: state.currentTurn, card });

  if (state.trick.length < 4) {
    state.currentTurn = (state.currentTurn + 1) % 4;
    renderTable();
    maybeBotPlay();
    return;
  }

  const winner = getWinningPlay(state.trick).player;
  state.players[winner].wonTricks += 1;
  state.trick = [];
  state.leadSuit = null;
  state.currentTurn = winner;
  state.trickNumber += 1;

  if (state.trickNumber >= 13) {
    scoreRound();
    return;
  }

  renderTable();
  maybeBotPlay();
}

function maybeBotPlay() {
  const player = state.players[state.currentTurn];
  if (!player || !player.isBot || state.phase !== "playing") return;
  setTimeout(() => {
    const options = getPlayableIndexes(player.hand);
    const choice = options[Math.floor(Math.random() * options.length)];
    playCard(choice);
  }, 500);
}

function getWinningPlay(plays) {
  return plays.reduce((best, cur) => {
    if (!best) return cur;
    if (cur.card.suit === best.card.suit && cur.card.value > best.card.value) return cur;
    if (cur.card.suit === state.trump && best.card.suit !== state.trump) return cur;
    return best;
  }, null);
}

function scoreRound() {
  state.phase = "scoring";
  const bidder = state.players[state.bid.winner];

  state.players.forEach((p) => {
    if (p.id === bidder.id) {
      if (p.wonTricks >= state.bid.tricks) {
        p.score += state.bid.tricks * 10 + (p.wonTricks - state.bid.tricks);
      } else {
        p.score -= state.bid.tricks * 10;
      }
    } else {
      p.score += p.wonTricks;
    }
  });

  state.dealer = (state.dealer + 1) % 4;

  ui.scoreboard.innerHTML = state.players
    .map((p) => `<div class="player-row"><strong>${p.name}</strong>: ${p.score} points (won ${p.wonTricks})</div>`)
    .join("");
  ui.nextRoundBtn.classList.remove("hidden");

  renderVisibility();
}

function fmt(card) {
  return `${card.rank}${card.suit}`;
}
