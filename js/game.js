// Scala 40 Game Logic
class Scala40Game {
    constructor() {
        this.deck = [];
        this.players = [];
        this.currentPlayerIndex = 0;
        this.discardPile = [];
        this.tableMelds = []; // Giochi sul tavolo (accessibili a tutti)
        this.gamePhase = 'setup'; // setup, playing, finished
        this.gameMode = 'single'; // single, online, tv
        this.winningScore = 100; // Punteggio di uscita (100 o 200)
        this.initializeDeck();
    }

    // Initialize the deck: 2 full French decks (52 cards + 2 jokers each) = 108 cards
    initializeDeck() {
        const suits = ['C', 'D', 'H', 'S'];
        const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K'];

        this.deck = [];

        // Add 2 full decks (52 cards + 2 jokers each)
        for (let deck = 0; deck < 2; deck++) {
            // Add 52 cards per deck
            suits.forEach(suit => {
                ranks.forEach(rank => {
                    this.deck.push({
                        suit: suit,
                        rank: rank,
                        id: `${rank}${suit}${deck}`,
                        image: rank === 'A' || rank === 'K' || rank === 'Q' || rank === 'J' || rank === 'T' ?
                               `cards/${rank}${suit}@2x.png` :
                               rank >= '2' && rank <= '9' ? `cards/${rank}${suit}@2x.png` :
                               `cards/back.png`, // fallback
                        value: this.getCardValue(rank),
                        isJoker: false
                    });
                });
            });

            // Add 2 jokers per deck
            for (let j = 0; j < 2; j++) {
                this.deck.push({
                    suit: 'Joker',
                    rank: 'Joker',
                    id: `Joker${deck}${j}`,
                    image: 'cards/joker@2x.png',
                    value: 25, // Jolly valgono 25 punti in mano
                    isJoker: true
                });
            }
        }
    }

    getCardValue(rank) {
        const values = {
            'A': 1, '2': 2, '3': 3, '4': 4, '5': 5,
            '6': 6, '7': 7, '8': 8, '9': 9, 'T': 10,
            'J': 10, 'Q': 10, 'K': 10
        };
        return values[rank] || 0;
    }

    shuffleDeck() {
        for (let i = this.deck.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [this.deck[i], this.deck[j]] = [this.deck[j], this.deck[i]];
        }
    }

    startGame(playerNames, mode = 'single') {
        this.gameMode = mode;
        this.players = playerNames.map(name => ({
            name: name,
            hand: [],
            melds: [],
            score: 0,
            hasOpened: false, // Se ha aperto (calato giochi da 40+ punti)
            isEliminated: false
        }));

        this.shuffleDeck();
        this.dealCards();
        this.gamePhase = 'playing';

        // Put first card on discard pile (must not be joker)
        let firstCard;
        do {
            firstCard = this.deck.pop();
            if (firstCard.isJoker) {
                this.deck.unshift(firstCard); // Put back and reshuffle
                this.shuffleDeck();
            }
        } while (firstCard.isJoker);

        this.discardPile.push(firstCard);
    }

    dealCards() {
        const cardsPerPlayer = 13; // Scala 40: 13 carte a giocatore
        this.players.forEach(player => {
            player.hand = this.deck.splice(0, cardsPerPlayer);
            this.sortHand(player.hand);
        });
    }

    sortHand(hand) {
        hand.sort((a, b) => {
            if (a.suit !== b.suit) {
                return a.suit.localeCompare(b.suit);
            }
            return a.value - b.value;
        });
    }

    drawFromDeck(playerIndex) {
        if (this.deck.length === 0) return false;
        const card = this.deck.pop();
        this.players[playerIndex].hand.push(card);
        this.sortHand(this.players[playerIndex].hand);
        return card;
    }

    drawFromDiscard(playerIndex) {
        if (this.discardPile.length === 0) return false;
        const card = this.discardPile.pop();
        this.players[playerIndex].hand.push(card);
        this.sortHand(this.players[playerIndex].hand);
        return card;
    }

    discardCard(playerIndex, cardIndex) {
        const player = this.players[playerIndex];
        const card = player.hand.splice(cardIndex, 1)[0];
        this.discardPile.push(card);
        return card;
    }

    // Check if cards form a valid meld
    isValidMeld(cards) {
        if (cards.length < 3) return false;

        // Check if all jokers (not allowed)
        if (cards.every(card => card.isJoker)) return false;

        // Check for sequence (same suit, consecutive ranks)
        const sequence = this.isSequence(cards);
        if (sequence) return true;

        // Check for set (same rank, different suits)
        const set = this.isSet(cards);
        if (set) return true;

        return false;
    }

