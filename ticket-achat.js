// =============================================
// VARIABLES GLOBALES
// =============================================
let currentEvent = null;
let currentUserData = null;
let ticketQuantity = 0;
let selectedPaymentMethod = null;
let isNavigating = false;
let ticketPrice = 0;
let serviceFeeRate = 0.01; // 1% au lieu de 10%
let paymentLinks = {};
let paymentCompleted = false;
let isMenuOpen = false; // Variable pour le menu latéral

// URL des logos de paiement
const LOGOS_URL = {
    mtn: 'https://blogger.googleusercontent.com/img/b/R29vZ2xl/AVvXsEj-Txu3wNjf3voaM9qeyqmiE2w344PIFlg18P-amAIsig3x9hxmimOK0zPSNuTccnlvAN87KrYp9PBwAkyQW19Imne6e8wtTbx3mwwSlrvGwKf3tEPTUqHGqj0BOM3d2gp_5-xsJh-SiV2s/s900/MTN_Group.jpg',
    orange: 'https://www.financialafrik.com/wp-content/uploads/2018/09/orange.png',
    wave: 'https://play-lh.googleusercontent.com/-Mp3XW7uhwn3KGQxUKGPoc4MbA5ti-3-q23TgoVi9ujBgHWW5n4IySvlG5Exwrxsjw',
    moov: 'https://www.moov-africa.ci/wp-content/uploads/2022/05/icon-assistance-moovci_Plan-de-travail-1-1.png'
};

// =============================================
// FONCTIONS MENU LATÉRAL (POUR TICKET-ACHAT)
// =============================================
function openSideMenu() {
    if (isMenuOpen) return;
    isMenuOpen = true;
    
    const sideMenu = document.getElementById('sideMenu');
    const menuOverlay = document.getElementById('menuOverlay');
    
    if (sideMenu) {
        sideMenu.style.transform = 'translateX(0)';
        sideMenu.style.boxShadow = '0 0 50px rgba(0,0,0,0.5)';
    }
    
    if (menuOverlay) {
        menuOverlay.style.display = 'block';
        setTimeout(() => {
            menuOverlay.style.opacity = '1';
        }, 10);
    }
    
    document.body.style.overflow = 'hidden';
}

function closeSideMenu() {
    if (!isMenuOpen) return;
    isMenuOpen = false;
    
    const sideMenu = document.getElementById('sideMenu');
    const menuOverlay = document.getElementById('menuOverlay');
    
    if (sideMenu) {
        sideMenu.style.transform = 'translateX(-100%)';
        sideMenu.style.boxShadow = 'none';
    }
    
    if (menuOverlay) {
        menuOverlay.style.opacity = '0';
        setTimeout(() => {
            menuOverlay.style.display = 'none';
        }, 300);
    }
    
    document.body.style.overflow = '';
}

function initMenu() {
    // Bouton menu hamburger
    const menuBtn = document.querySelector('.menu-btn');
    const menuOverlay = document.getElementById('menuOverlay');
    
    if (menuBtn) {
        menuBtn.addEventListener('click', openSideMenu);
    }
    
    if (menuOverlay) {
        menuOverlay.addEventListener('click', closeSideMenu);
    }
    
    // Fermer avec la touche Échap
    document.addEventListener('keydown', function(event) {
        if (event.key === 'Escape' && isMenuOpen) {
            closeSideMenu();
        }
    });
    
    // Bouton de déconnexion
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function() {
            logout();
            closeSideMenu();
        });
    }
}

function logout() {
    // Effacer les données de session
    localStorage.removeItem('currentUserId');
    localStorage.removeItem('userData');
    sessionStorage.clear();
    
    // Réinitialiser les variables
    currentUserData = null;
    
    // Rediriger vers la page d'inscription
    showStatus('Déconnexion réussie', 'info');
    setTimeout(() => {
        navigateTo('Inscription.html');
    }, 1500);
}

// =============================================
// REDIRECTION SI UTILISATEUR NON CONNECTÉ
// =============================================
function checkUserAuthentication() {
    const userId = localStorage.getItem('currentUserId');
    
    if (!userId) {
        console.log('❌ Utilisateur non connecté - Redirection vers inscription');
        showStatus('Veuillez vous connecter pour acheter des tickets', 'error');
        
        // Stocker l'URL actuelle pour y revenir après connexion
        sessionStorage.setItem('redirectAfterLogin', window.location.href);
        
        // Rediriger vers la page d'inscription après 1.5 secondes
        setTimeout(() => {
            navigateTo('Inscription.html');
        }, 1500);
        return false;
    }
    
    return true;
}

// =============================================
// INITIALISATION
// =============================================
document.addEventListener('DOMContentLoaded', async function() {
    console.log('🎫 Initialisation page achat ticket...');
    
    // Initialiser le menu
    initMenu();
    
    // Vérifier l'authentification utilisateur
    if (!checkUserAuthentication()) {
        return; // Arrêter si utilisateur non connecté
    }
    
    showLoadingOverlay();
    
    const eventId = sessionStorage.getItem('currentEventId');
    const eventData = sessionStorage.getItem('eventFullData');
    
    if (!eventId || !eventData) {
        showError('Aucun événement sélectionné. Veuillez retourner à la liste des événements.');
        setTimeout(() => navigateTo('ticket.html'), 2000);
        return;
    }
    
    try {
        currentEvent = JSON.parse(eventData);
        console.log('Événement chargé:', currentEvent);
        
        // Charger les données utilisateur
        await getUserData();
        
        // Mettre à jour le menu avec les infos utilisateur
        updateMenuUserInfo();
        
        await loadPaymentLinks();
        checkPendingPayment();
        initInterface();
        
        setTimeout(hideLoadingOverlay, 1000);
        
    } catch (error) {
        console.error('Erreur chargement événement:', error);
        showError('Erreur lors du chargement de l\'événement');
        setTimeout(() => navigateTo('ticket.html'), 2000);
    }
});

