// =============================================
// VARIABLES GLOBALES
// =============================================
let scanner = null;
let isScannerActive = false;
let flashOn = false;
let scanHistory = [];
let currentUserData = null;
let currentUserTickets = [];
let selectedTicketIds = new Set(); // Pour stocker les tickets sélectionnés

// Configuration du cache
const CACHE_KEYS = {
    SCAN_HISTORY: 'flex_scan_history',
    LAST_SCAN: 'last_qr_scanned',
    VALIDATED_TICKETS: 'validated_tickets'
};

// =============================================
// INITIALISATION
// =============================================
document.addEventListener('DOMContentLoaded', async function() {
    console.log('📱 Initialisation Scan QR Code FLEX...');
    
    // Test Firebase
    await testFirebaseConnection();
    
    // Charger l'historique
    loadScanHistory();
    updateStats();
    
    // Initialiser le scanner
    await initScanner();
    
    // Afficher panel debug
    setTimeout(() => {
        document.getElementById('debugPanel').style.display = 'block';
    }, 2000);
});

// =============================================
// TEST CONNEXION FIREBASE
// =============================================
async function testFirebaseConnection() {
    try {
        console.log('🔍 Test connexion Firebase...');
        
        if (!window.db || typeof window.db.collection !== 'function') {
            console.error('❌ Firestore non disponible');
            debugLog('Firestore non disponible');
            return false;
        }
        
        const testSnapshot = await window.db.collection('users').limit(1).get();
        
        if (testSnapshot.empty) {
            console.log('⚠️ Collection "users" vide');
            debugLog('Users vide');
        } else {
            const firstUser = testSnapshot.docs[0].data();
            console.log('✅ Firebase OK - Premier user:', firstUser.username);
            debugLog(`Firebase OK - ${firstUser.username}`);
        }
        
        return true;
        
    } catch (error) {
        console.error('❌ ERREUR FIREBASE:', error);
        debugLog(`Firebase Error: ${error.message}`);
        
        showMessage('Erreur Firebase - Mode dégradé', 'warning');
        return false;
    }
}

// =============================================
// INITIALISATION SCANNER
// =============================================
async function initScanner() {
    try {
        // Vérifier si Html5Qrcode est chargé
        if (typeof Html5Qrcode === 'undefined') {
            showMessage('Erreur: Scanner non disponible', 'error');
            return;
        }

        // Obtenir les caméras
        const cameras = await Html5Qrcode.getCameras();
        if (!cameras || cameras.length === 0) {
            showMessage('Aucune caméra disponible', 'error');
            return;
        }

        // Choisir caméra
        let selectedCamera = cameras[0];
        for (const camera of cameras) {
            const label = camera.label.toLowerCase();
            if (label.includes('back') || label.includes('arrière') || label.includes('rear')) {
                selectedCamera = camera;
                break;
            }
        }

        // Créer le scanner
        scanner = new Html5Qrcode("qr-reader");
        
        // Démarrer le scanner
        await scanner.start(
            selectedCamera.id,
            {
                fps: 10,
                qrbox: { width: 250, height: 250 },
                aspectRatio: 1.0,
                disableFlip: false
            },
            onScanSuccess,
            onScanError
        );

        isScannerActive = true;
        updateScannerStatus('active', 'Prêt à scanner');
        debugLog('Scanner démarré');
        
        // Vérifier la torche
        setTimeout(checkTorchAvailability, 1000);

    } catch (error) {
        console.error('❌ Erreur scanner:', error);
        debugLog(`Scanner error: ${error.message}`);
        
        if (error.name === 'NotAllowedError') {
            showMessage('Accès caméra refusé', 'error');
        } else {
            showMessage('Erreur d\'initialisation', 'error');
        }
    }
}

// =============================================
// CALLBACKS SCANNER
// =============================================
async function onScanSuccess(decodedText) {
    console.log('✅ QR Code détecté:', decodedText);
    debugLog(`QR: ${decodedText.substring(0, 20)}...`);
    
    // Sauvegarder pour debug
    localStorage.setItem(CACHE_KEYS.LAST_SCAN, decodedText);
    
    // Arrêter temporairement le scanner
    if (scanner) {
        try {
            await scanner.stop();
        } catch (e) {
            console.log('Scanner déjà arrêté');
        }
    }
    
    isScannerActive = false;
    
    // Effet visuel
    document.querySelector('.scanner-area').classList.add('scan-success');
    playScanSound();
    
    // Traiter le scan
    handleQRScan(decodedText);
}

function onScanError(error) {
    // Ignorer les erreurs normales
    if (error && !error.includes('No QR code')) {
        console.log('🔍 Scan en cours...');
    }
}

