// Variables globales POUR LA PAGE MES TICKETS
let currentUserData = null;
let menuOpen = false;
let userTickets = [];
let selectedTicket = null;

// Configuration du cache
const CACHE_KEYS = {
    BALANCE: 'userBalance',
    USER_ID: 'currentUserId',
    USER_TICKETS: 'userValidatedTickets'
};

// =============================================
// FONCTIONS DE NAVIGATION ET PROFIL
// =============================================

// Navigation
function navigateTo(page) {
    document.body.style.opacity = '0.7';
    document.body.style.transition = 'opacity 0.1s ease';
    
    setTimeout(() => {
        window.location.href = page;
    }, 100);
}

// Chargement du solde
function loadUserBalance() {
    displayBalanceFromCache();
    loadFreshBalanceInBackground();
}

function displayBalanceFromCache() {
    const balanceElement = document.getElementById('balanceAmount');
    if (!balanceElement) return;
    
    const cachedBalance = localStorage.getItem(CACHE_KEYS.BALANCE) || '0';
    balanceElement.textContent = cachedBalance + ' F';
}

async function loadFreshBalanceInBackground() {
    try {
        const userId = localStorage.getItem(CACHE_KEYS.USER_ID);
        if (!userId) return;

        const userDoc = await db.collection('users').doc(userId).get();
        if (userDoc.exists) {
            const userData = userDoc.data();
            const balance = userData.balance || 0;
            
            updateBalanceDisplay(balance.toString());
            localStorage.setItem(CACHE_KEYS.BALANCE, balance.toString());
            
            if (!currentUserData) {
                currentUserData = {
                    username: userData.username || 'Utilisateur',
                    balance: balance,
                    photoURL: userData.photoURL || null,
                    phone1: userData.phone1 || 'Non renseigné',
                    userId: userId
                };
                updateUserProfile(currentUserData);
            }
        }
    } catch (error) {
        console.log('⚠️ Solde non mis à jour:', error);
    }
}

function updateBalanceDisplay(balance) {
    const balanceElement = document.getElementById('balanceAmount');
    if (!balanceElement) return;
    
    balanceElement.textContent = balance + ' F';
}

// Mise à jour du profil
function updateUserProfile(userData) {
    const profileCircle = document.getElementById('profileCircle');
    if (profileCircle) {
        if (userData.photoURL) {
            profileCircle.innerHTML = `<img src="${userData.photoURL}" alt="Photo de profil">`;
        } else {
            const initial = userData.username ? userData.username.charAt(0).toUpperCase() : 'U';
            profileCircle.textContent = initial;
        }
    }
    
    setTimeout(() => {
        const userNameElement = document.getElementById('userName');
        const userPhoneElement = document.getElementById('userPhone');
        const profileImage = document.getElementById('profileImage');
        
        if (userNameElement) {
            userNameElement.textContent = userData.username || 'Utilisateur';
        }
        
        if (userPhoneElement) {
            userPhoneElement.textContent = userData.phone1 || 'Non renseigné';
        }
        
        if (profileImage && userData.photoURL) {
            profileImage.innerHTML = '';
            profileImage.style.backgroundImage = `url(${userData.photoURL})`;
            profileImage.style.backgroundSize = 'cover';
            profileImage.style.backgroundPosition = 'center';
        }
    }, 300);
}

// =============================================
// CHARGEMENT DES TICKETS (EXACTEMENT COMME ADMIN)
// =============================================

// Charger les tickets de l'utilisateur avec écoute en temps réel
async function loadUserTickets() {
    try {
        const userId = localStorage.getItem(CACHE_KEYS.USER_ID);
        if (!userId) {
            showNoTicketsMessage();
            return;
        }
        
        console.log('🔄 Chargement des tickets pour utilisateur:', userId);
        
        // 1. D'abord charger depuis le cache
        const cachedTickets = localStorage.getItem('user_tickets_cache_' + userId);
        if (cachedTickets) {
            userTickets = JSON.parse(cachedTickets);
            updateTicketsDisplay();
        }
        
        // 2. Charger depuis Firestore
        const ticketsSnapshot = await db.collection('users').doc(userId).collection('tickets')
            .orderBy('validatedDate', 'desc')
            .get();
        
        userTickets = [];
        if (!ticketsSnapshot.empty) {
            ticketsSnapshot.forEach(doc => {
                const ticketData = doc.data();
                userTickets.push({
                    id: doc.id,
                    ...ticketData,
                    validatedDate: ticketData.validatedDate ? new Date(ticketData.validatedDate) : new Date(),
                    purchaseDate: ticketData.purchaseDate ? new Date(ticketData.purchaseDate) : new Date()
                });
            });
            
            // Mettre à jour le cache
            localStorage.setItem('user_tickets_cache_' + userId, JSON.stringify(userTickets));
            
            console.log(`✅ ${userTickets.length} tickets chargés pour l'utilisateur`);
            updateTicketsDisplay();
        } else {
            showNoTicketsMessage();
        }
        
        // 3. ÉCOUTE EN TEMPS RÉEL DES NOUVEAUX TICKETS
        setupRealTimeTicketListener(userId);
        
    } catch (error) {
        console.error('❌ Erreur chargement tickets utilisateur:', error);
        showNoTicketsMessage();
    }
}

// Écoute en temps réel des nouveaux tickets
function setupRealTimeTicketListener(userId) {
    console.log('🔔 Activation écoute temps réel tickets...');
    
    db.collection('users').doc(userId).collection('tickets')
        .orderBy('validatedDate', 'desc')
        .onSnapshot((snapshot) => {
            console.log('🔄 Mise à jour temps réel des tickets');
            
            // Récupérer les nouveaux tickets
            const newTickets = [];
            snapshot.docChanges().forEach(change => {
                if (change.type === 'added') {
                    const ticketData = change.doc.data();
                    newTickets.push({
                        id: change.doc.id,
                        ...ticketData,
                        validatedDate: ticketData.validatedDate ? new Date(ticketData.validatedDate) : new Date(),
                        purchaseDate: ticketData.purchaseDate ? new Date(ticketData.purchaseDate) : new Date()
                    });
                    
                    console.log('🎉 NOUVEAU TICKET REÇU !');
                    
                    // Afficher une notification immédiate
                    showTicketNotification(ticketData.eventTitle);
                }
            });
            
            if (newTickets.length > 0) {
                // Ajouter les nouveaux tickets au tableau
                userTickets = [...newTickets, ...userTickets.filter(t => 
                    !newTickets.some(nt => nt.id === t.id)
                )];
                
                // Limiter à 50 tickets max
                userTickets = userTickets.slice(0, 50);
                
                // Mettre à jour l'affichage
                updateTicketsDisplay();
                
                // Mettre à jour le cache
                localStorage.setItem('user_tickets_cache_' + userId, JSON.stringify(userTickets));
            }
        }, (error) => {
            console.error('❌ Erreur écoute temps réel tickets:', error);
        });
}