function checkPendingPayment() {
    const pendingPayment = sessionStorage.getItem(`payment_pending_${currentEvent.id}`);
    paymentCompleted = pendingPayment === 'true';
    
    if (paymentCompleted) {
        console.log('🔄 Paiement en attente de validation');
    }
}

// =============================================
// INITIALISATION INTERFACE
// =============================================
function initInterface() {
    initEventDisplay();
    initControls();
    initPaymentMethods();
    
    if (paymentCompleted) {
        showPaymentPendingInterface();
    } else {
        showNormalInterface();
    }
}

function showNormalInterface() {
    const ticketTab = document.getElementById('ticket-tab');
    if (ticketTab) {
        ticketTab.innerHTML = `
            <div class="quantity-selector">
                <div class="quantity-label">
                    <i class="fas fa-ticket-alt"></i>
                    Nombre de tickets
                </div>
                <div class="quantity-controls">
                    <button class="quantity-btn minus" id="decreaseBtn">
                        <i class="fas fa-minus"></i>
                    </button>
                    <div class="quantity-display" id="quantityDisplay">0</div>
                    <button class="quantity-btn plus" id="increaseBtn">
                        <i class="fas fa-plus"></i>
                    </button>
                </div>
            </div>

            <div class="cart-section" id="cartSection">
                <div class="cart-header">
                    <h3>Votre commande</h3>
                    <button class="close-cart-btn" id="closeCartBtn">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                
                <div class="cart-items">
                    <div class="cart-item">
                        <div class="item-info">
                            <span id="ticketName">Ticket Standard</span>
                            <span class="item-price" id="unitPrice">0 F</span>
                        </div>
                        <div class="item-quantity">
                            <span>Quantité: </span>
                            <span id="cartQuantity">0</span>
                        </div>
                    </div>
                </div>

                <div class="cart-total">
                    <div class="total-line">
                        <span>Sous-total</span>
                        <span id="subtotalPrice">0 F</span>
                    </div>
                    <div class="total-line">
                        <span>Frais de service (1%)</span>
                        <span id="serviceFeeDisplay">0 F</span>
                    </div>
                    <div class="total-line grand-total">
                        <span>TOTAL</span>
                        <span id="totalPrice">0 F</span>
                    </div>
                </div>

                <button class="pay-btn" id="payBtn">
                    <i class="fas fa-lock"></i>
                    Payer <span id="payAmount">0 F</span>
                </button>
            </div>
        `;
        
        initQuantityControls();
        initCartControls();
    }
    
    updatePrices();
}

function showPaymentPendingInterface() {
    const ticketTab = document.getElementById('ticket-tab');
    if (ticketTab) {
        ticketTab.innerHTML = `
            <div class="payment-pending-container">
                <div class="payment-pending-header">
                    <div class="pending-icon">
                        <i class="fas fa-clock"></i>
                    </div>
                    <h3>Paiement terminé ?</h3>
                    <p>Cliquez sur "Valider" pour finaliser votre achat</p>
                </div>
                
                <div class="payment-pending-details">
                    <div class="detail-item">
                        <i class="fas fa-ticket-alt"></i>
                        <div>
                            <span class="detail-label">Événement</span>
                            <span class="detail-value">${currentEvent.title}</span>
                        </div>
                    </div>
                    <div class="detail-item">
                        <i class="fas fa-hashtag"></i>
                        <div>
                            <span class="detail-label">Quantité</span>
                            <span class="detail-value">${sessionStorage.getItem('pendingQuantity') || '0'} ticket(s)</span>
                        </div>
                    </div>
                    <div class="detail-item">
                        <i class="fas fa-money-bill-wave"></i>
                        <div>
                            <span class="detail-label">Montant total</span>
                            <span class="detail-value">${sessionStorage.getItem('pendingAmount') || '0'} F</span>
                        </div>
                    </div>
                </div>
                
                <div class="payment-pending-actions">
                    <button class="btn-validate" id="validatePaymentBtn">
                        <i class="fas fa-check-circle"></i>
                        Valider
                    </button>
                    <button class="btn-restart" onclick="restartPurchase()">
                        <i class="fas fa-redo"></i>
                        Recommencer
                    </button>
                </div>
                
                <div class="payment-note">
                    <i class="fas fa-info-circle"></i>
                    <p>En cliquant sur "Valider", vous envoyez votre demande d'achat à l'administrateur.</p>
                </div>
            </div>
        `;
        
        const validateBtn = document.getElementById('validatePaymentBtn');
        if (validateBtn) {
            validateBtn.addEventListener('click', sendPaymentRequest);
        }
    }
}

function restartPurchase() {
    sessionStorage.removeItem(`payment_pending_${currentEvent.id}`);
    sessionStorage.removeItem('pendingQuantity');
    sessionStorage.removeItem('pendingAmount');
    sessionStorage.removeItem('pendingMethod');
    paymentCompleted = false;
    
    ticketQuantity = 0;
    selectedPaymentMethod = null;
    
    showNormalInterface();
    
    showStatus('Vous pouvez maintenant effectuer un nouvel achat', 'info');
}