// =============================================
// GESTION SCAN
// =============================================
async function handleQRScan(qrData) {
    console.log('🔍 Début traitement QR...');
    debugLog('Traitement QR...');
    
    // Afficher la section résultats
    document.getElementById('resultSection').style.display = 'block';
    document.getElementById('scannerSection').style.display = 'none';
    document.getElementById('historySection').style.display = 'none';
    
    // Vérifier et extraire le numéro
    const phoneNumber = extractPhoneNumber(qrData);
    console.log('📱 Numéro extrait:', phoneNumber);
    debugLog(`Numéro: ${phoneNumber}`);
    
    if (!phoneNumber || !isValidPhoneNumber(phoneNumber)) {
        console.log('❌ Numéro invalide');
        showInvalidQRCode();
        return;
    }
    
    // Afficher recherche
    showSearching();
    
    try {
        // Chercher l'utilisateur
        const userData = await findUserByPhone(phoneNumber);
        
        if (!userData) {
            console.log('❌ Utilisateur non trouvé');
            debugLog('User non trouvé');
            showUserNotFound();
            return;
        }
        
        console.log('✅ Utilisateur trouvé:', userData.username);
        debugLog(`User trouvé: ${userData.username}`);
        
        // RECHERCHE DES TICKETS
        currentUserTickets = await loadUserTicketsFromFirebase(userData.id);
        
        // Vérifier si des tickets sont déjà validés
        const validatedTickets = await checkValidatedTickets(userData.id);
        
        // Filtrer les tickets non validés
        currentUserTickets = currentUserTickets.filter(ticket => {
            return !validatedTickets.includes(ticket.id) && 
                   !validatedTickets.includes(ticket.orderNumber);
        });
        
        console.log(`🎫 Tickets disponibles: ${currentUserTickets.length}`);
        debugLog(`Tickets dispo: ${currentUserTickets.length}`);
        
        // Réinitialiser les sélections
        selectedTicketIds.clear();
        
        // Afficher le résultat
        showUserResult(userData, currentUserTickets);
        
    } catch (error) {
        console.error('❌ Erreur recherche:', error);
        debugLog(`Error: ${error.message}`);
        showResultError('Erreur de recherche', 'Veuillez réessayer');
    }
}

// =============================================
// VÉRIFIER LES TICKETS DÉJÀ VALIDÉS
// =============================================
async function checkValidatedTickets(userId) {
    try {
        const validatedTickets = [];
        
        // Chercher dans la collection des validations
        const snapshot = await window.db.collection('ticket_validations')
            .where('userId', '==', userId)
            .where('validated', '==', true)
            .get();
        
        if (!snapshot.empty) {
            snapshot.forEach(doc => {
                const data = doc.data();
                if (data.ticketId) validatedTickets.push(data.ticketId);
                if (data.orderNumber) validatedTickets.push(data.orderNumber);
            });
        }
        
        // Chercher aussi dans localStorage
        const localValidations = JSON.parse(localStorage.getItem(CACHE_KEYS.VALIDATED_TICKETS) || '[]');
        localValidations.forEach(validation => {
            if (validation.userId === userId && validation.validated) {
                if (validation.ticketId) validatedTickets.push(validation.ticketId);
                if (validation.orderNumber) validatedTickets.push(validation.orderNumber);
            }
        });
        
        return validatedTickets;
        
    } catch (error) {
        console.log('⚠️ Erreur vérification tickets validés:', error);
        return [];
    }
}

// =============================================
// EXTRACTION DU NUMÉRO
// =============================================
function extractPhoneNumber(qrData) {
    if (!qrData || typeof qrData !== 'string') {
        return null;
    }
    
    // Méthode 1: Prendre tous les chiffres
    const digits = qrData.replace(/\D/g, '');
    
    if (digits.length >= 9) {
        // Prendre les 9 derniers chiffres
        return digits.slice(-9);
    }
    
    return null;
}

function isValidPhoneNumber(phone) {
    if (!phone) return false;
    return /^\d{9}$/.test(phone);
}

// =============================================
// RECHERCHE UTILISATEUR
// =============================================
async function findUserByPhone(phoneNumber) {
    try {
        console.log(`🔍 Recherche user: ${phoneNumber}`);
        
        // Formats de recherche
        const phoneFormats = [
            phoneNumber,
            '0' + phoneNumber,
            '+225' + phoneNumber,
            '225' + phoneNumber
        ];
        
        for (const format of phoneFormats) {
            try {
                // Chercher dans phone1
                let snapshot = await window.db.collection('users')
                    .where('phone1', '==', format)
                    .limit(1)
                    .get();
                
                if (!snapshot.empty) {
                    const userDoc = snapshot.docs[0];
                    const userData = userDoc.data();
                    
                    return {
                        id: userDoc.id,
                        username: userData.username || 'Utilisateur',
                        phone: userData.phone1 || format,
                        email: userData.email || 'Non renseigné',
                        photoURL: userData.photoURL || null,
                        balance: userData.balance || 0
                    };
                }
                
                // Chercher dans phone
                snapshot = await window.db.collection('users')
                    .where('phone', '==', format)
                    .limit(1)
                    .get();
                
                if (!snapshot.empty) {
                    const userDoc = snapshot.docs[0];
                    const userData = userDoc.data();
                    
                    return {
                        id: userDoc.id,
                        username: userData.username || 'Utilisateur',
                        phone: userData.phone || format,
                        email: userData.email || 'Non renseigné',
                        photoURL: userData.photoURL || null,
                        balance: userData.balance || 0
                    };
                }
                
            } catch (error) {
                console.log(`⚠️ Format ${format} échoué`);
            }
        }
        
        return null;
        
    } catch (error) {
        console.error('❌ Erreur recherche user:', error);
        return null;
    }
}

