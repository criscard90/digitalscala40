// Multiplayer functionality
class MultiplayerManager {
    constructor(game, ui) {
        this.game = game;
        this.ui = ui;
        this.roomId = null;
        this.playerId = null;
        this.isHost = false;
        this.firebaseApp = null;
        this.db = null;
        this.init();
    }

    init() {
        // Initialize Firebase (you'll need to add your config)
        // For now, this is a placeholder
        this.initializeFirebase();
    }

    initializeFirebase() {
        // Firebase configuration would go here
        // const firebaseConfig = { ... };
        // this.firebaseApp = firebase.initializeApp(firebaseConfig);
        // this.db = firebase.firestore();
        console.log('Firebase initialization placeholder');
    }

    createOnlineGame() {
        if (!this.db) {
            alert('Multiplayer non disponibile - Firebase non configurato');
            return;
        }

        this.isHost = true;
        this.roomId = this.generateRoomId();
        this.playerId = this.generatePlayerId();

        // Create room in Firestore
        const roomRef = this.db.collection('rooms').doc(this.roomId);
        roomRef.set({
            hostId: this.playerId,
            players: [{
                id: this.playerId,
                name: 'Host',
                hand: [],
                melds: [],
                score: 0
            }],
            gameState: this.game.getGameState(),
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });

        this.listenForRoomUpdates();
        this.showRoomCode();
    }

    joinOnlineGame(roomId) {
        if (!this.db) {
            alert('Multiplayer non disponibile - Firebase non configurato');
            return;
        }

        this.roomId = roomId;
        this.playerId = this.generatePlayerId();

        const roomRef = this.db.collection('rooms').doc(roomId);
        roomRef.get().then(doc => {
            if (doc.exists) {
                const roomData = doc.data();
                const newPlayer = {
                    id: this.playerId,
                    name: `Player ${roomData.players.length + 1}`,
                    hand: [],
                    melds: [],
                    score: 0
                };

                roomRef.update({
                    players: firebase.firestore.FieldValue.arrayUnion(newPlayer)
                });

                this.listenForRoomUpdates();
            } else {
                alert('Stanza non trovata');
            }
        });
    }

    listenForRoomUpdates() {
        const roomRef = this.db.collection('rooms').doc(this.roomId);
        roomRef.onSnapshot(doc => {
            if (doc.exists) {
                const roomData = doc.data();
                this.updateLocalGameState(roomData);
            }
        });
    }

    updateLocalGameState(roomData) {
        // Update game state from Firebase
        this.game.players = roomData.players;
        this.game.currentPlayerIndex = roomData.gameState.currentPlayerIndex;
        this.game.discardPile = roomData.gameState.discardPile;
        this.game.melds = roomData.gameState.melds;
        this.game.gamePhase = roomData.gameState.gamePhase;

        this.ui.renderGame();
    }

    sendGameAction(action, data) {
        if (!this.roomId || !this.db) return;

        const roomRef = this.db.collection('rooms').doc(this.roomId);
        roomRef.update({
            gameState: this.game.getGameState(),
            lastAction: {
                playerId: this.playerId,
                action: action,
                data: data,
                timestamp: firebase.firestore.FieldValue.serverTimestamp()
            }
        });
    }

    generateRoomId() {
        return Math.random().toString(36).substring(2, 8).toUpperCase();
    }

    generatePlayerId() {
        return Math.random().toString(36).substring(2, 15);
    }

    showRoomCode() {
        alert(`Codice stanza: ${this.roomId}\nCondividi questo codice con gli amici per unirsi alla partita!`);
    }

    // TV Mode using WebRTC
    startTVMultiplayer() {
        // For TV mode, use WebRTC for local network play
        this.initializeWebRTC();
    }

    initializeWebRTC() {
        // WebRTC implementation for local multiplayer
        // This would require STUN/TURN servers and signaling
        console.log('WebRTC initialization placeholder for TV mode');

        // For now, fall back to local multiplayer simulation
        this.simulateLocalMultiplayer();
    }

    simulateLocalMultiplayer() {
        // Simulate multiple players locally (for testing)
        const playerNames = ['Tu', 'Giocatore 2', 'Giocatore 3'];
        this.game.startGame(playerNames, 'tv');
        this.ui.showScreen('game-board');
        this.ui.renderGame();
    }

    // Additional multiplayer features can be added here
    // - Real-time chat
    // - Player ready states
    // - Game synchronization
    // - Connection status monitoring
}