// =============================================
// DONNÉES UTILISATEUR
// =============================================
async function getUserData() {
    try {
        const userId = localStorage.getItem('currentUserId');
        if (!userId) {
            throw new Error('Utilisateur non connecté');
        }
        
        const userDoc = await db.collection('users').doc(userId).get();
        if (userDoc.exists) {
            currentUserData = userDoc.data();
            
            // S'assurer que username existe pour l'admin
            if (!currentUserData.username) {
                currentUserData.username = currentUserData.fullName || 
                                         currentUserData.displayName || 
                                         currentUserData.name || 
                                         'Utilisateur';
            }
            
            console.log('✅ Données utilisateur chargées:', {
                username: currentUserData.username,
                phone: currentUserData.phone1,
                email: currentUserData.email
            });
            
        } else {
            console.error('❌ Utilisateur non trouvé dans Firestore');
            // Rediriger vers l'inscription si l'utilisateur n'existe pas
            showError('Votre compte n\'existe pas. Veuillez vous inscrire.');
            setTimeout(() => navigateTo('Inscription.html'), 2000);
        }
    } catch (error) {
        console.error('Erreur chargement utilisateur:', error);
        showError('Erreur de connexion. Veuillez vous reconnecter.');
        setTimeout(() => navigateTo('Inscription.html'), 2000);
    }
}

function updateMenuUserInfo() {
    const userNameElement = document.getElementById('userName');
    const userPhoneElement = document.getElementById('userPhone');
    
    if (currentUserData) {
        // Utilisateur connecté - afficher ses informations
        if (userNameElement) {
            userNameElement.textContent = currentUserData.username || 'Utilisateur';
        }
        if (userPhoneElement) {
            userPhoneElement.textContent = currentUserData.phone1 || '';
        }
    } else {
        // Utilisateur non connecté
        if (userNameElement) {
            userNameElement.textContent = 'Connectez-vous';
        }
        if (userPhoneElement) {
            userPhoneElement.textContent = '';
        }
    }
}

// =============================================
// CHARGEMENT DES LIENS DE PAIEMENT
// =============================================
async function loadPaymentLinks() {
    try {
        if (currentEvent.ticketInfo && currentEvent.ticketInfo.paymentLinks) {
            paymentLinks = currentEvent.ticketInfo.paymentLinks;
            console.log('🔗 Liens de paiement chargés:', paymentLinks);
        } else {
            paymentLinks = {
                mtn: 'https://mtnmoney.example.com/pay',
                orange: 'https://orangemoney.example.com/pay',
                moov: 'https://moovmoney.example.com/pay',
                wave: 'https://wave.example.com/pay'
            };
        }
    } catch (error) {
        console.error('Erreur chargement liens paiement:', error);
        paymentLinks = {};
    }
}

// =============================================
// AFFICHAGE ÉVÉNEMENT
// =============================================
function initEventDisplay() {
    if (!currentEvent) return;
    
    const eventImage = document.getElementById('eventImage');
    if (eventImage) {
        const imageUrl = currentEvent.image || 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80';
        eventImage.style.backgroundImage = `url('${imageUrl}')`;
        eventImage.style.backgroundSize = 'cover';
        eventImage.style.backgroundPosition = 'center';
    }
    
    const eventTitle = document.getElementById('eventTitle');
    if (eventTitle) {
        eventTitle.textContent = currentEvent.title || 'Événement sans titre';
    }
    
    ticketPrice = parseInt(currentEvent.prix) || parseInt(currentEvent.ticketInfo?.prix) || 0;
    const eventPrice = document.getElementById('eventPrice');
    if (eventPrice) {
        eventPrice.textContent = formatPrice(ticketPrice);
    }
    
    const eventDescription = document.getElementById('eventDescription');
    if (eventDescription) {
        eventDescription.textContent = currentEvent.description || 'Aucune description disponible.';
    }
    
    const eventLocation = document.getElementById('eventLocation');
    if (eventLocation) {
        const lieu = currentEvent.lieu || currentEvent.ticketInfo?.lieu || 'Non spécifié';
        const ville = currentEvent.ville || '';
        eventLocation.textContent = ville ? `${lieu}, ${ville}` : lieu;
    }
    
    const eventDateTime = document.getElementById('eventDateTime');
    if (eventDateTime) {
        const date = formatEventDate(currentEvent.date || currentEvent.ticketInfo?.date);
        const time = formatEventTime(currentEvent.heure || currentEvent.ticketInfo?.heure);
        eventDateTime.textContent = `${date} ${time}`;
    }
    
    const eventCategory = document.getElementById('eventCategory');
    if (eventCategory) {
        eventCategory.textContent = getCategoryLabel(currentEvent.category || 'evenement');
    }
    
    updatePrices();
}

// =============================================
// CONTROLES QUANTITÉ ET PANIER
// =============================================
function initControls() {
    const tabs = document.querySelectorAll('.tab');
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const tabId = tab.dataset.tab;
            switchTab(tabId);
        });
    });
}

function initQuantityControls() {
    const decreaseBtn = document.getElementById('decreaseBtn');
    const increaseBtn = document.getElementById('increaseBtn');
    const quantityDisplay = document.getElementById('quantityDisplay');
    
    if (decreaseBtn && increaseBtn && quantityDisplay) {
        decreaseBtn.addEventListener('click', () => updateQuantity(-1));
        increaseBtn.addEventListener('click', () => updateQuantity(1));
        
        decreaseBtn.disabled = true;
    }
}

function initCartControls() {
    const closeCartBtn = document.getElementById('closeCartBtn');
    if (closeCartBtn) {
        closeCartBtn.addEventListener('click', () => {
            resetCart();
        });
    }
    
    const payBtn = document.getElementById('payBtn');
    if (payBtn) {
        payBtn.addEventListener('click', openPaymentModal);
    }
}

function updateQuantity(change) {
    const newQuantity = ticketQuantity + change;
    
    if (newQuantity < 0) return;
    if (newQuantity > 10) {
        showStatus('Maximum 10 tickets par commande', 'error');
        return;
    }
    
    ticketQuantity = newQuantity;
    
    const quantityDisplay = document.getElementById('quantityDisplay');
    if (quantityDisplay) {
        quantityDisplay.textContent = ticketQuantity;
    }
    
    const decreaseBtn = document.getElementById('decreaseBtn');
    if (decreaseBtn) {
        decreaseBtn.disabled = ticketQuantity === 0;
    }
    
    if (ticketQuantity > 0) {
        showCart();
    } else {
        hideCart();
    }
    
    updatePrices();
}