// =============================================
// CHARGEMENT DES TICKETS
// =============================================
async function loadUserTicketsFromFirebase(userId) {
    try {
        console.log(`🎫 Recherche tickets pour: ${userId}`);
        const tickets = [];
        
        // Essayer la collection tickets
        try {
            const snapshot = await window.db.collection('tickets')
                .where('userId', '==', userId)
                .limit(10)
                .get();
            
            if (!snapshot.empty) {
                snapshot.forEach(doc => {
                    const data = doc.data();
                    tickets.push({
                        id: doc.id,
                        orderNumber: data.orderNumber || `TICKET-${doc.id.slice(-8)}`,
                        eventTitle: data.eventTitle || data.eventName || 'Événement',
                        eventImage: data.eventImage || null,
                        ticketPrice: data.ticketPrice || data.price || 0,
                        totalAmount: data.totalAmount || data.amount || data.ticketPrice || 0,
                        purchaseDate: data.purchaseDate || data.createdAt || new Date(),
                        validatedDate: data.validatedDate || data.updatedAt || new Date(),
                        validatedBy: data.validatedBy || 'Administrateur',
                        eventId: data.eventId || null,
                        eventDate: data.eventDate || null,
                        eventLocation: data.eventLocation || null,
                        status: data.status || 'validated'
                    });
                });
            }
        } catch (error) {
            console.log('⚠️ Collection tickets inaccessible');
        }
        
        // Essayer la sous-collection user.tickets
        try {
            const userTicketsSnapshot = await window.db.collection('users').doc(userId).collection('tickets')
                .limit(10)
                .get();
            
            if (!userTicketsSnapshot.empty) {
                userTicketsSnapshot.forEach(doc => {
                    const data = doc.data();
                    tickets.push({
                        id: doc.id,
                        orderNumber: data.orderNumber || `TICKET-${doc.id.slice(-8)}`,
                        eventTitle: data.eventTitle || 'Événement',
                        ticketPrice: data.ticketPrice || 0,
                        validatedDate: data.validatedDate || new Date(),
                        validatedBy: data.validatedBy || 'Administrateur',
                        status: 'validated'
                    });
                });
            }
        } catch (error) {
            console.log('⚠️ Sous-collection inaccessible');
        }
        
        // Si pas de tickets, en créer un par défaut
        if (tickets.length === 0) {
            tickets.push({
                id: 'default_' + Date.now(),
                orderNumber: 'TICKET-FLEX-' + userId.slice(-6),
                eventTitle: 'Accès FLEX',
                ticketPrice: 0,
                validatedDate: new Date(),
                validatedBy: 'Système FLEX',
                status: 'validated',
                isDefault: true
            });
        }
        
        return tickets;
        
    } catch (error) {
        console.error('❌ Erreur tickets:', error);
        return [];
    }
}

// =============================================
// AFFICHAGE DES RÉSULTATS AVEC CHECKBOX
// =============================================
function showSearching() {
    const resultContent = document.getElementById('resultContent');
    resultContent.innerHTML = `
        <div class="searching-container">
            <div class="searching-spinner">
                <i class="fas fa-search fa-spin"></i>
            </div>
            <h3 class="searching-title">Recherche en cours...</h3>
            <p class="searching-text">Vérification des informations utilisateur</p>
            <div class="searching-progress">
                <div class="progress-bar"></div>
            </div>
        </div>
    `;
}

function showInvalidQRCode() {
    const resultContent = document.getElementById('resultContent');
    resultContent.innerHTML = `
        <div class="result-error">
            <div class="error-icon">
                <i class="fas fa-times-circle"></i>
            </div>
            <h3 class="error-title">QR Code invalide</h3>
            <p class="error-message">Le code ne contient pas un numéro de téléphone valide</p>
            <button class="retry-btn" onclick="retryScan()">
                <i class="fas fa-redo"></i>
                Réessayer
            </button>
        </div>
    `;
    
    addToHistory({
        type: 'invalid',
        phone: 'Inconnu',
        status: 'invalid',
        reason: 'QR Code invalide'
    });
}

function showUserNotFound() {
    const resultContent = document.getElementById('resultContent');
    resultContent.innerHTML = `
        <div class="result-not-found">
            <div class="not-found-icon">
                <i class="fas fa-user-slash"></i>
            </div>
            <h3 class="not-found-title">Utilisateur introuvable</h3>
            <p class="not-found-message">Aucun compte ne correspond à ce numéro de téléphone</p>
            <button class="retry-btn" onclick="retryScan()">
                <i class="fas fa-redo"></i>
                Réessayer
            </button>
        </div>
    `;
    
    addToHistory({
        type: 'not_found',
        phone: 'Inconnu',
        status: 'not_found',
        reason: 'Utilisateur non trouvé'
    });
}

function showUserResult(userData, tickets) {
    currentUserData = userData;
    const hasTickets = tickets.length > 0;
    
    const resultContent = document.getElementById('resultContent');
    
    resultContent.innerHTML = `
        <div class="user-result">
            <!-- En-tête utilisateur -->
            <div class="user-header">
                <div class="user-avatar">
                    ${userData.photoURL ? 
                        `<img src="${userData.photoURL}" alt="${userData.username}" 
                              onerror="this.onerror=null; this.parentElement.innerHTML='<i class=\\'fas fa-user\\'></i>';">` : 
                        `<i class="fas fa-user"></i>`
                    }
                </div>
                <div class="user-info">
                    <h3 class="user-name">${userData.username}</h3>
                    <p class="user-phone">
                        <i class="fas fa-phone"></i>
                        ${formatPhoneNumber(userData.phone)}
                    </p>
                    ${userData.email ? `
                        <p class="user-email">
                            <i class="fas fa-envelope"></i>
                            ${userData.email}
                        </p>
                    ` : ''}
                </div>
            </div>
            
            <!-- Statistiques -->
            <div class="user-stats">
                <div class="stat ${hasTickets ? 'valid' : 'invalid'}">
                    <div class="stat-icon">
                        <i class="fas fa-ticket-alt"></i>
                    </div>
                    <div class="stat-info">
                        <div class="stat-value">${hasTickets ? tickets.length : '0'}</div>
                        <div class="stat-label">Tickets disponibles</div>
                    </div>
                </div>
                <div class="stat">
                    <div class="stat-icon">
                        <i class="fas fa-check-circle"></i>
                    </div>
                    <div class="stat-info">
                        <div class="stat-value" id="selectedCount">0</div>
                        <div class="stat-label">Sélectionnés</div>
                    </div>
                </div>
            </div>
            
            <!-- Section tickets avec cases à cocher -->
            <div class="tickets-section">
                <h4><i class="fas fa-ticket-alt"></i> Tickets disponibles</h4>
                
                ${hasTickets ? `
                    <div class="tickets-list" id="ticketsList">
                        ${tickets.map((ticket, index) => createTicketCardWithCheckbox(ticket, index)).join('')}
                    </div>
                    
                    <div class="selection-info" style="margin-top: 15px; padding: 10px; background: #f8f9fa; border-radius: 8px; font-size: 14px; color: #666;">
                        <i class="fas fa-info-circle" style="color: #FF6B35;"></i>
                        Sélectionnez les tickets à valider. Une fois validé, un ticket ne pourra plus être utilisé.
                    </div>
                ` : `
                    <div class="no-tickets" style="text-align: center; padding: 30px; background: #f8f9fa; border-radius: 10px; margin-top: 20px;">
                        <i class="fas fa-ticket-alt" style="font-size: 40px; color: #6c757d; margin-bottom: 15px;"></i>
                        <h4 style="color: #6c757d; margin-bottom: 10px;">Aucun ticket disponible</h4>
                        <p style="color: #6c757d;">Tous les tickets ont déjà été validés.</p>
                    </div>
                `}
            </div>
            
            <!-- Actions de validation -->
            <div class="validation-section">
                <div class="validation-actions">
                    ${hasTickets ? `
                        <button class="btn-validate" onclick="validateSelectedTickets()" id="validateBtn">
                            <i class="fas fa-check"></i>
                            Autoriser l'accès (<span id="validateCount">0</span>)
                        </button>
                    ` : `
                        <button class="btn-reject" onclick="showAlreadyValidated()">
                            <i class="fas fa-ban"></i>
                            Accès refusé
                        </button>
                    `}
                    <button class="btn-cancel" onclick="retryScan()">
                        <i class="fas fa-redo"></i>
                        Scanner à nouveau
                    </button>
                </div>
            </div>
        </div>
    `;
    
    // Mettre à jour le compteur
    updateSelectionCount();
}

