// UI Management
class UIManager {
    constructor(game) {
        this.game = game;
        this.selectedCards = [];
        this.currentScreen = 'setup';
        this.init();
    }

    init() {
        this.bindEvents();
        this.showScreen('setup');
    }

    bindEvents() {
        // Mode selection
        document.querySelectorAll('.mode-card').forEach(card => {
            card.addEventListener('click', (e) => {
                const mode = e.currentTarget.dataset.mode;
                this.selectMode(mode);
            });
        });

        // Game control buttons
        document.getElementById('new-game-btn').addEventListener('click', () => this.showScreen('setup'));
        document.getElementById('join-game-btn').addEventListener('click', () => this.showJoinGame());
        document.getElementById('tv-mode-btn').addEventListener('click', () => this.selectMode('tv'));

        // Game action buttons
        document.getElementById('draw-btn').addEventListener('click', () => this.drawCard());
        document.getElementById('discard-btn').addEventListener('click', () => this.discardSelectedCard());
        document.getElementById('meld-btn').addEventListener('click', () => this.openMeldModal());
        document.getElementById('play-again-btn').addEventListener('click', () => this.restartGame());

        // Meld modal
        document.getElementById('confirm-meld-btn').addEventListener('click', () => this.confirmMeld());
        document.getElementById('cancel-meld-btn').addEventListener('click', () => this.closeMeldModal());
    }

    selectMode(mode) {
        if (mode === 'online') {
            this.startOnlineGame();
        } else if (mode === 'tv') {
            this.startTVGame();
        }
    }

    startOnlineGame() {
        // For now, start single player game
        const playerNames = ['Tu'];
        this.game.startGame(playerNames, 'online');
        this.showScreen('game-board');
        this.renderGame();
    }

    startTVGame() {
        // For TV mode, could implement local network discovery
        // For now, similar to online
        const playerNames = ['Giocatore 1', 'Giocatore 2'];
        this.game.startGame(playerNames, 'tv');
        this.showScreen('game-board');
        this.renderGame();
    }

    showJoinGame() {
        // Placeholder for joining existing game
        alert('Funzionalità di unione alla partita verrà implementata');
    }

    showScreen(screenId) {
        document.querySelectorAll('.screen').forEach(screen => {
            screen.classList.remove('active');
        });
        document.getElementById(screenId).classList.add('active');
        this.currentScreen = screenId;
    }

    renderGame() {
        this.renderPlayers();
        this.renderDiscardPile();
        this.renderPlayerHand();
        this.renderMelds();
        this.updateGameInfo();
    }

    renderPlayers() {
        const playersInfo = document.querySelector('.players-info');
        playersInfo.innerHTML = '';

        this.game.players.forEach((player, index) => {
            const playerEl = document.createElement('div');
            playerEl.className = `player ${index === this.game.currentPlayerIndex ? 'current-player' : ''}`;

            playerEl.innerHTML = `
                <span class="player-name">${player.name}</span>
                <span class="card-count">${player.hand.length} carte</span>
            `;

            playersInfo.appendChild(playerEl);
        });
    }

    renderDiscardPile() {
        const discardTop = document.getElementById('discard-top');
        if (this.game.discardPile.length > 0) {
            const topCard = this.game.discardPile[this.game.discardPile.length - 1];
            discardTop.style.backgroundImage = `url(${topCard.image})`;
            discardTop.classList.remove('back');
            discardTop.onclick = () => this.drawFromDiscard();
        } else {
            discardTop.style.backgroundImage = '';
            discardTop.classList.add('back');
        }
    }

    renderPlayerHand() {
        const handContainer = document.getElementById('hand-container');
        handContainer.innerHTML = '';

        const currentPlayer = this.game.players[this.game.currentPlayerIndex];
        currentPlayer.hand.forEach((card, index) => {
            const cardEl = document.createElement('div');
            cardEl.className = `card ${this.selectedCards.includes(index) ? 'selected' : ''}`;
            cardEl.style.backgroundImage = `url(${card.image})`;
            cardEl.dataset.cardIndex = index;
            cardEl.onclick = () => this.toggleCardSelection(index);
            handContainer.appendChild(cardEl);
        });
    }