function showCart() {
    const cartSection = document.getElementById('cartSection');
    const cartQuantity = document.getElementById('cartQuantity');
    
    if (cartSection) {
        cartSection.style.display = 'block';
        setTimeout(() => {
            cartSection.style.opacity = '1';
            cartSection.style.transform = 'translateY(0)';
        }, 10);
    }
    
    if (cartQuantity) {
        cartQuantity.textContent = ticketQuantity;
    }
    
    const ticketName = document.getElementById('ticketName');
    if (ticketName && currentEvent) {
        ticketName.textContent = currentEvent.title || 'Ticket Standard';
    }
}

function hideCart() {
    const cartSection = document.getElementById('cartSection');
    
    if (cartSection) {
        cartSection.style.opacity = '0';
        cartSection.style.transform = 'translateY(20px)';
        setTimeout(() => {
            cartSection.style.display = 'none';
        }, 300);
    }
}

function resetCart() {
    ticketQuantity = 0;
    const quantityDisplay = document.getElementById('quantityDisplay');
    if (quantityDisplay) quantityDisplay.textContent = '0';
    
    const decreaseBtn = document.getElementById('decreaseBtn');
    if (decreaseBtn) decreaseBtn.disabled = true;
    
    hideCart();
    updatePrices();
    
    showStatus('Panier vidé', 'info');
}

function switchTab(tabId) {
    document.querySelectorAll('.tab').forEach(tab => {
        tab.classList.remove('active');
    });
    
    document.querySelectorAll('.tab-pane').forEach(pane => {
        pane.classList.remove('active');
    });
    
    const selectedTab = document.querySelector(`.tab[data-tab="${tabId}"]`);
    const selectedPane = document.getElementById(`${tabId}-tab`);
    
    if (selectedTab) selectedTab.classList.add('active');
    if (selectedPane) selectedPane.classList.add('active');
}

// =============================================
// GESTION DES PRIX - 1% DE FRAIS
// =============================================
function updatePrices() {
    const unitPrice = ticketPrice;
    const subtotal = unitPrice * ticketQuantity;
    
    const serviceFee = Math.floor(subtotal * serviceFeeRate); // 1%
    const total = subtotal + serviceFee;
    
    const unitPriceEl = document.getElementById('unitPrice');
    const subtotalPriceEl = document.getElementById('subtotalPrice');
    const serviceFeeEl = document.getElementById('serviceFeeDisplay');
    const totalPriceEl = document.getElementById('totalPrice');
    const payAmountEl = document.getElementById('payAmount');
    
    if (unitPriceEl) unitPriceEl.textContent = formatPrice(unitPrice);
    if (subtotalPriceEl) subtotalPriceEl.textContent = formatPrice(subtotal);
    if (serviceFeeEl) serviceFeeEl.textContent = formatPrice(serviceFee);
    if (totalPriceEl) totalPriceEl.textContent = formatPrice(total);
    if (payAmountEl) payAmountEl.textContent = formatPrice(total);
    
    const payBtn = document.getElementById('payBtn');
    if (payBtn) {
        payBtn.disabled = ticketQuantity === 0;
    }
}

// =============================================
// MODAL DE PAIEMENT - BOUTONS PETITS ET 2/LIGNE
// =============================================
function initPaymentMethods() {
    const paymentMethodsGrid = document.getElementById('paymentMethods');
    if (!paymentMethodsGrid) return;
    
    const methods = [
        { id: 'mtn', name: 'MTN Money', colorClass: 'mtn' },
        { id: 'orange', name: 'Orange Money', colorClass: 'orange' },
        { id: 'moov', name: 'MOOV Money', colorClass: 'moov' },
        { id: 'wave', name: 'Wave', colorClass: 'wave' }
    ];
    
    paymentMethodsGrid.innerHTML = '';
    
    methods.forEach(method => {
        const hasLink = paymentLinks[method.id] && paymentLinks[method.id].trim() !== '';
        
        const methodElement = document.createElement('div');
        methodElement.className = `payment-method ${!hasLink ? 'unavailable' : ''}`;
        methodElement.dataset.method = method.id;
        
        if (hasLink) {
            methodElement.addEventListener('click', () => selectPaymentMethod(method.id));
        }
        
        const logoUrl = LOGOS_URL[method.id];
        
        methodElement.innerHTML = `
            <div class="method-icon ${method.colorClass}">
                ${logoUrl ? `<img src="${logoUrl}" alt="${method.name}">` : method.name.charAt(0)}
            </div>
        `;
        
        paymentMethodsGrid.appendChild(methodElement);
    });
    
    const continueBtn = document.getElementById('continuePaymentBtn');
    if (continueBtn) {
        continueBtn.addEventListener('click', redirectToPayment);
    }
    
    const closeBtn = document.getElementById('closePaymentBtn');
    if (closeBtn) {
        closeBtn.addEventListener('click', closePaymentModal);
    }
    
    const paymentModal = document.getElementById('paymentModal');
    if (paymentModal) {
        paymentModal.addEventListener('click', (e) => {
            if (e.target === paymentModal) {
                closePaymentModal();
            }
        });
    }
}

function selectPaymentMethod(methodId) {
    if (!paymentLinks[methodId] || paymentLinks[methodId].trim() === '') {
        showStatus('Ce moyen de paiement n\'est pas disponible', 'error');
        return;
    }
    
    document.querySelectorAll('.payment-method').forEach(method => {
        method.classList.remove('selected');
    });
    
    const selectedMethod = document.querySelector(`.payment-method[data-method="${methodId}"]`);
    if (selectedMethod) {
        selectedMethod.classList.add('selected');
        selectedPaymentMethod = methodId;
        
        const continueBtn = document.getElementById('continuePaymentBtn');
        if (continueBtn) {
            continueBtn.disabled = false;
        }
    }
    
    showStatus(`${getNetworkName(methodId)} sélectionné`, 'info');
}