function createTicketCardWithCheckbox(ticket, index) {
    const isDefault = ticket.isDefault || false;
    const ticketId = ticket.id || 'ticket_' + index;
    
    return `
        <div class="ticket-card-selectable" data-ticket-id="${ticketId}" data-order-number="${ticket.orderNumber}">
            <div class="ticket-select-header">
                <label class="ticket-checkbox">
                    <input type="checkbox" class="ticket-checkbox-input" 
                           data-ticket-id="${ticketId}" 
                           data-order-number="${ticket.orderNumber}"
                           onchange="toggleTicketSelection('${ticketId}', '${ticket.orderNumber}', this.checked)">
                    <span class="checkmark"></span>
                </label>
                <div class="ticket-select-info">
                    <strong class="ticket-number">${ticket.orderNumber}</strong>
                    <span class="ticket-date">${formatDateShort(ticket.validatedDate)}</span>
                </div>
            </div>
            <div class="ticket-select-body">
                <h5 class="ticket-title">${ticket.eventTitle}</h5>
                <div class="ticket-details">
                    <span class="ticket-price">
                        <i class="fas fa-money-bill-wave"></i> ${formatPrice(ticket.ticketPrice)}
                    </span>
                    <span class="ticket-validator">
                        <i class="fas fa-user-check"></i> ${ticket.validatedBy}
                    </span>
                </div>
                ${isDefault ? '<span class="ticket-badge">Par défaut</span>' : ''}
            </div>
        </div>
    `;
}

// =============================================
// GESTION DES SÉLECTIONS DE TICKETS
// =============================================
function toggleTicketSelection(ticketId, orderNumber, isChecked) {
    if (isChecked) {
        selectedTicketIds.add(ticketId);
        selectedTicketIds.add(orderNumber);
    } else {
        selectedTicketIds.delete(ticketId);
        selectedTicketIds.delete(orderNumber);
    }
    
    updateSelectionCount();
}

function updateSelectionCount() {
    const selectedCount = selectedTicketIds.size / 2; // Car on stocke id et orderNumber
    document.getElementById('selectedCount').textContent = selectedCount;
    document.getElementById('validateCount').textContent = selectedCount;
    
    // Activer/désactiver le bouton de validation
    const validateBtn = document.getElementById('validateBtn');
    if (validateBtn) {
        validateBtn.disabled = selectedCount === 0;
        validateBtn.style.opacity = selectedCount === 0 ? '0.6' : '1';
    }
}

// =============================================
// VALIDATION DES TICKETS SÉLECTIONNÉS
// =============================================
async function validateSelectedTickets() {
    if (!currentUserData || selectedTicketIds.size === 0) {
        showMessage('Aucun ticket sélectionné', 'error');
        return;
    }
    
    try {
        const adminEmail = localStorage.getItem('userEmail') || 'scan_system';
        const now = new Date();
        
        // Convertir le Set en Array
        const selectedArray = Array.from(selectedTicketIds);
        const ticketIds = selectedArray.filter((item, index) => index % 2 === 0); // IDs
        const orderNumbers = selectedArray.filter((item, index) => index % 2 === 1); // OrderNumbers
        
        // Enregistrer chaque validation dans Firebase
        for (let i = 0; i < ticketIds.length; i++) {
            const ticketId = ticketIds[i];
            const orderNumber = orderNumbers[i];
            
            await window.db.collection('ticket_validations').add({
                userId: currentUserData.id,
                username: currentUserData.username,
                phone: currentUserData.phone,
                ticketId: ticketId,
                orderNumber: orderNumber,
                validated: true,
                validator: adminEmail,
                timestamp: now.toISOString(),
                eventTitle: getTicketTitleById(ticketId) || 'Événement',
                validationType: 'single_use'
            });
            
            // Marquer le ticket comme utilisé dans localStorage
            saveTicketValidation(currentUserData.id, ticketId, orderNumber);
        }
        
        // Ajouter à l'historique local
        addToHistory({
            type: 'ticket_validation',
            userId: currentUserData.id,
            username: currentUserData.username,
            phone: currentUserData.phone,
            status: 'validated',
            reason: `${ticketIds.length} ticket(s) validé(s)`,
            ticketCount: ticketIds.length,
            ticketIds: ticketIds,
            timestamp: now
        });
        
        // Afficher le résultat
        showValidationResult(true, ticketIds.length);
        
    } catch (error) {
        console.error('❌ Erreur validation tickets:', error);
        showMessage('Erreur lors de la validation', 'error');
    }
}