    isSequence(cards) {
        if (cards.length < 3) return false;

        // Check same suit (ignoring jokers)
        const nonJokerCards = cards.filter(card => !card.isJoker);
        const suit = nonJokerCards[0].suit;
        if (!nonJokerCards.every(card => card.suit === suit)) return false;

        // Get ranks for sequence checking
        const ranks = nonJokerCards.map(card => card.rank);

        // Sort ranks considering Ace can be high or low
        const sortedRanks = this.sortRanksForSequence(ranks);

        if (!sortedRanks) return false; // Invalid sequence

        // Check if consecutive
        for (let i = 1; i < sortedRanks.length; i++) {
            if (sortedRanks[i] !== sortedRanks[i-1] + 1) {
                return false;
            }
        }

        return true;
    }

    // Sort ranks for sequence, handling Ace dual values
    sortRanksForSequence(ranks) {
        const numericRanks = ranks.map(rank => this.getNumericRank(rank));
        numericRanks.sort((a, b) => a - b);

        // Check if it's a valid consecutive sequence
        const isConsecutive = numericRanks.every((rank, index) => {
            if (index === 0) return true;
            return rank === numericRanks[index-1] + 1;
        });

        if (isConsecutive) return numericRanks;

        // Special case: check if it's Q-K-A (where A=11)
        if (numericRanks.length === 3 &&
            numericRanks.includes(12) && numericRanks.includes(13) && numericRanks.includes(1)) {
            return [12, 13, 11]; // Q-K-A with A as 11
        }

        return null; // Invalid sequence
    }

    // Convert rank to numeric value for sequence checking
    getNumericRank(rank) {
        const rankValues = {
            'A': 1, '2': 2, '3': 3, '4': 4, '5': 5,
            '6': 6, '7': 7, '8': 8, '9': 9, 'T': 10,
            'J': 11, 'Q': 12, 'K': 13
        };
        return rankValues[rank] || 0;
    }

    isSet(cards) {
        if (cards.length < 3 || cards.length > 4) return false;

        // All same rank (ignoring jokers)
        const nonJokerCards = cards.filter(card => !card.isJoker);
        const rank = nonJokerCards[0].rank;
        if (!nonJokerCards.every(card => card.rank === rank)) return false;

        // Different suits
        const suits = new Set(cards.map(card => card.suit));
        return suits.size === cards.length;
    }

    meldCards(playerIndex, cardIndices, isOpening = false) {
        const player = this.players[playerIndex];
        const cards = cardIndices.map(index => player.hand[index]);

        if (!this.isValidMeld(cards)) return false;

        // If opening, check minimum 40 points
        if (isOpening && !player.hasOpened) {
            const meldValue = this.calculateMeldValue(cards);
            if (meldValue < 40) return false;
            player.hasOpened = true;
        }

        // Remove cards from hand
        cardIndices.sort((a, b) => b - a); // Remove from highest index first
        const meldedCards = [];
        cardIndices.forEach(index => {
            meldedCards.push(player.hand.splice(index, 1)[0]);
        });

        // Add to table melds (accessible to all players)
        this.tableMelds.push({
            type: this.isSequence(meldedCards) ? 'sequence' : 'set',
            cards: meldedCards,
            owner: playerIndex
        });

        this.sortHand(player.hand);
        return true;
    }

    // Calculate value of a meld for opening check
    calculateMeldValue(cards) {
        return cards.reduce((total, card) => {
            if (card.isJoker) {
                // Joker takes value of card it replaces
                return total + card.value; // Will be set when used
            }
            return total + this.getCardValueInContext(card);
        }, 0);
    }

    // Get card value depending on context (for meld scoring)
    getCardValueInContext(card) {
        if (card.rank === 'A') {
            // Ace value depends on how it's used
            // For now, return 1 (will be adjusted in meld context)
            return 1;
        }
        return this.getCardValue(card.rank);
    }

    checkWinCondition(playerIndex) {
        const player = this.players[playerIndex];
        return player.hand.length === 0;
    }

    calculateScore(playerIndex) {
        const player = this.players[playerIndex];
        return player.hand.reduce((total, card) => total + card.value, 0);
    }

    endGame() {
        this.gamePhase = 'finished';
        // Calculate scores for all players
        this.players.forEach((player, index) => {
            player.score = this.calculateScore(index);
        });
    }

    nextTurn() {
        this.currentPlayerIndex = (this.currentPlayerIndex + 1) % this.players.length;
    }

    getGameState() {
        return {
            players: this.players,
            currentPlayerIndex: this.currentPlayerIndex,
            discardPile: this.discardPile,
            melds: this.melds,
            gamePhase: this.gamePhase,
            deckCount: this.deck.length
        };
    }
}

// Register service worker
if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js')
            .then(registration => console.log('SW registered'))
            .catch(error => console.log('SW registration failed'));
    });
}