function getNetworkName(methodId) {
    const networks = {
        'mtn': 'MTN Money',
        'orange': 'Orange Money',
        'moov': 'MOOV Money',
        'wave': 'Wave'
    };
    return networks[methodId] || 'Réseau';
}

function openPaymentModal() {
    if (ticketQuantity === 0) {
        showStatus('Veuillez sélectionner au moins un ticket', 'error');
        return;
    }
    
    const paymentModal = document.getElementById('paymentModal');
    if (paymentModal) {
        paymentModal.classList.add('active');
        
        selectedPaymentMethod = null;
        document.querySelectorAll('.payment-method').forEach(method => {
            method.classList.remove('selected');
        });
        
        const continueBtn = document.getElementById('continuePaymentBtn');
        if (continueBtn) {
            continueBtn.disabled = true;
        }
        
        const totalPrice = (ticketPrice * ticketQuantity) + Math.floor((ticketPrice * ticketQuantity) * serviceFeeRate);
        const paymentModalAmount = document.getElementById('paymentModalAmount');
        if (paymentModalAmount) {
            paymentModalAmount.textContent = formatPrice(totalPrice);
        }
    }
}

function closePaymentModal() {
    const paymentModal = document.getElementById('paymentModal');
    if (paymentModal) {
        paymentModal.classList.remove('active');
    }
}

// =============================================
// REDIRECTION VERS PAIEMENT
// =============================================
function redirectToPayment() {
    if (!selectedPaymentMethod) {
        showStatus('Veuillez sélectionner un moyen de paiement', 'error');
        return;
    }
    
    const paymentLink = paymentLinks[selectedPaymentMethod];
    if (!paymentLink || paymentLink.trim() === '') {
        showStatus('Paiement non disponible pour ce réseau', 'error');
        return;
    }
    
    closePaymentModal();
    
    const totalPrice = (ticketPrice * ticketQuantity) + Math.floor((ticketPrice * ticketQuantity) * serviceFeeRate);
    
    let finalPaymentUrl = paymentLink;
    if (finalPaymentUrl.includes('?')) {
        finalPaymentUrl += `&amount=${totalPrice}`;
    } else {
        finalPaymentUrl += `?amount=${totalPrice}`;
    }
    
    const userId = localStorage.getItem('currentUserId');
    if (userId) {
        finalPaymentUrl += `&user=${userId}`;
    }
    
    finalPaymentUrl += `&event=${currentEvent.id}`;
    finalPaymentUrl += `&quantity=${ticketQuantity}`;
    
    console.log('🔗 Redirection vers:', finalPaymentUrl);
    
    sessionStorage.setItem(`payment_pending_${currentEvent.id}`, 'true');
    sessionStorage.setItem('pendingQuantity', ticketQuantity);
    sessionStorage.setItem('pendingAmount', totalPrice);
    sessionStorage.setItem('pendingMethod', selectedPaymentMethod);
    
    window.open(finalPaymentUrl, '_blank');
    
    showStatus(`Redirection vers ${getNetworkName(selectedPaymentMethod)}...`, 'info');
    
    setTimeout(() => {
        location.reload();
    }, 1500);
}