function getTicketTitleById(ticketId) {
    const ticket = currentUserTickets.find(t => t.id === ticketId);
    return ticket ? ticket.eventTitle : 'Événement';
}

function saveTicketValidation(userId, ticketId, orderNumber) {
    try {
        const validations = JSON.parse(localStorage.getItem(CACHE_KEYS.VALIDATED_TICKETS) || '[]');
        
        validations.push({
            userId: userId,
            ticketId: ticketId,
            orderNumber: orderNumber,
            validated: true,
            validatedAt: new Date().toISOString()
        });
        
        localStorage.setItem(CACHE_KEYS.VALIDATED_TICKETS, JSON.stringify(validations));
    } catch (error) {
        console.log('⚠️ Erreur sauvegarde validation locale');
    }
}

// =============================================
// AFFICHAGE SI DÉJÀ VALIDÉ
// =============================================
function showAlreadyValidated() {
    const resultContent = document.getElementById('resultContent');
    
    resultContent.innerHTML = `
        <div class="already-validated">
            <div class="already-icon">
                <i class="fas fa-exclamation-circle"></i>
            </div>
            <h3 class="already-title">Accès refusé</h3>
            <p class="already-message">
                ${currentUserData ? currentUserData.username : 'Cet utilisateur'} n'a plus de tickets valides.
            </p>
            <div class="already-details">
                <p><i class="fas fa-info-circle"></i> Tous les tickets ont déjà été validés précédemment.</p>
                <p><i class="fas fa-clock"></i> Un ticket ne peut être utilisé qu'une seule fois.</p>
            </div>
            <button class="btn-continue" onclick="retryScan()">
                <i class="fas fa-redo"></i>
                Scanner un autre utilisateur
            </button>
        </div>
    `;
    
    addToHistory({
        type: 'already_validated',
        userId: currentUserData?.id,
        username: currentUserData?.username,
        phone: currentUserData?.phone,
        status: 'rejected',
        reason: 'Tous les tickets déjà validés',
        timestamp: new Date()
    });
}

// =============================================
// AFFICHAGE RÉSULTAT VALIDATION
// =============================================
function showValidationResult(isValid, ticketCount = 0) {
    const resultContent = document.getElementById('resultContent');
    
    resultContent.innerHTML = `
        <div class="validation-result ${isValid ? 'success' : 'error'}">
            <div class="result-icon">
                <i class="fas fa-${isValid ? 'check-circle' : 'times-circle'}"></i>
            </div>
            <h3 class="result-title">${isValid ? '✅ Accès Autorisé' : '❌ Accès Refusé'}</h3>
            <p class="result-message">
                ${isValid ? 
                    `${ticketCount} ticket(s) validé(s) avec succès` : 
                    'Aucun ticket valide disponible'
                }
            </p>
            
            <div class="result-details">
                <div class="detail-item">
                    <i class="fas fa-user"></i>
                    <span>${currentUserData.username}</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-phone"></i>
                    <span>${formatPhoneNumber(currentUserData.phone)}</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-ticket-alt"></i>
                    <span>${ticketCount} ticket(s) validé(s)</span>
                </div>
                <div class="detail-item">
                    <i class="fas fa-clock"></i>
                    <span>${formatTime(new Date())}</span>
                </div>
            </div>
            
            <div class="validation-warning" style="margin-top: 20px; padding: 15px; background: #fff3cd; border: 1px solid #ffeaa7; border-radius: 8px; color: #856404;">
                <i class="fas fa-exclamation-triangle"></i>
                <strong>Attention :</strong> Ces tickets ne pourront plus être utilisés pour cet événement.
            </div>
            
            <button class="btn-continue" onclick="retryScan()" style="margin-top: 20px;">
                <i class="fas fa-redo"></i>
                Scanner suivant
            </button>
        </div>
    `;
}

function showResultError(title, message) {
    const resultContent = document.getElementById('resultContent');
    resultContent.innerHTML = `
        <div class="result-error">
            <div class="error-icon">
                <i class="fas fa-exclamation-triangle"></i>
            </div>
            <h3 class="error-title">${title}</h3>
            <p class="error-message">${message}</p>
            <button class="retry-btn" onclick="retryScan()">
                <i class="fas fa-redo"></i>
                Réessayer
            </button>
        </div>
    `;
}

// =============================================
// GESTION TORCHE
// =============================================
async function toggleTorch() {
    console.log('🔦 Activation torche...');
    
    try {
        const videoElement = document.querySelector('#qr-reader video');
        if (!videoElement || !videoElement.srcObject) {
            showMessage('Caméra non disponible', 'error');
            return;
        }
        
        const stream = videoElement.srcObject;
        const track = stream.getVideoTracks()[0];
        
        if (!track) {
            showMessage('Piste vidéo non disponible', 'error');
            return;
        }
        
        // Vérifier si la torche est supportée
        if (track.getCapabilities && track.getCapabilities().torch) {
            const newTorchState = !flashOn;
            
            await track.applyConstraints({
                advanced: [{ torch: newTorchState }]
            });
            
            flashOn = newTorchState;
            updateTorchUI();
            
            showMessage(`Torche ${flashOn ? 'activée' : 'désactivée'}`, 'success');
        } else {
            showMessage('Torche non disponible sur cet appareil', 'error');
        }
        
    } catch (error) {
        console.error('❌ Erreur torche:', error);
        showMessage('Erreur de contrôle de la torche', 'error');
    }
}