    renderMelds() {
        const meldsContainer = document.getElementById('melds-container');
        meldsContainer.innerHTML = '';

        this.game.players.forEach(player => {
            player.melds.forEach(meld => {
                const meldEl = document.createElement('div');
                meldEl.className = 'meld-group';

                meld.cards.forEach(card => {
                    const cardEl = document.createElement('div');
                    cardEl.className = 'card';
                    cardEl.style.backgroundImage = `url(${card.image})`;
                    meldEl.appendChild(cardEl);
                });

                meldsContainer.appendChild(meldEl);
            });
        });
    }

    updateGameInfo() {
        const turnIndicator = document.getElementById('turn-indicator');
        const currentPlayer = this.game.players[this.game.currentPlayerIndex];
        turnIndicator.textContent = `Turno di ${currentPlayer.name}`;

        // Update button states
        const drawBtn = document.getElementById('draw-btn');
        const discardBtn = document.getElementById('discard-btn');

        drawBtn.disabled = this.game.gamePhase !== 'playing';
        discardBtn.disabled = this.selectedCards.length !== 1;
    }

    toggleCardSelection(cardIndex) {
        const index = this.selectedCards.indexOf(cardIndex);
        if (index > -1) {
            this.selectedCards.splice(index, 1);
        } else {
            this.selectedCards.push(cardIndex);
        }
        this.renderPlayerHand();
        this.updateGameInfo();
    }

    drawCard() {
        this.game.drawFromDeck(this.game.currentPlayerIndex);
        this.renderGame();
    }

    drawFromDiscard() {
        this.game.drawFromDiscard(this.game.currentPlayerIndex);
        this.renderGame();
    }

    discardSelectedCard() {
        if (this.selectedCards.length === 1) {
            this.game.discardCard(this.game.currentPlayerIndex, this.selectedCards[0]);
            this.selectedCards = [];

            if (this.game.checkWinCondition(this.game.currentPlayerIndex)) {
                this.game.endGame();
                this.showGameOver();
            } else {
                this.game.nextTurn();
                this.renderGame();
            }
        }
    }

    openMeldModal() {
        if (this.selectedCards.length >= 3) {
            const selectedCardsDiv = document.getElementById('selected-cards');
            selectedCardsDiv.innerHTML = '';

            this.selectedCards.forEach(cardIndex => {
                const card = this.game.players[this.game.currentPlayerIndex].hand[cardIndex];
                const cardEl = document.createElement('div');
                cardEl.className = 'card';
                cardEl.style.backgroundImage = `url(${card.image})`;
                selectedCardsDiv.appendChild(cardEl);
            });

            document.getElementById('meld-modal').classList.add('active');
        }
    }

    closeMeldModal() {
        document.getElementById('meld-modal').classList.remove('active');
        this.selectedCards = [];
        this.renderPlayerHand();
    }

    confirmMeld() {
        if (this.game.meldCards(this.game.currentPlayerIndex, this.selectedCards)) {
            this.closeMeldModal();
            this.renderGame();
        } else {
            alert('Combinazione non valida!');
        }
    }

    showGameOver() {
        this.showScreen('game-over-screen');
        const finalScores = document.getElementById('final-scores');
        finalScores.innerHTML = '';

        this.game.players.forEach(player => {
            const scoreEl = document.createElement('div');
            scoreEl.className = 'player-score';
            scoreEl.innerHTML = `
                <h3>${player.name}</h3>
                <p>Punteggio: ${player.score}</p>
            `;
            finalScores.appendChild(scoreEl);
        });
    }

    restartGame() {
        // Reset game
        this.game = new Scala40Game();
        this.selectedCards = [];
        this.showScreen('setup');
    }
}

// Initialize UI when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const game = new Scala40Game();
    const ui = new UIManager(game);
});