// =============================================
// ENVOI DE LA REQUÊTE DE PAIEMENT - CORRIGÉ POUR COMPATIBILITÉ
// =============================================
async function sendPaymentRequest() {
    showLoadingOverlay();
    
    try {
        const userId = localStorage.getItem('currentUserId');
        if (!userId) {
            throw new Error('Utilisateur non connecté');
        }
        
        // Récupérer les données du paiement en attente
        const pendingQuantity = parseInt(sessionStorage.getItem('pendingQuantity') || '0');
        const pendingMethod = sessionStorage.getItem('pendingMethod');
        
        if (pendingQuantity === 0) {
            throw new Error('Aucune quantité trouvée');
        }
        
        // Prix unitaire du ticket (sans les frais)
        const unitPrice = ticketPrice;
        
        // Frais de service à 1% par ticket
        const serviceFeePerTicket = Math.floor(unitPrice * serviceFeeRate);
        
        // Montant total par ticket AVEC les 1%
        const totalPerTicket = unitPrice + serviceFeePerTicket;
        
        console.log('💰 Calculs financiers (1%):', {
            ticketPrice: unitPrice,
            serviceFeePerTicket: serviceFeePerTicket,
            totalPerTicket: totalPerTicket,
            quantity: pendingQuantity,
            totalCalculated: totalPerTicket * pendingQuantity
        });
        
        // RÉCUPÉRATION DU NOM D'UTILISATEUR
        let userName = 'Utilisateur';
        if (currentUserData) {
            userName = currentUserData.username || 
                      currentUserData.fullName || 
                      currentUserData.displayName || 
                      currentUserData.name || 
                      'Utilisateur';
        }
        
        // Générer un numéro de commande unique
        const groupOrderNumber = generateOrderNumber();
        
        // Pour CHAQUE TICKET, créer une commande séparée
        const orderPromises = [];
        
        for (let i = 0; i < pendingQuantity; i++) {
            const ticketNumber = i + 1;
            const orderId = generateOrderNumber();
            
            // CRITIQUE : Utiliser 'processing' au lieu de 'pending_validation' pour la compatibilité
            const orderData = {
                userId: userId,
                userName: userName,
                userPhone: currentUserData?.phone1 || '',
                
                eventId: currentEvent.id,
                eventTitle: currentEvent.title || 'Événement',
                eventImage: currentEvent.image,
                eventDate: currentEvent.date || currentEvent.ticketInfo?.date,
                eventTime: currentEvent.heure || currentEvent.ticketInfo?.heure,
                eventLocation: currentEvent.lieu || currentEvent.ticketInfo?.lieu || 'Non spécifié',
                
                ticketPrice: unitPrice,
                serviceFee: serviceFeePerTicket,
                totalAmount: totalPerTicket,
                
                paymentMethod: pendingMethod,
                paymentLink: paymentLinks[pendingMethod] || '',
                
                // CORRECTION : Utiliser 'processing' pour la compatibilité avec l'admin
                status: 'processing', // ← CHANGÉ de 'pending_validation' à 'processing'
                
                orderDate: new Date().toISOString(),
                orderNumber: orderId,
                paymentCompleted: true,
                paymentCompletedAt: new Date().toISOString(),
                
                createdAt: new Date(),
                updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
                requiresValidation: true,
                redirecting: false,
                
                isPartOfGroup: pendingQuantity > 1,
                groupOrderNumber: pendingQuantity > 1 ? groupOrderNumber : null,
                groupTotalTickets: pendingQuantity > 1 ? pendingQuantity : null,
                ticketPosition: pendingQuantity > 1 ? ticketNumber : null,
                ticketQuantity: 1
            };
            
            orderPromises.push(
                db.collection('ticketOrders').add(orderData)
                    .then(orderRef => {
                        console.log(`✅ Ticket ${ticketNumber} enregistré avec statut: ${orderData.status}`);
                        return sendAdminNotification(orderData, ticketNumber, pendingQuantity, orderRef.id);
                    })
            );
        }
        
        await Promise.all(orderPromises);
        
        const transactionId = `TRX-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        await db.collection('transactions').doc(transactionId).set({
            userId: userId,
            userName: userName,
            eventId: currentEvent.id,
            eventTitle: currentEvent.title,
            quantity: pendingQuantity,
            unitPrice: unitPrice,
            serviceFee: serviceFeePerTicket * pendingQuantity,
            totalPrice: totalPerTicket * pendingQuantity,
            paymentMethod: pendingMethod,
            status: 'completed',
            createdAt: new Date(),
            transactionId: transactionId,
            orderNumbers: Array.from({length: pendingQuantity}, (_, i) => `${groupOrderNumber}-${i+1}`)
        });
        
        console.log(`✅ ${pendingQuantity} ticket(s) envoyés à l'admin avec statut 'processing'`);
        
        sessionStorage.removeItem(`payment_pending_${currentEvent.id}`);
        sessionStorage.removeItem('pendingQuantity');
        sessionStorage.removeItem('pendingAmount');
        sessionStorage.removeItem('pendingMethod');
        
        showSuccessModal(pendingQuantity);
        
    } catch (error) {
        console.error('❌ Erreur envoi requête:', error);
        showError('Erreur lors de l\'envoi de la requête: ' + error.message);
    } finally {
        hideLoadingOverlay();
    }
}

function generateOrderNumber() {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    return `TICKET-${timestamp}-${random}`;
}

async function sendAdminNotification(orderData, ticketNumber, totalTickets, orderId) {
    try {
        // CRITIQUE : Utiliser 'processing' ici aussi pour la cohérence
        const adminNotification = {
            type: 'ticket_purchase_request',
            userId: localStorage.getItem('currentUserId'),
            userName: orderData.userName,
            userPhone: currentUserData?.phone1 || '',
            eventId: currentEvent.id,
            eventTitle: currentEvent.title,
            orderId: orderId,
            orderNumber: orderData.orderNumber,
            ticketNumber: ticketNumber,
            totalTickets: totalTickets,
            price: orderData.ticketPrice,
            serviceFee: orderData.serviceFee,
            totalAmount: orderData.totalAmount,
            
            // CORRECTION : Utiliser 'processing' pour la compatibilité
            status: 'processing', // ← CHANGÉ pour correspondre au ticket
            
            createdAt: new Date(),
            read: false,
            notificationMessage: `Nouveau ticket - ${orderData.userName} - ${currentEvent.title} - ${orderData.totalAmount} F (statut: En attente de validation)`,
            
            groupOrderNumber: orderData.groupOrderNumber,
            isPartOfGroup: orderData.isPartOfGroup,
            paymentMethod: orderData.paymentMethod
        };
        
        await db.collection('adminNotifications').add(adminNotification);
        console.log(`📧 Notification admin envoyée pour ${orderData.orderNumber} (statut: processing)`);
        
    } catch (error) {
        console.error('Erreur envoi notification admin:', error);
    }
}