function checkTorchAvailability() {
    const videoElement = document.querySelector('#qr-reader video');
    if (!videoElement || !videoElement.srcObject) return;
    
    const stream = videoElement.srcObject;
    const track = stream.getVideoTracks()[0];
    
    if (track && track.getCapabilities && track.getCapabilities().torch) {
        console.log('✅ Torche disponible');
        document.getElementById('torchBtn').style.display = 'flex';
    }
}

function updateTorchUI() {
    const torchBtn = document.getElementById('torchBtn');
    if (!torchBtn) return;
    
    if (flashOn) {
        torchBtn.innerHTML = '<i class="fas fa-lightbulb"></i><span>Torche</span>';
        torchBtn.classList.add('active');
    } else {
        torchBtn.innerHTML = '<i class="far fa-lightbulb"></i><span>Torche</span>';
        torchBtn.classList.remove('active');
    }
}

// =============================================
// GESTION HISTORIQUE
// =============================================
function loadScanHistory() {
    try {
        const saved = localStorage.getItem(CACHE_KEYS.SCAN_HISTORY);
        if (saved) {
            scanHistory = JSON.parse(saved);
            console.log(`📋 Historique chargé: ${scanHistory.length} scans`);
        }
    } catch (error) {
        console.error('❌ Erreur chargement historique:', error);
        scanHistory = [];
    }
}

function addToHistory(scanData) {
    const entry = {
        id: Date.now(),
        timestamp: new Date(),
        ...scanData
    };
    
    scanHistory.unshift(entry);
    
    // Limiter à 50 entrées
    if (scanHistory.length > 50) {
        scanHistory = scanHistory.slice(0, 50);
    }
    
    // Sauvegarder
    try {
        localStorage.setItem(CACHE_KEYS.SCAN_HISTORY, JSON.stringify(scanHistory));
    } catch (error) {
        console.error('❌ Erreur sauvegarde historique:', error);
    }
    
    // Mettre à jour l'interface
    updateStats();
    
    // Mettre à jour l'affichage si l'historique est ouvert
    if (document.getElementById('historySection').style.display === 'block') {
        displayHistory();
    }
}

function toggleHistory() {
    const scannerSection = document.getElementById('scannerSection');
    const historySection = document.getElementById('historySection');
    const resultSection = document.getElementById('resultSection');
    
    if (historySection.style.display === 'block') {
        // Fermer l'historique
        historySection.style.display = 'none';
        scannerSection.style.display = 'block';
        resultSection.style.display = 'none';
        retryScan();
    } else {
        // Ouvrir l'historique
        scannerSection.style.display = 'none';
        resultSection.style.display = 'none';
        historySection.style.display = 'block';
        
        // Arrêter le scanner
        if (scanner && isScannerActive) {
            try {
                scanner.stop();
                isScannerActive = false;
            } catch (e) {
                console.log('Scanner déjà arrêté');
            }
        }
        
        // Afficher l'historique
        displayHistory();
    }
}