// Afficher une notification immédiate pour un nouveau ticket
function showTicketNotification(eventTitle) {
    const notification = document.createElement('div');
    notification.className = 'instant-notification';
    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas fa-ticket-alt"></i>
            <div class="notification-text">
                <strong>🎉 Nouveau ticket validé !</strong>
                <p>Votre ticket pour "${eventTitle}" est maintenant disponible</p>
            </div>
        </div>
    `;
    
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: var(--green-primary);
        color: white;
        padding: 16px 20px;
        border-radius: 12px;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
        z-index: 10000;
        font-weight: 600;
        max-width: 300px;
        animation: slideInRight 0.3s ease-out;
        border-left: 4px solid var(--orange-primary);
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        if (notification.parentElement) {
            notification.style.animation = 'slideOutRight 0.3s ease-out forwards';
            setTimeout(() => {
                if (notification.parentElement) {
                    notification.parentElement.removeChild(notification);
                }
            }, 300);
        }
    }, 5000);
}

// Mettre à jour l'affichage des tickets (EXACTEMENT COMME ADMIN)
function updateTicketsDisplay() {
    const notificationsSection = document.getElementById('notificationsSection');
    const noTicketsSection = document.getElementById('noTicketsSection');
    const ticketsCount = document.getElementById('ticketsCount');
    
    if (!notificationsSection || !noTicketsSection) return;
    
    if (userTickets.length === 0) {
        notificationsSection.style.display = 'none';
        noTicketsSection.style.display = 'block';
        if (ticketsCount) ticketsCount.textContent = '0';
        return;
    }
    
    noTicketsSection.style.display = 'none';
    notificationsSection.style.display = 'block';
    
    if (ticketsCount) ticketsCount.textContent = userTickets.length;
    
    // Afficher les tickets EXACTEMENT comme sur admin
    const ticketsGrid = document.getElementById('ticketsGrid');
    if (ticketsGrid) {
        ticketsGrid.innerHTML = userTickets.map((ticket, index) => createTicketCard(ticket, index)).join('');
    }
}

// Créer une carte de ticket (EXACTEMENT COMME ADMIN)
function createTicketCard(ticket, index) {
    const isNew = isTicketNew(ticket.validatedDate);
    const eventDate = ticket.eventDate ? new Date(ticket.eventDate) : null;
    const borderColor = 'var(--green-primary)';
    
    return `
        <div class="ticket-card accepted" 
             style="border-left-color: ${borderColor};"
             onclick="showTicketDetails('${ticket.id}')">
            
            ${isNew ? '<span class="new-badge">NOUVEAU</span>' : ''}
            
            <div class="ticket-header">
                <div class="ticket-id">
                    <i class="fas fa-ticket-alt status-icon accepted"></i>
                    ${ticket.orderNumber || 'TICKET-' + (ticket.id ? ticket.id.slice(-8) : index)}
                </div>
                <div class="ticket-time">${formatTime(ticket.validatedDate || ticket.purchaseDate)}</div>
            </div>
            
            <div class="ticket-content">
                <div class="ticket-message">
                    Votre ticket pour <strong>"${ticket.eventTitle || 'Événement'}"</strong> a été validé !
                </div>
                <div class="ticket-price">
                    <i class="fas fa-money-bill-wave"></i>
                    Prix: <strong>${formatPrice(ticket.totalAmount || ticket.ticketPrice)}</strong>
                </div>
            </div>
            
            <div class="ticket-details">
                <div class="user-info">
                    <div class="user-avatar">${getUserInitial(currentUserData?.username || 'U')}</div>
                    <div class="user-info-text">
                        <h4>${currentUserData?.username || 'Vous'}</h4>
                        <p><i class="fas fa-phone"></i> ${currentUserData?.phone1 || 'Téléphone'}</p>
                    </div>
                </div>
                
                <div class="ticket-status-info">
                    <span class="ticket-status status-accepted">
                        <i class="fas fa-check-circle"></i>
                        Validé
                    </span>
                    <div class="ticket-date">${formatDateTime(ticket.validatedDate || ticket.purchaseDate)}</div>
                </div>
            </div>
            
            <div class="ticket-validation-info">
                <small>
                    <i class="fas fa-user-check"></i>
                    Validé par ${ticket.validatedBy || 'Administrateur'}
                    ${ticket.validatedDate ? ` le ${formatDateTime(new Date(ticket.validatedDate))}` : ''}
                </small>
            </div>
        </div>
    `;
}

// Vérifier si un ticket est nouveau (moins de 24h)
function isTicketNew(date) {
    if (!date) return false;
    const now = new Date();
    const diffHours = (now - new Date(date)) / (1000 * 60 * 60);
    return diffHours < 24;
}

// Afficher message aucun ticket
function showNoTicketsMessage() {
    const notificationsSection = document.getElementById('notificationsSection');
    const noTicketsSection = document.getElementById('noTicketsSection');
    
    if (notificationsSection) notificationsSection.style.display = 'none';
    if (noTicketsSection) noTicketsSection.style.display = 'block';
}

// =============================================
// MODAL DÉTAILS TICKET (EXACTEMENT COMME ADMIN)
// =============================================
// Afficher les détails d'un ticket (AVEC CONTENU DIFFÉRENT POUR LE BOUTON "GÉNÉRER UN REÇU")
async function showTicketDetails(ticketId) {
// Fonction pour obtenir le nom du réseau de paiement
function getNetworkName(method) {
    if (!method) return 'Non spécifié';
    
    const networks = {
        'mtn': 'MTN Money',
        'orange': 'Orange Money',
        'moov': 'MOOV Money',
        'wave': 'Wave',
        'livraison': 'Paiement à la livraison',
        'flex': 'FLEX',
        'mtn_money': 'MTN Money',
        'orange_money': 'Orange Money',
        'moov_money': 'MOOV Money'
    };
    
    return networks[method] || method;
}
    const ticket = userTickets.find(t => t.id === ticketId);
    if (!ticket) return;
    
    selectedTicket = ticket;
    
    // Récupérer les données de l'événement si disponible
    let eventData = {};
    if (ticket.eventId) {
        try {
            const eventDoc = await db.collection('publications').doc(ticket.eventId).get();
            if (eventDoc.exists) {
                eventData = eventDoc.data();
            }
        } catch (error) {
            console.error('❌ Erreur chargement événement:', error);
        }
    }
    
    // Récupérer les données du reçu si disponible
    let receiptData = {};
    let hasReceiptQRCode = false;
    let receiptRules = [];
    
    if (ticket.receiptId) {
        try {
            const receiptDoc = await db.collection('receipts').doc(ticket.receiptId).get();
            if (receiptDoc.exists) {
                receiptData = receiptDoc.data();
                hasReceiptQRCode = true;
                receiptRules = receiptData.rules || ["Le ticket est strictement personnel", "Présentation d'une pièce d'identité obligatoire"];
            }
        } catch (error) {
            console.error('❌ Erreur chargement reçu:', error);
        }
    }
    
    // DÉTERMINER LE TYPE DE TICKET
    const isReceiptGeneratedTicket = hasReceiptQRCode; // Ticket venant du bouton "Générer un reçu"
    const isLinkSentTicket = ticket.ticketLink && ticket.receiptLink && !hasReceiptQRCode; // Ticket venant du bouton orange
    
    const modalBody = document.getElementById('ticketModalBody');
    
    if (isReceiptGeneratedTicket) {
        // =============================================
        // AFFICHAGE POUR TICKET GÉNÉRÉ AVEC REÇU (BOUTON VERT)
        // =============================================
        modalBody.innerHTML = `
            <div class="ticket-modal-content">
                <!-- Header avec logo FLEX -->
                <div class="receipt-header-modal">
                    <div class="receipt-logo-modal">
                        <span style="color: #FF6B35;">F</span>LEX
                    </div>
                    <h2 class="receipt-title-modal">REÇU DE TICKET</h2>
                    <p class="receipt-subtitle-modal">Numéro: ${ticket.orderNumber || 'TICKET-' + ticket.id.slice(-8)}</p>
                </div>
                
                <!-- Image de l'événement -->
                <div class="receipt-event-image-modal" style="background-image: url('${eventData.image || ticket.eventImage || 'https://images.unsplash.com/photo-1501281668745-f6f2612e4e70?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'}')"></div>
                
                <!-- Informations du participant -->
                <div class="receipt-info-grid-modal">
                    <div class="receipt-info-card-modal">
                        <span class="receipt-info-label-modal">Nom du participant</span>
                        <span class="receipt-info-value-modal">${currentUserData?.username || 'Utilisateur'}</span>
                    </div>
                    <div class="receipt-info-card-modal">
                        <span class="receipt-info-label-modal">Téléphone</span>
                        <span class="receipt-info-value-modal">${currentUserData?.phone1 || 'Non renseigné'}</span>
                    </div>
                    <div class="receipt-info-card-modal">
                        <span class="receipt-info-label-modal">Événement</span>
                        <span class="receipt-info-value-modal">${ticket.eventTitle || 'Événement'}</span>
                    </div>
                    <div class="receipt-info-card-modal">
                        <span class="receipt-info-label-modal">Lieu</span>
                        <span class="receipt-info-value-modal">${eventData.ticketInfo?.lieu || eventData.lieu || 'Non spécifié'}</span>
                    </div>
                    <div class="receipt-info-card-modal">
                        <span class="receipt-info-label-modal">Date</span>
                        <span class="receipt-info-value-modal">${formatEventDate(eventData.ticketInfo?.date || eventData.date || ticket.eventDate)}</span>
                    </div>
                    <div class="receipt-info-card-modal">
                        <span class="receipt-info-label-modal">Heure de début</span>
                        <span class="receipt-info-value-modal">${eventData.ticketInfo?.heure || 'Non spécifiée'}</span>
                    </div>
                    <div class="receipt-info-card-modal">
                        <span class="receipt-info-label-modal">Prix du ticket</span>
                        <span class="receipt-info-value-modal">${formatPrice(ticket.totalAmount || ticket.ticketPrice)}</span>
                    </div>
                    <div class="receipt-info-card-modal">
                        <span class="receipt-info-label-modal">Moyen de paiement</span>
                        <span class="receipt-info-value-modal">${getNetworkName(ticket.paymentMethod)}</span>
                    </div>
                </div>
                
                <!-- QR Code (GROS) -->
                <div class="qr-code-section-modal">
                    <h3><i class="fas fa-qrcode"></i> CODE QR D'ACCÈS</h3>
                    <div id="ticketQRCodeModal" class="large-qr-code"></div>
                    <p class="qr-code-info">
                        <i class="fas fa-mobile-alt"></i> Numéro d'accès: 
                        <strong>${ticket.userPhone || currentUserData?.phone1 || '0500000000'}</strong>
                    </p>
                    <small>Présentez ce QR code à l'entrée de l'événement</small>
                </div>
                
                <!-- Règles -->
                <div class="rules-section-modal">
                    <h3><i class="fas fa-clipboard-check"></i> RÈGLES ET CONDITIONS</h3>
                    <div class="rules-list-modal">
                        ${receiptRules.map((rule, index) => `
                            <div class="rule-item-modal">
                                <i class="fas fa-check-circle"></i>
                                <span>${rule}</span>
                            </div>
                        `).join('')}
                    </div>
                </div>
                
                <!-- Informations de validation -->
                <div class="validation-info-modal">
                    <div class="validated-by-modal">
                        <i class="fas fa-user-check"></i>
                        <div>
                            <strong>Validé par:</strong> ${ticket.validatedBy || 'Administrateur FLEX'}
                        </div>
                    </div>
                    <div class="validated-date-modal">
                        <i class="fas fa-calendar-check"></i>
                        <div>
                            <strong>Date de validation:</strong> ${formatDateTime(ticket.validatedDate || ticket.purchaseDate)}
                        </div>
                    </div>
                </div>
                
                <div class="modal-actions">
                    <button class="btn-print" onclick="printTicketReceipt('${ticket.id}')">
                        <i class="fas fa-print"></i>
                        Imprimer le reçu
                    </button>
                    <button class="btn-secondary" onclick="closeTicketModal()">
                        <i class="fas fa-times"></i>
                        Fermer
                    </button>
                </div>
            </div>
        `;
        
        // Générer le QR Code (le même que celui généré chez admin)
        generateQRCodeForModal(ticket.userPhone || currentUserData?.phone1 || '0500000000');
        
    } else {
        // =============================================
        // AFFICHAGE POUR TICKET AVEC LIENS (BOUTON ORANGE - ANCIEN STYLE)
        // =============================================
        modalBody.innerHTML = `
            <div class="ticket-modal-content">
                <div class="event-image-modal" style="background-image: url('${eventData.image || ticket.eventImage || 'https://images.unsplash.com/photo-1501281668745-f6f2612e4e70?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'}')"></div>
                
                <div class="ticket-info-grid">
                    <div class="info-item">
                        <span class="info-label">Utilisateur</span>
                        <span class="info-value">${currentUserData?.username || 'Utilisateur'}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Téléphone</span>
                        <span class="info-value">${currentUserData?.phone1 || 'Non renseigné'}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Événement</span>
                        <span class="info-value">${ticket.eventTitle || 'Événement'}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Prix du ticket</span>
                        <span class="info-value">${formatPrice(ticket.totalAmount || ticket.ticketPrice)}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Date d'achat</span>
                        <span class="info-value">${formatDateTime(ticket.purchaseDate)}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Date de validation</span>
                        <span class="info-value">${formatDateTime(ticket.validatedDate)}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Statut</span>
                        <span class="info-value">
                            <span class="ticket-status status-accepted">
                                Validé
                            </span>
                        </span>
                    </div>
                    
                    <div class="info-item">
                        <span class="info-label">Validé par</span>
                        <span class="info-value">${ticket.validatedBy || 'Administrateur FLEX'}</span>
                    </div>
                    <div class="info-item">
                        <span class="info-label">Date de validation</span>
                        <span class="info-value">${formatDateTime(new Date(ticket.validatedDate || ticket.purchaseDate))}</span>
                    </div>
                    
                    ${ticket.eventDate ? `
                    <div class="info-item">
                        <span class="info-label">Date de l'événement</span>
                        <span class="info-value">${formatEventDate(ticket.eventDate)}</span>
                    </div>
                    ` : ''}
                    
                    ${ticket.eventLocation ? `
                    <div class="info-item">
                        <span class="info-label">Lieu</span>
                        <span class="info-value">${ticket.eventLocation}</span>
                    </div>
                    ` : ''}
                    
                    ${ticket.ticketLink ? `
                    <div class="info-item">
                        <span class="info-label">Lien du ticket</span>
                        <span class="info-value">
                            <a href="${ticket.ticketLink}" target="_blank" class="ticket-link">
                                <i class="fas fa-external-link-alt"></i> Voir le ticket
                            </a>
                        </span>
                    </div>
                    ` : ''}
                    
                    ${ticket.receiptLink ? `
                    <div class="info-item">
                        <span class="info-label">Lien du reçu</span>
                        <span class="info-value">
                            <a href="${ticket.receiptLink}" target="_blank" class="ticket-link">
                                <i class="fas fa-external-link-alt"></i> Voir le reçu
                            </a>
                        </span>
                    </div>
                    ` : ''}
                </div>
                
                <div class="status-info-box accepted">
                    <i class="fas fa-check-circle"></i>
                    <div>
                        <h4>Ticket Validé</h4>
                        <p>Ce ticket a été validé par l'administrateur.</p>
                        ${ticket.ticketLink ? `
                        <p class="ticket-links">
                            <a href="${ticket.ticketLink}" target="_blank" class="ticket-link-btn">
                                <i class="fas fa-ticket-alt"></i> Voir le ticket
                            </a>
                            ${ticket.receiptLink ? `
                            <a href="${ticket.receiptLink}" target="_blank" class="ticket-link-btn">
                                <i class="fas fa-receipt"></i> Voir le reçu
                            </a>
                            ` : ''}
                            <button class="ticket-link-btn" onclick="downloadTicket('${ticket.ticketLink || ticket.receiptLink}', 'ticket-${ticket.orderNumber || ticket.id}.pdf')">
                                <i class="fas fa-download"></i> Télécharger
                            </button>
                        </p>
                        ` : ''}
                    </div>
                </div>
                
                <div class="modal-actions">
                    <button class="btn-secondary" onclick="closeTicketModal()">
                        <i class="fas fa-times"></i>
                        Fermer
                    </button>
                    
                    <button class="btn-print" onclick="printTicketValidation('${ticket.id}')">
                        <i class="fas fa-print"></i>
                        Imprimer
                    </button>
                </div>
            </div>
        `;
    }
    
    document.getElementById('ticketModal').style.display = 'block';
}

// Fonction pour générer le QR Code dans le modal
function generateQRCodeForModal(phoneNumber) {
    console.log('📱 Génération QR Code pour modal:', phoneNumber);
    
    const qrCodeContainer = document.getElementById('ticketQRCodeModal');
    if (!qrCodeContainer) {
        console.error('❌ Conteneur QR Code modal non trouvé');
        return;
    }
    
    // Nettoyer le conteneur
    qrCodeContainer.innerHTML = '';
    
    try {
        // Utiliser QRCode.js
        new QRCode(qrCodeContainer, {
            text: phoneNumber,
            width: 250, // Plus grand que chez admin
            height: 250,
            colorDark: "#000000",
            colorLight: "#ffffff",
            correctLevel: QRCode.CorrectLevel.H
        });
        
        console.log('✅ QR Code généré pour modal');
    } catch (error) {
        console.error('❌ Erreur génération QR Code modal:', error);
        
        // Fallback
        qrCodeContainer.innerHTML = `
            <div style="text-align: center; padding: 20px; border: 2px dashed #ddd; border-radius: 10px;">
                <div style="font-size: 16px; color: #666; margin-bottom: 10px;">
                    <i class="fas fa-qrcode" style="font-size: 40px; color: #ff6b35; margin-bottom: 10px;"></i>
                    <div>QR Code: ${phoneNumber}</div>
                </div>
                <div style="color: #ff6b35; font-weight: bold;">
                    <i class="fas fa-exclamation-triangle"></i>
                    Code d'accès: ${phoneNumber}
                </div>
            </div>
        `;
    }
}

// Fonction pour imprimer le reçu avec QR Code
function printTicketReceipt(ticketId) {
    const ticket = userTickets.find(t => t.id === ticketId);
    if (!ticket) return;
    
    // Récupérer les données du reçu
    let receiptData = {};
    let receiptRules = [];
    
    if (ticket.receiptId) {
        db.collection('receipts').doc(ticket.receiptId).get().then(receiptDoc => {
            if (receiptDoc.exists) {
                receiptData = receiptDoc.data();
                receiptRules = receiptData.rules || ["Le ticket est strictement personnel", "Présentation d'une pièce d'identité obligatoire"];
                
                printReceiptContent(ticket, receiptRules);
            }
        });
    } else {
        printReceiptContent(ticket, ["Le ticket est strictement personnel", "Présentation d'une pièce d'identité obligatoire"]);
    }
}

function printReceiptContent(ticket, rules) {
    const printWindow = window.open('', '_blank');
    const printContent = `
        <html>
            <head>
                <title>Reçu Ticket - ${ticket.orderNumber}</title>
                <style>
                    body { font-family: Arial, sans-serif; padding: 20px; max-width: 800px; margin: 0 auto; }
                    .receipt-header { text-align: center; margin-bottom: 30px; padding-bottom: 20px; border-bottom: 3px solid #FF6B35; }
                    .receipt-logo { font-size: 32px; font-weight: 800; color: #333; margin-bottom: 10px; }
                    .receipt-logo span { color: #FF6B35; }
                    .receipt-title { color: #FF6B35; font-size: 28px; font-weight: 700; margin: 10px 0; }
                    .receipt-subtitle { color: #666; font-size: 16px; margin-bottom: 20px; }
                    .event-image { width: 100%; height: 200px; border-radius: 10px; background-size: cover; background-position: center; margin: 20px 0; }
                    .info-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px; margin: 20px 0; }
                    .info-card { background: #f8f9fa; padding: 15px; border-radius: 8px; border-left: 4px solid #FF6B35; }
                    .info-label { display: block; font-size: 12px; color: #6c757d; margin-bottom: 5px; text-transform: uppercase; font-weight: 600; }
                    .info-value { display: block; font-size: 16px; font-weight: 600; color: #333; }
                    .qr-code-section { text-align: center; margin: 30px 0; padding: 20px; background: white; border-radius: 10px; box-shadow: 0 4px 8px rgba(0,0,0,0.1); }
                    .qr-code-title { color: #333; font-size: 20px; margin-bottom: 15px; }
                    .qr-code-placeholder { width: 250px; height: 250px; margin: 0 auto; background: #f8f9fa; border: 2px dashed #ddd; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-size: 14px; color: #666; }
                    .rules-section { margin: 30px 0; }
                    .rules-title { color: #333; font-size: 20px; margin-bottom: 15px; }
                    .rules-list { background: #f8f9fa; padding: 20px; border-radius: 10px; }
                    .rule-item { margin-bottom: 10px; padding-left: 20px; position: relative; }
                    .rule-item:before { content: "✓"; position: absolute; left: 0; color: #28a745; font-weight: bold; }
                    .validation-info { display: flex; justify-content: space-between; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; }
                    .validated-by, .validated-date { font-size: 14px; color: #666; }
                    .footer { text-align: center; margin-top: 40px; font-size: 12px; color: #666; }
                    @media print {
                        body { padding: 0; }
                        .no-print { display: none; }
                    }
                </style>
            </head>
            <body>
                <div class="receipt-header">
                    <div class="receipt-logo">
                        <span>F</span>LEX
                    </div>
                    <h1 class="receipt-title">REÇU DE TICKET</h1>
                    <p class="receipt-subtitle">Numéro: ${ticket.orderNumber || 'TICKET-' + ticket.id.slice(-8)}</p>
                </div>
                
                <div class="info-grid">
                    <div class="info-card">
                        <span class="info-label">Nom du participant</span>
                        <span class="info-value">${currentUserData?.username || 'Utilisateur'}</span>
                    </div>
                    <div class="info-card">
                        <span class="info-label">Téléphone</span>
                        <span class="info-value">${currentUserData?.phone1 || 'Non renseigné'}</span>
                    </div>
                    <div class="info-card">
                        <span class="info-label">Événement</span>
                        <span class="info-value">${ticket.eventTitle || 'Événement'}</span>
                    </div>
                    <div class="info-card">
                        <span class="info-label">Prix du ticket</span>
                        <span class="info-value">${formatPrice(ticket.totalAmount || ticket.ticketPrice)}</span>
                    </div>
                    <div class="info-card">
                        <span class="info-label">Date</span>
                        <span class="info-value">${formatEventDate(ticket.eventDate)}</span>
                    </div>
                    <div class="info-card">
                        <span class="info-label">Moyen de paiement</span>
                        <span class="info-value">${getNetworkName(ticket.paymentMethod)}</span>
                    </div>
                </div>
                
                <div class="qr-code-section">
                    <h2 class="qr-code-title">CODE QR D'ACCÈS</h2>
                    <div class="qr-code-placeholder">
                        QR Code: ${ticket.userPhone || currentUserData?.phone1 || '0500000000'}
                    </div>
                    <p><strong>Numéro d'accès:</strong> ${ticket.userPhone || currentUserData?.phone1 || '0500000000'}</p>
                </div>
                
                <div class="rules-section">
                    <h2 class="rules-title">RÈGLES ET CONDITIONS</h2>
                    <div class="rules-list">
                        ${rules.map(rule => `
                            <div class="rule-item">${rule}</div>
                        `).join('')}
                    </div>
                </div>
                
                <div class="validation-info">
                    <div class="validated-by">
                        <strong>Validé par:</strong> ${ticket.validatedBy || 'Administrateur FLEX'}
                    </div>
                    <div class="validated-date">
                        <strong>Date de validation:</strong> ${formatDateTime(ticket.validatedDate || ticket.purchaseDate)}
                    </div>
                </div>
                
                <div class="footer">
                    <p>Document généré par FLEX - Reçu de Ticket</p>
                    <p>Imprimé le ${formatDateTime(new Date())}</p>
                    <p>Conservez ce reçu pour l'entrée à l'événement</p>
                </div>
                
                <div class="no-print" style="text-align: center; margin-top: 20px;">
                    <button onclick="window.print()" style="padding: 10px 20px; background: #FF6B35; color: white; border: none; border-radius: 5px; cursor: pointer;">
                        Imprimer ce reçu
                    </button>
                </div>
            </body>
        </html>
    `;
    
    printWindow.document.write(printContent);
    printWindow.document.close();
}

// Fermer le modal de ticket
function closeTicketModal() {
    document.getElementById('ticketModal').style.display = 'none';
    selectedTicket = null;
}

// Télécharger un ticket
function downloadTicket(url, filename) {
    if (!url) {
        showStatus('Lien de téléchargement non disponible', 'error');
        return;
    }
    
    // Créer un lien de téléchargement
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.target = '_blank';
    
    // Simuler le clic
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showStatus('Téléchargement démarré...', 'info');
}

// Imprimer une validation de ticket
function printTicketValidation(ticketId) {
    const ticket = userTickets.find(t => t.id === ticketId);
    if (!ticket) return;
    
    const printWindow = window.open('', '_blank');
    const printContent = `
        <html>
            <head>
                <title>Validation Ticket - ${ticket.orderNumber}</title>
                <style>
                    body { font-family: Arial, sans-serif; padding: 20px; }
                    .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #2E8B57; padding-bottom: 20px; }
                    .validation-badge { 
                        background: #2E8B57; 
                        color: white; 
                        padding: 10px 20px; 
                        border-radius: 5px; 
                        display: inline-block; 
                        margin-bottom: 20px;
                        font-weight: bold;
                    }
                    .ticket-info { margin-bottom: 30px; }
                    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-top: 20px; }
                    .info-item { margin-bottom: 10px; }
                    .info-label { font-weight: bold; color: #333; }
                    .info-value { color: #555; }
                    .qr-code { text-align: center; margin: 20px 0; }
                    .footer { margin-top: 40px; text-align: center; font-size: 12px; color: #666; }
                    .validated-by { text-align: right; margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; }
                </style>
            </head>
            <body>
                <div class="header">
                    <h1>FLEX - Validation de Ticket</h1>
                    <div class="validation-badge">
                        <i class="fas fa-check-circle"></i> TICKET VALIDÉ
                    </div>
                </div>
                
                <div class="ticket-info">
                    <h2>${ticket.eventTitle}</h2>
                    <p><strong>Numéro de ticket:</strong> ${ticket.orderNumber}</p>
                    
                    <div class="info-grid">
                        <div class="info-item">
                            <div class="info-label">Nom du participant</div>
                            <div class="info-value">${currentUserData?.username || 'Utilisateur'}</div>
                        </div>
                        <div class="info-item">
                            <div class="info-label">Téléphone</div>
                            <div class="info-value">${currentUserData?.phone1 || 'Non renseigné'}</div>
                        </div>
                        <div class="info-item">
                            <div class="info-label">Date d'achat</div>
                            <div class="info-value">${formatDateTime(ticket.purchaseDate)}</div>
                        </div>
                        <div class="info-item">
                            <div class="info-label">Montant</div>
                            <div class="info-value">${formatPrice(ticket.totalAmount || ticket.ticketPrice)}</div>
                        </div>
                        <div class="info-item">
                            <div class="info-label">Date de validation</div>
                            <div class="info-value">${formatDateTime(ticket.validatedDate)}</div>
                        </div>
                        <div class="info-item">
                            <div class="info-label">Statut</div>
                            <div class="info-value">Accepté</div>
                        </div>
                    </div>
                </div>
                
                ${ticket.ticketLink ? `
                <div class="info-item">
                    <div class="info-label">Lien du ticket</div>
                    <div class="info-value">${ticket.ticketLink}</div>
                </div>
                ` : ''}
                
                ${ticket.receiptLink ? `
                <div class="info-item">
                    <div class="info-label">Lien du reçu</div>
                    <div class="info-value">${ticket.receiptLink}</div>
                </div>
                ` : ''}
                
                <div class="validated-by">
                    <p><strong>Validé par:</strong> ${ticket.validatedBy || 'Administrateur FLEX'}</p>
                    <p><strong>Date de validation:</strong> ${formatDateTime(new Date(ticket.validatedDate || new Date()))}</p>
                </div>
                
                <div class="footer">
                    <p>Document généré par FLEX - Mes Tickets</p>
                    <p>Imprimé le ${formatDateTime(new Date())}</p>
                </div>
            </body>
        </html>
    `;
    
    printWindow.document.write(printContent);
    printWindow.document.close();
    printWindow.print();
}

// =============================================
// FONCTIONS UTILITAIRES POUR LE FORMATAGE
// =============================================

function formatTime(date) {
    if (!date) return 'N/A';
    const d = new Date(date);
    return d.toLocaleTimeString('fr-FR', { 
        hour: '2-digit', 
        minute: '2-digit' 
    });
}

function formatDate(date) {
    if (!date) return 'N/A';
    const d = new Date(date);
    return d.toLocaleDateString('fr-FR', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });
}

function formatDateTime(date) {
    if (!date) return 'N/A';
    const d = new Date(date);
    return d.toLocaleString('fr-FR');
}

function formatEventDate(dateString) {
    if (!dateString) return '';
    try {
        const date = new Date(dateString);
        return date.toLocaleDateString('fr-FR', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    } catch (error) {
        return dateString;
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

function getUserInitial(username) {
    return username ? username.charAt(0).toUpperCase() : 'U';
}

// =============================================
// MENU LATÉRAL (CONSERVÉ POUR LA PAGE)
// =============================================

function openSideMenu() {
    if (menuOpen) return;
    menuOpen = true;
    
    const sideMenu = document.getElementById('sideMenu');
    const menuOverlay = document.getElementById('menuOverlay');
    
    if (sideMenu) sideMenu.classList.add('open');
    if (menuOverlay) menuOverlay.classList.add('active');
    
    document.body.style.overflow = 'hidden';
}

function closeSideMenu() {
    if (!menuOpen) return;
    menuOpen = false;
    
    const sideMenu = document.getElementById('sideMenu');
    const menuOverlay = document.getElementById('menuOverlay');
    
    if (sideMenu) sideMenu.classList.remove('open');
    if (menuOverlay) menuOverlay.classList.remove('active');
    
    document.body.style.overflow = '';
}

function initMenuEvents() {
    const profileCircle = document.getElementById('profileCircle');
    const menuOverlay = document.getElementById('menuOverlay');
    const logoutBtn = document.getElementById('logoutBtn');
    const addPhotoBtn = document.getElementById('addPhotoBtn');
    
    if (profileCircle) {
        profileCircle.addEventListener('click', openSideMenu, { passive: true });
    }
    
    if (menuOverlay) {
        menuOverlay.addEventListener('click', closeSideMenu, { passive: true });
    }
    
    if (logoutBtn) {
        logoutBtn.addEventListener('click', logout, { passive: true });
    }
    
    if (addPhotoBtn) {
        addPhotoBtn.addEventListener('click', addProfilePhoto, { passive: true });
    }
    
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && menuOpen) {
            closeSideMenu();
        }
    }, { passive: true });
}

function addProfilePhoto() {
    const userId = localStorage.getItem(CACHE_KEYS.USER_ID);
    if (!userId) {
        showStatus('Veuillez vous reconnecter', 'error');
        return;
    }
    
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'image/*';
    fileInput.style.display = 'none';
    
    fileInput.addEventListener('change', async function(event) {
        const file = event.target.files[0];
        if (!file) return;
        
        if (file.size > 5 * 1024 * 1024) {
            showStatus('Image trop grande (max 5MB)', 'error');
            return;
        }
        
        showStatus('Téléchargement...', 'info');
        
        const reader = new FileReader();
        reader.onload = async function(e) {
            try {
                const profileCircle = document.getElementById('profileCircle');
                if (profileCircle) {
                    profileCircle.innerHTML = `<img src="${e.target.result}" alt="Photo de profil">`;
                }
                
                const profileImage = document.getElementById('profileImage');
                if (profileImage) {
                    profileImage.innerHTML = '';
                    profileImage.style.backgroundImage = `url(${e.target.result})`;
                    profileImage.style.backgroundSize = 'cover';
                    profileImage.style.backgroundPosition = 'center';
                }
                
                await db.collection('users').doc(userId).update({
                    photoURL: e.target.result,
                    lastUpdate: new Date()
                });
                
                localStorage.setItem('userPhoto_' + userId, e.target.result);
                
                showStatus('Photo mise à jour avec succès !', 'success');
            } catch (error) {
                console.error('Erreur sauvegarde photo:', error);
                showStatus('Erreur sauvegarde', 'error');
            }
        };
        
        reader.readAsDataURL(file);
    });
    
    document.body.appendChild(fileInput);
    fileInput.click();
    setTimeout(() => document.body.removeChild(fileInput), 1000);
}

function logout() {
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Déconnexion...';
        logoutBtn.disabled = true;
    }
    
    setTimeout(() => {
        const userId = localStorage.getItem(CACHE_KEYS.USER_ID);
        
        Object.values(CACHE_KEYS).forEach(key => {
            localStorage.removeItem(key);
        });
        
        if (userId) {
            localStorage.removeItem('userPhoto_' + userId);
        }
        
        localStorage.removeItem('userPhone');
        localStorage.removeItem('userEmail');
        localStorage.removeItem('userName');
        localStorage.removeItem('welcomeEmailSent');
        
        showStatus('Déconnexion réussie', 'success');
        
        setTimeout(() => {
            navigateTo('ConnexionUser.html');
        }, 800);
    }, 500);
}

function contactSupport() {
    const phoneNumber = "0555084758";
    const message = "Bonjour, je souhaite contacter le support FLEX pour les tickets";
    const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;
    
    window.open(whatsappUrl, '_blank');
    closeSideMenu();
    showStatus('Redirection vers WhatsApp...', 'info');
}

// =============================================
// FONCTIONS UTILITAIRES POUR MESSAGES
// =============================================

// Messages de statut
function showStatus(message, type = 'info') {
    const existingStatus = document.querySelector('.status-message');
    if (existingStatus) existingStatus.remove();
    
    const statusEl = document.createElement('div');
    statusEl.className = `status-message ${type}`;
    statusEl.textContent = message;
    statusEl.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%) translateY(-20px);
        background: ${type === 'success' ? 'rgba(46, 139, 87, 0.95)' : 
                    type === 'error' ? 'rgba(220, 53, 69, 0.95)' : 
                    'rgba(255, 107, 53, 0.95)'};
        color: white;
        padding: 14px 24px;
        border-radius: 12px;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
        z-index: 10000;
        font-weight: 600;
        max-width: 300px;
        text-align: center;
        backdrop-filter: blur(10px);
        border: 2px solid rgba(255, 255, 255, 0.2);
        opacity: 0;
        animation: statusSlideIn 0.3s ease forwards;
    `;
    
    document.body.appendChild(statusEl);
    
    setTimeout(() => {
        if (statusEl.parentNode) {
            statusEl.style.animation = 'statusSlideOut 0.3s ease forwards';
            setTimeout(() => {
                if (statusEl.parentNode) {
                    statusEl.parentNode.removeChild(statusEl);
                }
            }, 300);
        }
    }, 2500);
}

// =============================================
// INITIALISATION DE LA PAGE MES TICKETS
// =============================================

async function initApp() {
    console.log('🚀 Initialisation page Mes Tickets...');
    
    // Vérifier si l'utilisateur est connecté
    const userId = localStorage.getItem(CACHE_KEYS.USER_ID);
    if (!userId) {
        showStatus('Veuillez vous connecter', 'error');
        setTimeout(() => navigateTo('ConnexionUser.html'), 1500);
        return;
    }
    
    // Ajouter les styles CSS pour l'affichage des tickets
    addTicketStyles();
    
    // Charger les données
    loadUserBalance();
    loadUserTickets();
    initMenuEvents();
    
    console.log('✅ Page Mes Tickets chargée');
    
    // Animation d'entrée
    document.body.style.opacity = '0';
    document.body.style.transition = 'opacity 0.1s ease';
    setTimeout(() => {
        document.body.style.opacity = '1';
    }, 10);
}

// Ajouter les styles CSS pour l'affichage des tickets
function addTicketStyles() {
    const style = document.createElement('style');
    style.textContent = `
        /* Styles pour les tickets (EXACTEMENT COMME ADMIN) */
        .tickets-section {
            padding: 20px;
            max-width: 1400px;
            margin: 0 auto;
        }
        
        .tickets-section .section-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 30px;
            padding-bottom: 15px;
            border-bottom: 2px solid var(--purple-primary);
        }
        
        .tickets-section .section-header h2 {
            font-size: 24px;
            font-weight: 700;
            color: var(--black);
            display: flex;
            align-items: center;
            gap: 10px;
        }
        
        .tickets-section .section-header h2 i {
            color: var(--purple-primary);
        }
        
        .section-count {
            background: var(--purple-primary);
            color: white;
            padding: 6px 15px;
            border-radius: 20px;
            font-weight: 700;
            font-size: 16px;
        }
        
        .tickets-grid {
            display: grid;
            gap: 20px;
            grid-template-columns: repeat(auto-fill, minmax(400px, 1fr));
        }
        
        /* Carte de ticket - EXACTEMENT COMME ADMIN */
        .ticket-card {
            background: var(--white);
            border-radius: 12px;
            padding: 20px;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
            cursor: pointer;
            transition: all 0.3s ease;
            position: relative;
            border-left: 4px solid var(--green-primary);
            font-family: 'Montserrat', sans-serif;
        }
        
        .ticket-card:hover {
            transform: translateY(-5px);
            box-shadow: 0 8px 30px rgba(0, 0, 0, 0.15);
        }
        
        .ticket-card.accepted {
            border-left-color: var(--green-primary);
            background: linear-gradient(135deg, var(--white) 0%, var(--green-very-light) 100%);
        }
        
        /* Badge NOUVEAU */
        .new-badge {
            position: absolute;
            top: -8px;
            right: -8px;
            background: var(--orange-primary);
            color: white;
            padding: 4px 12px;
            border-radius: 20px;
            font-size: 10px;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 1px;
            box-shadow: 0 2px 8px rgba(255, 107, 53, 0.4);
            z-index: 2;
            animation: pulse 2s infinite;
        }
        
        @keyframes pulse {
            0% { box-shadow: 0 0 0 0 rgba(255, 107, 53, 0.7); }
            70% { box-shadow: 0 0 0 10px rgba(255, 107, 53, 0); }
            100% { box-shadow: 0 0 0 0 rgba(255, 107, 53, 0); }
        }
        
        /* Header du ticket */
        .ticket-header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            margin-bottom: 15px;
            padding-bottom: 10px;
            border-bottom: 1px solid var(--gray-light);
        }
        
        .ticket-id {
            font-weight: 800;
            color: var(--black);
            font-size: 16px;
            background: var(--gray-light);
            padding: 6px 14px;
            border-radius: 20px;
            display: inline-block;
            font-family: 'Montserrat', sans-serif;
            letter-spacing: 0.5px;
        }
        
        .status-icon {
            font-size: 16px;
        }
        
        .status-icon.accepted {
            color: var(--green-primary);
        }
        
        .ticket-time {
            font-size: 12px;
            color: var(--gray-dark);
            background: var(--gray-light);
            padding: 4px 10px;
            border-radius: 12px;
            font-weight: 600;
        }
        
        /* Contenu du ticket */
        .ticket-content {
            margin-bottom: 20px;
        }
        
        .ticket-message {
            font-size: 16px;
            line-height: 1.6;
            margin-bottom: 15px;
            color: var(--black);
            font-family: 'Montserrat', sans-serif;
        }
        
        .ticket-message strong {
            color: var(--purple-primary);
            font-weight: 700;
        }
        
        .ticket-price {
            display: flex;
            align-items: center;
            gap: 10px;
            margin-top: 12px;
            color: var(--green-primary);
            font-weight: 700;
            font-size: 16px;
            background: var(--green-very-light);
            padding: 8px 15px;
            border-radius: 8px;
            display: inline-block;
        }
        
        .ticket-price i {
            font-size: 16px;
        }
        
        /* Détails du ticket */
        .ticket-details {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-top: 20px;
            padding-top: 20px;
            border-top: 1px solid var(--gray-light);
        }
        
        .user-info {
            display: flex;
            align-items: center;
            gap: 12px;
        }
        
        .user-avatar {
            width: 40px;
            height: 40px;
            border-radius: 50%;
            background: linear-gradient(135deg, var(--purple-primary), var(--purple-secondary));
            display: flex;
            align-items: center;
            justify-content: center;
            color: var(--white);
            font-weight: 700;
            font-size: 16px;
        }
        
        .user-info-text h4 {
            font-weight: 700;
            margin-bottom: 4px;
            font-size: 15px;
            font-family: 'Montserrat', sans-serif;
        }
        
        .user-info-text p {
            font-size: 13px;
            color: var(--gray-dark);
            font-family: 'Montserrat', sans-serif;
        }
        
        .user-info-text p i {
            font-size: 11px;
            margin-right: 5px;
        }
        
        .ticket-status-info {
            text-align: right;
            display: flex;
            flex-direction: column;
            align-items: flex-end;
            gap: 4px;
        }
        
        .ticket-status {
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 6px 12px;
            border-radius: 20px;
            font-size: 12px;
            font-weight: 700;
            text-transform: uppercase;
        }
        
        .ticket-status i {
            font-size: 10px;
        }
        
        .status-accepted {
            background: var(--green-very-light);
            color: var(--green-primary);
            border: 1px solid var(--green-light);
        }
        
        .ticket-date {
            font-size: 11px;
            color: var(--gray-dark);
        }
        
        .ticket-validation-info {
            margin-top: 10px;
            padding-top: 10px;
            border-top: 1px solid var(--gray-light);
            font-size: 11px;
            color: var(--gray-dark);
            display: flex;
            align-items: center;
            gap: 5px;
        }
        
        .ticket-validation-info i {
            color: var(--green-primary);
            font-size: 10px;
        }
        
        /* Modal */
        .modal {
            display: none;
            position: fixed;
            z-index: 1000;
            left: 0;
            top: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(0,0,0,0.5);
        }
        
        .modal-content {
            background-color: var(--white);
            margin: 5% auto;
            padding: 0;
            border-radius: 12px;
            width: 90%;
            max-width: 800px;
            box-shadow: 0 10px 40px rgba(0,0,0,0.2);
            animation: modalSlideIn 0.3s ease;
        }
        
        .large-modal {
            max-width: 700px;
        }
        
        .modal-header {
            padding: 20px;
            background: linear-gradient(135deg, var(--purple-primary), var(--purple-secondary));
            color: var(--white);
            border-radius: 12px 12px 0 0;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        
        .modal-header h3 {
            font-size: 20px;
            font-weight: 700;
            margin: 0;
        }
        
        .close {
            font-size: 28px;
            font-weight: bold;
            cursor: pointer;
            color: var(--white);
        }
        
        .close:hover {
            color: var(--orange-primary);
        }
        
        .modal-body {
            padding: 30px;
            max-height: 70vh;
            overflow-y: auto;
        }
        
        /* Contenu modal ticket */
        .ticket-modal-content {
            padding: 0;
        }
        
        .event-image-modal {
            height: 200px;
            border-radius: 12px 12px 0 0;
            background-size: cover;
            background-position: center;
            margin-bottom: 20px;
        }
        
        .ticket-info-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 15px;
            margin-bottom: 20px;
        }
        
        .info-item {
            background: var(--gray-light);
            padding: 15px;
            border-radius: 8px;
        }
        
        .info-label {
            display: block;
            font-size: 12px;
            color: var(--gray-dark);
            margin-bottom: 5px;
            font-weight: 600;
            text-transform: uppercase;
        }
        
        .info-value {
            display: block;
            font-size: 16px;
            font-weight: 600;
            color: var(--black);
        }
        
        .ticket-link {
            color: var(--orange-primary);
            text-decoration: none;
            font-weight: 600;
            display: flex;
            align-items: center;
            gap: 5px;
        }
        
        .ticket-link:hover {
            text-decoration: underline;
        }
        
        .status-info-box {
            padding: 20px;
            border-radius: 8px;
            margin-bottom: 20px;
            display: flex;
            align-items: flex-start;
            gap: 15px;
        }
        
        .status-info-box.accepted {
            background: var(--green-very-light);
            border: 2px solid var(--green-light);
            color: var(--green-primary);
        }
        
        .status-info-box i {
            font-size: 24px;
            margin-top: 2px;
        }
        
        .status-info-box h4 {
            margin: 0 0 5px 0;
            font-size: 16px;
        }
        
        .status-info-box p {
            margin: 0;
            font-size: 14px;
        }
        
        .ticket-links {
            display: flex;
            gap: 10px;
            margin-top: 10px;
            flex-wrap: wrap;
        }
        
        .ticket-link-btn {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            padding: 8px 12px;
            background: var(--white);
            border: 1px solid var(--gray-medium);
            border-radius: 6px;
            color: var(--black);
            text-decoration: none;
            font-size: 12px;
            font-weight: 600;
            transition: all 0.3s ease;
            cursor: pointer;
        }
        
        .ticket-link-btn:hover {
            background: var(--gray-light);
            transform: translateY(-1px);
        }
        
        .modal-actions {
            display: flex;
            gap: 15px;
            justify-content: flex-end;
            margin-top: 20px;
            padding-top: 20px;
            border-top: 2px solid var(--gray-medium);
        }
        
        .btn-secondary {
            background: var(--gray-light);
            color: var(--black);
            border: 2px solid var(--gray-medium);
            padding: 12px 24px;
            border-radius: 8px;
            cursor: pointer;
            font-weight: 600;
            display: flex;
            align-items: center;
            gap: 8px;
            transition: all 0.3s ease;
        }
        
        .btn-secondary:hover {
            background: var(--gray-medium);
            transform: translateY(-2px);
        }
        
        .btn-print {
            background: linear-gradient(135deg, var(--blue-primary), var(--blue-secondary));
            color: var(--white);
            border: none;
            padding: 12px 24px;
            border-radius: 8px;
            cursor: pointer;
            font-weight: 600;
            display: flex;
            align-items: center;
            gap: 8px;
            transition: all 0.3s ease;
        }
        
        .btn-print:hover {
            background: linear-gradient(135deg, var(--blue-secondary), var(--blue-primary));
            transform: translateY(-2px);
        }
        
        /* Notifications instantanées */
        .instant-notification {
            position: fixed;
            top: 20px;
            right: 20px;
            background: var(--green-primary);
            color: white;
            padding: 16px 20px;
            border-radius: 12px;
            box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
            z-index: 10000;
            font-weight: 600;
            max-width: 300px;
            animation: slideInRight 0.3s ease-out;
            border-left: 4px solid var(--orange-primary);
        }
        
        .notification-content {
            display: flex;
            align-items: flex-start;
            gap: 12px;
        }
        
        .instant-notification i {
            font-size: 20px;
            color: var(--orange-primary);
        }
        
        .notification-text {
            flex: 1;
        }
        
        .notification-text strong {
            display: block;
            margin-bottom: 5px;
            font-size: 14px;
        }
        
        .notification-text p {
            margin: 0;
            font-size: 12px;
            opacity: 0.9;
        }
        
        @keyframes slideInRight {
            from {
                opacity: 0;
                transform: translateX(30px);
            }
            to {
                opacity: 1;
                transform: translateX(0);
            }
        }
        
        @keyframes slideOutRight {
            from {
                opacity: 1;
                transform: translateX(0);
            }
            to {
                opacity: 0;
                transform: translateX(30px);
            }
        }
        
        @keyframes modalSlideIn {
            from {
                opacity: 0;
                transform: translateY(-30px);
            }
            to {
                opacity: 1;
                transform: translateY(0);
            }
        }
        
        @keyframes statusSlideIn {
            from {
                opacity: 0;
                transform: translateX(-50%) translateY(-20px);
            }
            to {
                opacity: 1;
                transform: translateX(-50%) translateY(0);
            }
        }
        
        @keyframes statusSlideOut {
            from {
                opacity: 1;
                transform: translateX(-50%) translateY(0);
            }
            to {
                opacity: 0;
                transform: translateX(-50%) translateY(-20px);
            }
        }
        
        /* Responsive */
        @media (max-width: 768px) {
            .tickets-grid {
                grid-template-columns: 1fr;
            }
            
            .modal-content {
                margin: 10% auto;
                width: 95%;
            }
            
            .ticket-info-grid {
                grid-template-columns: 1fr;
            }
            
            .modal-actions {
                flex-direction: column;
            }
            
            .modal-actions button {
                width: 100%;
                justify-content: center;
            }
        }
        
        /* Variables */
        :root {
            --green-very-light: #F0FFF0;
            --green-light: #90EE90;
            --green-primary: #28A745;
            --green-secondary: #20C997;
            --orange-primary: #FF6B35;
            --purple-primary: #9370DB;
            --purple-secondary: #8A2BE2;
            --blue-primary: #007BFF;
            --blue-secondary: #0056B3;
            --gray-light: #F8F9FA;
            --gray-medium: #DEE2E6;
            --gray-dark: #6C757D;
            --white: #FFFFFF;
            --black: #212529;
        }
    `;
    document.head.appendChild(style);
}

// =============================================
// INITIALISATION DE LA PAGE
// =============================================

// Démarrer l'application
document.addEventListener('DOMContentLoaded', function() {
    console.log('📄 DOM chargé - Démarrage page Mes Tickets...');
    setTimeout(() => initApp(), 0);
});

// Fermer le modal en cliquant en dehors
window.onclick = function(event) {
    const ticketModal = document.getElementById('ticketModal');
    
    if (event.target == ticketModal) {
        closeTicketModal();
    }
};