// =============================================
// MODAL DE SUCCÈS
// =============================================
function showSuccessModal(quantity) {
    const modal = document.createElement('div');
    modal.className = 'success-modal-overlay active';
    modal.innerHTML = `
        <div class="success-modal">
            <div class="success-modal-header">
                <div class="success-icon">
                    <i class="fas fa-check-circle"></i>
                </div>
                <h3>Achat effectué avec succès</h3>
                <p class="success-subtitle">${quantity} ticket(s) en attente de validation par l'administrateur</p>
            </div>

            <div class="success-modal-body">
                <div class="success-message">
                    <i class="fas fa-info-circle"></i>
                    <p>Une fois validé, vous recevrez vos tickets dans la section <strong>"Mes tickets"</strong>.</p>
                </div>
                
                <div class="success-details">
                    <p><strong>Événement:</strong> ${currentEvent.title}</p>
                    <p><strong>Nombre de tickets:</strong> ${quantity}</p>
                    <p><strong>Prix unitaire:</strong> ${formatPrice(ticketPrice)} + 1% frais</p>
                    <p><strong>Statut:</strong> <span class="status-processing">En attente de validation</span></p>
                </div>
            </div>

            <div class="success-modal-footer">
                <button class="btn-view-events" onclick="closeSuccessModalAndRedirect()">
                    <i class="fas fa-calendar-alt"></i>
                    Voir les autres événements
                </button>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
}

function closeSuccessModalAndRedirect() {
    const modal = document.querySelector('.success-modal-overlay');
    if (modal) {
        modal.remove();
    }
    
    sessionStorage.removeItem('currentEventId');
    sessionStorage.removeItem('eventFullData');
    
    navigateTo('ticket.html');
}

// =============================================
// FONCTIONS UTILITAIRES
// =============================================
function formatPrice(price) {
    if (!price && price !== 0) return '0 F';
    if (price === 0) return 'Gratuit';
    return `${price.toLocaleString('fr-FR')} F`;
}

function formatEventDate(dateString) {
    if (!dateString) return 'Date non spécifiée';
    try {
        const date = new Date(dateString);
        return date.toLocaleDateString('fr-FR', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
    } catch (error) {
        return dateString;
    }
}

function formatEventTime(timeString) {
    if (!timeString) return '';
    
    if (typeof timeString === 'string' && timeString.includes(':')) {
        const timeParts = timeString.split(':');
        if (timeParts.length >= 2) {
            const hours = timeParts[0].padStart(2, '0');
            const minutes = timeParts[1].padStart(2, '0');
            return `${hours}:${minutes}`;
        }
    }
    
    return timeString;
}

function getCategoryLabel(category) {
    const labels = {
        'evenement': 'Événement',
        'concert': 'Concert',
        'festival': 'Festival',
        'spectacle': 'Spectacle',
        'sport': 'Sport',
        'conference': 'Conférence',
        'exposition': 'Exposition',
        'theatre': 'Théâtre',
        'cinema': 'Cinéma'
    };
    return labels[category] || 'Événement';
}

function showLoadingOverlay() {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
        overlay.style.display = 'flex';
        setTimeout(() => {
            overlay.style.opacity = '1';
        }, 10);
    }
}

function hideLoadingOverlay() {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
        overlay.style.opacity = '0';
        setTimeout(() => {
            overlay.style.display = 'none';
        }, 300);
    }
}

function showStatus(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%) translateY(-20px);
        background: ${type === 'success' ? '#27AE60' : 
                    type === 'error' ? '#E74C3C' : 
                    '#FF6B35'};
        color: white;
        padding: 12px 24px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
        z-index: 9999;
        font-weight: 600;
        max-width: 300px;
        text-align: center;
        opacity: 0;
        animation: slideDown 0.3s ease forwards;
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideUp 0.3s ease forwards';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 3000);
}

function showError(message) {
    showStatus(message, 'error');
}

function navigateTo(page) {
    if (isNavigating) return;
    isNavigating = true;
    
    showLoadingOverlay();
    
    setTimeout(() => {
        window.location.href = page;
    }, 300);
}

// =============================================
// CSS DYNAMIQUE POUR LES STYLES
// =============================================
const dynamicStyles = document.createElement('style');
dynamicStyles.textContent = `
    /* STYLES SPÉCIFIQUES POUR TICKET-ACHAT */
    
    /* Modal de paiement - Boutons 2 par ligne */
    .payment-methods-grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 10px;
        margin-bottom: 20px;
    }
    
    .payment-method {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 12px;
        border-radius: 12px;
        background: #f8f9fa;
        border: 2px solid #e9ecef;
        cursor: pointer;
        transition: all 0.3s ease;
        height: 80px;
    }
    
    .payment-method:hover:not(.unavailable) {
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        border-color: #FF6B35;
    }
    
    .payment-method.selected {
        border-color: #FF6B35;
        background: rgba(255, 107, 53, 0.1);
        box-shadow: 0 4px 12px rgba(255, 107, 53, 0.2);
    }
    
    .payment-method.unavailable {
        opacity: 0.5;
        cursor: not-allowed;
    }
    
    .method-icon {
        width: 40px;
        height: 40px;
        border-radius: 10px;
        display: flex;
        align-items: center;
        justify-content: center;
        margin-bottom: 5px;
        overflow: hidden;
    }
    
    .method-icon img {
        width: 100%;
        height: 100%;
        object-fit: contain;
    }
    
    .mtn { background: linear-gradient(135deg, #FFC107, #FF9800); }
    .orange { background: linear-gradient(135deg, #FF9800, #FF5722); }
    .wave { background: linear-gradient(135deg, #2196F3, #0D47A1); }
    .moov { background: linear-gradient(135deg, #9C27B0, #673AB7); }
    
    /* Styles restants... */
    .payment-pending-container {
        text-align: center;
        padding: 25px 20px;
    }
    
    .payment-pending-header {
        margin-bottom: 25px;
    }
    
    .pending-icon {
        width: 70px;
        height: 70px;
        background: linear-gradient(135deg, #FF6B35, #FF8E53);
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        margin: 0 auto 15px;
        font-size: 32px;
        color: white;
        border: 3px solid rgba(255, 255, 255, 0.3);
    }
    
    .payment-pending-header h3 {
        font-size: 22px;
        color: #FF6B35;
        margin-bottom: 8px;
        font-weight: 800;
    }
    
    .payment-pending-header p {
        color: #6C757D;
        font-size: 15px;
    }
    
    .payment-pending-details {
        background: #F8F9FA;
        border-radius: 12px;
        padding: 20px;
        margin-bottom: 25px;
        text-align: left;
    }
    
    .payment-pending-details .detail-item {
        display: flex;
        align-items: center;
        gap: 15px;
        padding: 12px 0;
        border-bottom: 1px solid #E9ECEF;
    }
    
    .payment-pending-details .detail-item:last-child {
        border-bottom: none;
    }
    
    .payment-pending-details .detail-item i {
        width: 40px;
        height: 40px;
        background: #FFF0E5;
        border-radius: 10px;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #FF6B35;
        font-size: 18px;
    }
    
    .detail-label {
        display: block;
        font-size: 13px;
        color: #6C757D;
        margin-bottom: 4px;
    }
    
    .detail-value {
        display: block;
        font-size: 15px;
        color: #1A1A1A;
        font-weight: 600;
    }
    
    .payment-pending-actions {
        display: flex;
        flex-direction: column;
        gap: 12px;
        margin-bottom: 20px;
    }
    
    .btn-validate,
    .btn-restart {
        width: 100%;
        padding: 16px;
        border: none;
        border-radius: 12px;
        font-weight: 600;
        font-size: 16px;
        cursor: pointer;
        transition: all 0.3s ease;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
    }
    
    .btn-validate {
        background: linear-gradient(135deg, #27AE60, #2ECC71);
        color: white;
        box-shadow: 0 4px 12px rgba(39, 174, 96, 0.3);
    }
    
    .btn-validate:hover {
        transform: translateY(-2px);
        box-shadow: 0 6px 20px rgba(39, 174, 96, 0.4);
    }
    
    .btn-restart {
        background: #F8F9FA;
        color: #6C757D;
        border: 2px solid #E9ECEF;
    }
    
    .btn-restart:hover {
        background: #E9ECEF;
        transform: translateY(-2px);
    }
    
    .payment-note {
        background: #FFF0E5;
        padding: 15px;
        border-radius: 10px;
        border-left: 4px solid #FF6B35;
        text-align: left;
        display: flex;
        align-items: flex-start;
        gap: 12px;
    }
    
    .payment-note i {
        color: #FF6B35;
        font-size: 18px;
        margin-top: 2px;
    }
    
    .payment-note p {
        margin: 0;
        color: #333;
        font-size: 14px;
        line-height: 1.5;
    }
    
    .success-modal-overlay {
        position: fixed;
        top: 0;
        left: 0;
        width: 100%;
        height: 100%;
        background: rgba(0, 0, 0, 0.85);
        backdrop-filter: blur(8px);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 1002;
        opacity: 0;
        visibility: hidden;
        transition: all 0.3s ease;
        padding: 20px;
    }
    
    .success-modal-overlay.active {
        opacity: 1;
        visibility: visible;
    }
    
    .success-modal {
        background: white;
        border-radius: 20px;
        width: 100%;
        max-width: 400px;
        overflow: hidden;
        box-shadow: 0 25px 50px rgba(0, 0, 0, 0.3);
        animation: modalSlideIn 0.3s ease;
    }
    
    .success-modal-header {
        background: linear-gradient(135deg, #27AE60, #2ECC71);
        color: white;
        padding: 30px;
        text-align: center;
        border-bottom: 2px solid rgba(255, 255, 255, 0.2);
    }
    
    .success-icon {
        width: 80px;
        height: 80px;
        background: rgba(255, 255, 255, 0.2);
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        margin: 0 auto 15px;
        font-size: 40px;
        border: 3px solid rgba(255, 255, 255, 0.3);
    }
    
    .success-modal-header h3 {
        font-size: 24px;
        font-weight: 800;
        margin-bottom: 8px;
    }
    
    .success-subtitle {
        font-size: 15px;
        opacity: 0.9;
    }
    
    .success-modal-body {
        padding: 25px;
    }
    
    .success-message {
        display: flex;
        align-items: flex-start;
        gap: 12px;
        padding: 16px;
        background: #FFF0E5;
        border-radius: 12px;
        border-left: 4px solid #FF6B35;
        margin-bottom: 20px;
    }
    
    .success-message i {
        color: #FF6B35;
        font-size: 20px;
        margin-top: 2px;
    }
    
    .success-message p {
        margin: 0;
        color: #333;
        font-size: 15px;
        line-height: 1.5;
    }
    
    .success-details {
        background: #F8F9FA;
        border-radius: 12px;
        padding: 20px;
    }
    
    .success-details p {
        margin: 10px 0;
        color: #333;
        font-size: 15px;
    }
    
    .status-processing {
        color: #FF6B35;
        font-weight: 600;
        background: rgba(255, 107, 53, 0.1);
        padding: 4px 12px;
        border-radius: 20px;
        font-size: 14px;
    }
    
    .success-modal-footer {
        padding: 20px 25px 25px;
        border-top: 2px solid #F1F3F5;
    }
    
    .btn-view-events {
        width: 100%;
        padding: 16px;
        background: linear-gradient(135deg, #FF6B35, #FF8E53);
        color: white;
        border: none;
        border-radius: 12px;
        font-weight: 600;
        font-size: 16px;
        cursor: pointer;
        transition: all 0.3s ease;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 10px;
        box-shadow: 0 4px 12px rgba(255, 107, 53, 0.3);
    }
    
    .btn-view-events:hover {
        transform: translateY(-2px);
        box-shadow: 0 6px 20px rgba(255, 107, 53, 0.4);
    }
    
    @keyframes modalSlideIn {
        from {
            opacity: 0;
            transform: translateY(30px);
        }
        to {
            opacity: 1;
            transform: translateY(0);
        }
    }
    
    @keyframes slideDown {
        to {
            opacity: 1;
            transform: translateX(-50%) translateY(0);
        }
    }
    
    @keyframes slideUp {
        from {
            opacity: 1;
            transform: translateX(-50%) translateY(0);
        }
        to {
            opacity: 0;
            transform: translateX(-50%) translateY(-20px);
        }
    }
`;
document.head.appendChild(dynamicStyles);

// =============================================
// EXPOSITION DES FONCTIONS GLOBALES
// =============================================
window.openSideMenu = openSideMenu;
window.closeSideMenu = closeSideMenu;
window.navigateTo = navigateTo;
window.restartPurchase = restartPurchase;
window.openPaymentModal = openPaymentModal;
window.closePaymentModal = closePaymentModal;
window.closeSuccessModalAndRedirect = closeSuccessModalAndRedirect;