function displayHistory(filter = 'all') {
    const historyList = document.getElementById('historyList');
    
    if (scanHistory.length === 0) {
        historyList.innerHTML = `
            <div class="empty-history">
                <i class="fas fa-history"></i>
                <h3>Aucun scan enregistré</h3>
                <p>L'historique des scans apparaîtra ici</p>
            </div>
        `;
        return;
    }
    
    // Filtrer l'historique
    let filteredHistory = scanHistory;
    if (filter !== 'all') {
        filteredHistory = scanHistory.filter(scan => scan.status === filter);
    }
    
    // Mettre à jour les boutons de filtre
    document.querySelectorAll('.filter-btn').forEach(btn => {
        const btnText = btn.textContent.toLowerCase();
        const isActive = (filter === 'all' && btnText.includes('tous')) ||
                        (filter === 'validated' && btnText.includes('validé')) ||
                        (filter === 'rejected' && btnText.includes('refusé'));
        
        btn.classList.toggle('active', isActive);
    });
    
    // Afficher l'historique
    historyList.innerHTML = filteredHistory.map(scan => {
        let statusClass = scan.status || 'unknown';
        let statusIcon = 'fa-question-circle';
        let statusText = 'Inconnu';
        
        switch(statusClass) {
            case 'validated':
            case 'ticket_validation':
                statusIcon = 'fa-check-circle';
                statusText = 'Validé';
                break;
            case 'rejected':
            case 'already_validated':
                statusIcon = 'fa-times-circle';
                statusText = 'Refusé';
                break;
            case 'not_found':
                statusIcon = 'fa-user-slash';
                statusText = 'Introuvable';
                break;
            case 'invalid':
                statusIcon = 'fa-exclamation-circle';
                statusText = 'Invalide';
                break;
        }
        
        return `
            <div class="history-item ${statusClass}">
                <div class="history-icon">
                    <i class="fas ${statusIcon}"></i>
                </div>
                <div class="history-content">
                    <h4>${scan.username || 'Utilisateur inconnu'}</h4>
                    <p class="history-phone">${scan.phone ? formatPhoneNumber(scan.phone) : 'N/A'}</p>
                    <div class="history-footer">
                        <span class="history-status">${statusText}</span>
                        ${scan.ticketCount ? `
                            <span class="history-tickets">
                                <i class="fas fa-ticket-alt"></i>
                                ${scan.ticketCount} ticket(s)
                            </span>
                        ` : ''}
                        <span class="history-time">${formatTime(scan.timestamp)}</span>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function filterHistory(filterType) {
    displayHistory(filterType);
}

// =============================================
// FONCTIONS UTILITAIRES
// =============================================
function closeResult() {
    document.getElementById('resultSection').style.display = 'none';
    document.getElementById('scannerSection').style.display = 'block';
    retryScan();
}

async function retryScan() {
    // Réinitialiser l'interface
    const scannerArea = document.querySelector('.scanner-area');
    if (scannerArea) {
        scannerArea.classList.remove('scan-success');
    }
    
    document.getElementById('resultSection').style.display = 'none';
    document.getElementById('scannerSection').style.display = 'block';
    document.getElementById('historySection').style.display = 'none';
    
    // Réinitialiser les données
    currentUserData = null;
    currentUserTickets = [];
    selectedTicketIds.clear();
    
    // Redémarrer le scanner
    if (scanner) {
        try {
            await scanner.stop();
            isScannerActive = false;
        } catch (e) {
            console.log('Scanner déjà arrêté');
        }
        
        // Réinitialiser le scanner
        await initScanner();
    }
}

function updateScannerStatus(state, message) {
    const statusElement = document.getElementById('scannerStatus');
    if (!statusElement) return;
    
    const icon = statusElement.querySelector('i');
    const text = statusElement.querySelector('p');
    
    if (icon && text) {
        icon.className = state === 'active' ? 'fas fa-video' : 'fas fa-video-slash';
        icon.style.color = state === 'active' ? '#2ed573' : '#666';
        text.textContent = message;
    }
}

function updateStats() {
    const totalScans = scanHistory.length;
    const validatedScans = scanHistory.filter(s => s.status === 'validated' || s.status === 'ticket_validation').length;
    const rejectedScans = scanHistory.filter(s => s.status === 'rejected' || s.status === 'already_validated').length;
    
    document.getElementById('totalScans').textContent = totalScans;
    document.getElementById('validatedScans').textContent = validatedScans;
    document.getElementById('rejectedScans').textContent = rejectedScans;
    document.getElementById('scansCount').textContent = totalScans + ' scans';
}

function showMessage(message, type = 'info') {
    // Supprimer les anciens messages
    const oldMessages = document.querySelectorAll('.message');
    oldMessages.forEach(msg => msg.remove());
    
    const messageEl = document.createElement('div');
    messageEl.className = `message ${type}`;
    messageEl.textContent = message;
    messageEl.style.cssText = `
        position: fixed;
        top: 100px;
        left: 50%;
        transform: translateX(-50%);
        background: ${type === 'error' ? '#ff4757' : 
                    type === 'success' ? '#2ed573' : 
                    '#FF6B35'};
        color: white;
        padding: 12px 24px;
        border-radius: 25px;
        box-shadow: 0 8px 25px rgba(0, 0, 0, 0.2);
        z-index: 10000;
        font-weight: 600;
        font-size: 14px;
        max-width: 80%;
        text-align: center;
        backdrop-filter: blur(10px);
        border: 2px solid rgba(255, 255, 255, 0.2);
        opacity: 0;
        animation: fadeIn 0.3s ease forwards;
    `;
    
    document.body.appendChild(messageEl);
    
    setTimeout(() => {
        if (messageEl.parentNode) {
            messageEl.style.animation = 'fadeOut 0.3s ease forwards';
            setTimeout(() => {
                if (messageEl.parentNode) {
                    messageEl.parentNode.removeChild(messageEl);
                }
            }, 300);
        }
    }, 3000);
}

function playScanSound() {
    try {
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = 1000;
        oscillator.type = 'sine';
        
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.1);
        
    } catch (error) {
        // Ignorer si AudioContext n'est pas supporté
    }
}

// =============================================
// FONCTIONS DE FORMATAGE
// =============================================
function formatPhoneNumber(phone) {
    if (!phone) return 'N/A';
    
    const digits = phone.replace(/\D/g, '');
    
    if (digits.length === 9) {
        return `0${digits.substring(0, 2)} ${digits.substring(2, 4)} ${digits.substring(4, 6)} ${digits.substring(6, 8)} ${digits.substring(8)}`;
    }
    
    return phone;
}

function formatDateTime(date) {
    if (!date) return 'N/A';
    try {
        const d = new Date(date);
        return d.toLocaleString('fr-FR', {
            day: '2-digit',
            month: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
    } catch (error) {
        return date;
    }
}

function formatDateShort(date) {
    if (!date) return 'N/A';
    try {
        const d = new Date(date);
        return d.toLocaleDateString('fr-FR', {
            day: '2-digit',
            month: 'short'
        });
    } catch (error) {
        return date;
    }
}

function formatTime(date) {
    if (!date) return '';
    try {
        const d = new Date(date);
        return d.toLocaleTimeString('fr-FR', {
            hour: '2-digit',
            minute: '2-digit'
        });
    } catch (error) {
        return '';
    }
}

function formatPrice(price) {
    if (!price) return '0 F';
    if (typeof price === 'number') {
        return price.toLocaleString('fr-FR') + ' F';
    } else if (typeof price === 'string') {
        if (price.includes('F')) {
            return price;
        }
        const numericPrice = price.replace(/\D/g, '');
        return parseInt(numericPrice || 0).toLocaleString('fr-FR') + ' F';
    }
    return '0 F';
}

// =============================================
// FONCTIONS DE DEBUG
// =============================================
function toggleDebug() {
    const panel = document.getElementById('debugPanel');
    panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
}

function debugLog(message) {
    const content = document.getElementById('debugContent');
    const time = new Date().toLocaleTimeString();
    content.innerHTML = `<div>[${time}] ${message}</div>` + content.innerHTML;
    
    // Limiter à 10 lignes
    const lines = content.querySelectorAll('div');
    if (lines.length > 10) {
        lines[lines.length - 1].remove();
    }
}

// Test manuel
function testManualScan() {
    console.log('🧪 Test manuel');
    handleQRScan('0555084758');
}

// =============================================
// STYLES CSS POUR LES CHECKBOX
// =============================================
const style = document.createElement('style');
style.textContent = `
    @keyframes fadeIn {
        from {
            opacity: 0;
            transform: translateX(-50%) translateY(-10px);
        }
        to {
            opacity: 1;
            transform: translateX(-50%) translateY(0);
        }
    }
    
    @keyframes fadeOut {
        from {
            opacity: 1;
            transform: translateX(-50%) translateY(0);
        }
        to {
            opacity: 0;
            transform: translateX(-50%) translateY(-10px);
        }
    }
    
    @keyframes loading {
        0% { transform: translateX(-100%); }
        100% { transform: translateX(300%); }
    }
    
    @keyframes pulse {
        0% { box-shadow: 0 0 0 0 rgba(255, 107, 53, 0.4); }
        70% { box-shadow: 0 0 0 10px rgba(255, 107, 53, 0); }
        100% { box-shadow: 0 0 0 0 rgba(255, 107, 53, 0); }
    }
    
    @keyframes spin {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(360deg); }
    }
    
    @keyframes scanLine {
        0% { top: 0; }
        100% { top: 100%; }
    }
    
    .scan-success {
        animation: pulse 0.5s ease-in-out;
    }
    
    .fa-spin {
        animation: spin 1s linear infinite;
    }
    
    .progress-bar {
        animation: loading 1.5s ease-in-out infinite;
    }
    
    .scanner-area::before {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        height: 3px;
        background: linear-gradient(90deg, transparent, var(--orange-primary), transparent);
        animation: scanLine 2s linear infinite;
        z-index: 10;
    }
    
    .torch-btn.active {
        background: var(--orange-primary);
        color: var(--white);
        box-shadow: 0 0 20px rgba(255, 107, 53, 0.5);
    }
    
    /* Styles pour les tickets avec checkbox */
    .ticket-card-selectable {
        background: white;
        border: 2px solid #e9ecef;
        border-radius: 10px;
        padding: 15px;
        margin-bottom: 12px;
        transition: all 0.3s ease;
    }
    
    .ticket-card-selectable:hover {
        border-color: #FF6B35;
        box-shadow: 0 4px 12px rgba(255, 107, 53, 0.1);
    }
    
    .ticket-select-header {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-bottom: 10px;
        padding-bottom: 10px;
        border-bottom: 1px solid #f1f3f4;
    }
    
    .ticket-checkbox {
        display: block;
        position: relative;
        cursor: pointer;
        width: 24px;
        height: 24px;
    }
    
    .ticket-checkbox-input {
        position: absolute;
        opacity: 0;
        cursor: pointer;
        height: 0;
        width: 0;
    }
    
    .checkmark {
        position: absolute;
        top: 0;
        left: 0;
        height: 24px;
        width: 24px;
        background-color: #fff;
        border: 2px solid #ddd;
        border-radius: 6px;
        transition: all 0.3s ease;
    }
    
    .ticket-checkbox-input:checked ~ .checkmark {
        background-color: #28a745;
        border-color: #28a745;
    }
    
    .checkmark:after {
        content: "";
        position: absolute;
        display: none;
    }
    
    .ticket-checkbox-input:checked ~ .checkmark:after {
        display: block;
        left: 9px;
        top: 5px;
        width: 5px;
        height: 10px;
        border: solid white;
        border-width: 0 2px 2px 0;
        transform: rotate(45deg);
    }
    
    .ticket-select-info {
        flex: 1;
    }
    
    .ticket-number {
        color: #212529;
        font-weight: 600;
        font-size: 15px;
    }
    
    .ticket-date {
        color: #6c757d;
        font-size: 12px;
        margin-left: 10px;
    }
    
    .ticket-title {
        color: #212529;
        margin: 0 0 8px 0;
        font-size: 16px;
    }
    
    .ticket-details {
        display: flex;
        gap: 15px;
        font-size: 13px;
        color: #6c757d;
    }
    
    .ticket-badge {
        display: inline-block;
        background: #9370DB;
        color: white;
        padding: 3px 8px;
        border-radius: 12px;
        font-size: 11px;
        font-weight: 600;
        margin-top: 8px;
    }
    
    .selection-info {
        animation: fadeIn 0.3s ease;
    }
    
    #validateBtn:disabled {
        cursor: not-allowed;
    }
    
    .already-validated {
        text-align: center;
        padding: 30px 20px;
    }
    
    .already-icon {
        font-size: 60px;
        color: #ffc107;
        margin-bottom: 20px;
    }
    
    .already-title {
        color: #856404;
        font-size: 22px;
        margin-bottom: 10px;
    }
    
    .already-message {
        color: #666;
        margin-bottom: 20px;
    }
    
    .already-details {
        background: #fff3cd;
        border-radius: 8px;
        padding: 15px;
        margin: 20px 0;
        text-align: left;
    }
    
    .already-details p {
        margin: 8px 0;
        display: flex;
        align-items: flex-start;
        gap: 10px;
    }
    
    .validation-warning {
        animation: fadeIn 0.5s ease;
    }
`;
document.head.appendChild(style);

// =============================================
// EXPORT DES FONCTIONS GLOBALES
// =============================================
window.toggleTorch = toggleTorch;
window.toggleHistory = toggleHistory;
window.closeResult = closeResult;
window.validateSelectedTickets = validateSelectedTickets;
window.retryScan = retryScan;
window.filterHistory = filterHistory;
window.testManualScan = testManualScan;
window.toggleDebug = toggleDebug;
window.toggleTicketSelection = toggleTicketSelection;
window.showAlreadyValidated = showAlreadyValidated;

console.log('✅ Scan QR Code avec validation unique initialisé');