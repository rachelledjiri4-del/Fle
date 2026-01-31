// =============================================
// SOLUTION AU BLOCAGE NETLIFY - À AJOUTER EN HAUT DE CHAQUE FICHIER JS
// =============================================

// 1. Réinitialiser l'état de navigation
if (window.performance && window.performance.navigation.type === 2) {
    // Navigation par retour/avant
    console.log('🔄 Détection retour navigation - Réinitialisation...');
    window.location.reload();
}

// 2. Forcer le rechargement si la page est en cache
if (window.performance && performance.getEntriesByType("navigation")[0]?.type === "back_forward") {
    console.log('🔄 Retour détecté via Performance API');
    setTimeout(() => {
        if (document.visibilityState === 'visible') {
            window.location.reload();
        }
    }, 100);
}

// 3. Gestion du cache pour éviter les problèmes
if ('serviceWorker' in navigator) {
    window.addEventListener('load', function() {
        navigator.serviceWorker.getRegistrations().then(function(registrations) {
            for(let registration of registrations) {
                registration.unregister();
            }
        });
    });
}

// 4. Solution pour le bouton retour du navigateur
window.addEventListener('pageshow', function(event) {
    if (event.persisted) {
        console.log('🔄 Page restaurée depuis cache - Rechargement...');
        window.location.reload();
    }
});

// 5. Détecter les changements de visibilité (onglet)
document.addEventListener('visibilitychange', function() {
    if (document.visibilityState === 'visible') {
        // Vérifier si on est revenu d'une autre page
        if (sessionStorage.getItem('navigated') === 'true') {
            sessionStorage.removeItem('navigated');
            console.log('🔄 Retour détecté via visibilitychange');
            setTimeout(() => {
                // Vérifier si la page est bloquée
                if (document.body.style.opacity === '0.7') {
                    document.body.style.opacity = '1';
                    document.body.style.transition = 'none';
                }
                
                // Forcer un rechargement léger des composants
                forceComponentRefresh();
            }, 50);
        }
    }
});

// 6. Marquer la navigation
let navigationMarked = false;
function markNavigation() {
    if (!navigationMarked) {
        sessionStorage.setItem('navigated', 'true');
        navigationMarked = true;
    }
}

// 7. Fonction pour rafraîchir les composants
function forceComponentRefresh() {
    // Réinitialiser les variables globales
    if (typeof isInitialized !== 'undefined') isInitialized = false;
    if (typeof menuOpen !== 'undefined') menuOpen = false;
    if (typeof isNavigating !== 'undefined') isNavigating = false;
    if (typeof currentSlide !== 'undefined') currentSlide = 0;
    
    // Redémarrer les carousels
    if (typeof slideInterval !== 'undefined') {
        clearInterval(slideInterval);
        if (typeof startAutoSlide === 'function') {
            setTimeout(startAutoSlide, 100);
        }
    }
    
    // Réinitialiser l'UI
    document.body.style.opacity = '1';
    document.body.style.transition = 'opacity 0.3s ease';
    
    console.log('✅ Composants rafraîchis');
}

// 8. Gestion des liens de navigation
function setupNavigationLinks() {
    document.addEventListener('click', function(e) {
        const link = e.target.closest('a');
        if (link && link.href && !link.href.includes('#')) {
            markNavigation();
        }
    });
}

// 9. Initialiser la solution anti-blocage
function initAntiFreeze() {
    console.log('🛡️ Initialisation protection anti-blocage...');
    
    // Désactiver le cache agressif
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.ready.then(registration => {
            registration.unregister();
        }).catch(err => {
            console.log('ℹ️ Pas de Service Worker à désactiver');
        });
    }
    
    // Forcer le rechargement après 2 secondes si la page semble bloquée
    setTimeout(() => {
        const bodyOpacity = window.getComputedStyle(document.body).opacity;
        if (bodyOpacity === '0.7' || document.body.style.opacity === '0.7') {
            console.log('⚠️ Page bloquée détectée - Correction...');
            document.body.style.opacity = '1';
            document.body.style.transition = 'opacity 0.3s ease';
            
            // Recharger les composants dynamiques
            if (typeof initApp === 'function') {
                initApp();
            }
        }
    }, 2000);
    
    // Configurer les liens
    setupNavigationLinks();
}

// 10. Exécuter au chargement
document.addEventListener('DOMContentLoaded', function() {
    initAntiFreeze();
    
    // Réinitialiser l'état de navigation
    setTimeout(() => {
        sessionStorage.removeItem('navigated');
    }, 100);
});

// =============================================
// FIN DE LA SOLUTION NETLIFY
// =============================================


// =============================================
// CONFIGURATION ULTRA-RAPIDE
// =============================================

// Variables globales
let currentUserData = null;
let isNavigating = false;

// Cache des données
const CACHE_KEYS = {
    BALANCE: 'userBalance',
    CART: 'cart',
    USER_ID: 'currentUserId',
    CHECKOUT: 'checkoutData'
};

// =============================================
// INITIALISATION INSTANTANÉE
// =============================================

// Chargement IMMÉDIAT
document.addEventListener('DOMContentLoaded', function() {
    console.log('💰 Initialisation ULTRA-RAPIDE du checkout...');
    initializeInstantCheckout();
});

// Initialisation ULTRA-RAPIDE
async function initializeInstantCheckout() {
    try {
        // ÉTAPE 1: Affichage INSTANTANÉ des données en cache
        displayInstantCheckoutData();
        
        // ÉTAPE 2: Chargement des données fraîches en arrière-plan
        loadFreshDataInBackground();
        
        // ÉTAPE 3: Initialisation des écouteurs
        setupEventListeners();
        
        console.log('✅ Checkout chargé INSTANTANÉMENT');
    } catch (error) {
        console.error('❌ Erreur initialisation:', error);
    }
}

// Affichage INSTANTANÉ des données en cache
function displayInstantCheckoutData() {
    // 1. Solde INSTANTANÉ depuis le cache
    const cachedBalance = localStorage.getItem(CACHE_KEYS.BALANCE) || '0';
    updateBalanceDisplay(cachedBalance);
    
    // 2. Articles INSTANTANÉS depuis le cache
    loadCheckoutItemsInstant();
    
    // 3. Restaurer les options précédentes
    restoreCheckoutOptions();
}

// Chargement des données fraîches en arrière-plan
async function loadFreshDataInBackground() {
    try {
        await loadUserBalanceUltraFast();
    } catch (error) {
        console.log('⚠️ Données fraîches non disponibles, utilisation du cache');
    }
}

// =============================================
// CHARGEMENT ULTRA-RAPIDE DU SOLDE
// =============================================

// Chargement ULTRA-RAPIDE du solde
async function loadUserBalanceUltraFast() {
    try {
        const userId = getCurrentUserId();
        if (!userId) return;

        const userDoc = await db.collection('users').doc(userId).get();
        if (userDoc.exists) {
            const userData = userDoc.data();
            const balance = userData.balance || 0;
            
            // Mise à jour INSTANTANÉE
            localStorage.setItem(CACHE_KEYS.BALANCE, balance.toString());
            updateBalanceDisplay(balance);
        }
    } catch (error) {
        console.log('⚠️ Solde non mis à jour');
    }
}

// Mise à jour de l'affichage du solde
function updateBalanceDisplay(balance) {
    const balanceElement = document.getElementById('userBalance');
    if (balanceElement) {
        balanceElement.textContent = `${balance} F`;
    }
}

// =============================================
// GESTION ULTRA-RAPIDE DES ARTICLES
// =============================================

// Chargement INSTANTANÉ des articles
function loadCheckoutItemsInstant() {
    const cart = getCachedCart();
    const itemsList = document.getElementById('itemsList');
    
    if (!itemsList) return;
    
    if (cart.length === 0) {
        itemsList.innerHTML = `
            <div class="empty-checkout">
                <i class="fas fa-shopping-bag"></i>
                <p>Aucun article dans le panier</p>
                <button class="continue-shopping-btn" onclick="navigateTo('vitrine.html')">
                    Retour à la vitrine
                </button>
            </div>
        `;
        return;
    }
    
    // Afficher les articles INSTANTANÉMENT
    itemsList.innerHTML = cart.map(item => `
        <div class="checkout-item">
            <div class="checkout-item-image" 
                 style="background-image: url('${item.image || ''}')"
                 onerror="this.style.backgroundImage='none'; this.innerHTML='<i class=\"fas fa-image\"></i>'">
            </div>
            <div class="checkout-item-info">
                <div class="checkout-item-name">${item.name}</div>
                <div class="checkout-item-details">${item.details || ''} • ${item.quantity || 1}x</div>
            </div>
            <div class="checkout-item-price">${formatPrice(item.price)}</div>
        </div>
    `).join('');
}

// Restaurer les options de checkout précédentes
function restoreCheckoutOptions() {
    try {
        const savedOptions = localStorage.getItem(CACHE_KEYS.CHECKOUT);
        if (savedOptions) {
            const options = JSON.parse(savedOptions);
            
            // Restaurer l'option de livraison
            const deliveryRadio = document.querySelector(`input[name="delivery"][value="${options.delivery}"]`);
            if (deliveryRadio) {
                deliveryRadio.checked = true;
            }
            
            // Restaurer l'option de temps
            const timeRadio = document.querySelector(`input[name="time"][value="${options.time}"]`);
            if (timeRadio) {
                timeRadio.checked = true;
                
                // Gérer l'heure personnalisée
                if (options.time === 'custom' && options.customTime) {
                    const customTimeInput = document.getElementById('customTime');
                    if (customTimeInput) {
                        customTimeInput.disabled = false;
                        customTimeInput.value = options.customTime;
                    }
                }
            }
        }
    } catch (error) {
        console.log('⚠️ Options précédentes non restaurées');
    }
}

// =============================================
// GESTION DES OPTIONS ULTRA-RAPIDE
// =============================================

// Configuration des écouteurs
function setupEventListeners() {
    setupTimeOptions();
    setupFormValidation();
}

// Gérer l'heure personnalisée
function setupTimeOptions() {
    const timeRadios = document.querySelectorAll('input[name="time"]');
    const customTimeInput = document.getElementById('customTime');
    
    timeRadios.forEach(radio => {
        radio.addEventListener('change', function() {
            if (this.value === 'custom') {
                customTimeInput.disabled = false;
                customTimeInput.focus();
                
                // Animation douce
                customTimeInput.style.opacity = '0';
                setTimeout(() => {
                    customTimeInput.style.opacity = '1';
                    customTimeInput.style.transition = 'opacity 0.2s ease';
                }, 10);
            } else {
                customTimeInput.disabled = true;
                customTimeInput.value = '';
            }
            
            // Sauvegarder immédiatement l'option
            saveCheckoutOption('time', this.value);
        });
    });
    
    // Sauvegarder l'heure personnalisée en temps réel
    if (customTimeInput) {
        customTimeInput.addEventListener('input', function() {
            saveCheckoutOption('customTime', this.value);
        });
    }
    
    // Sauvegarder l'option de livraison
    const deliveryRadios = document.querySelectorAll('input[name="delivery"]');
    deliveryRadios.forEach(radio => {
        radio.addEventListener('change', function() {
            saveCheckoutOption('delivery', this.value);
        });
    });
}

// Validation du formulaire
function setupFormValidation() {
    const paymentBtn = document.querySelector('.payment-btn');
    if (paymentBtn) {
        paymentBtn.addEventListener('click', function(e) {
            e.preventDefault();
            proceedToPayment();
        });
    }
}

// Sauvegarder une option de checkout
function saveCheckoutOption(key, value) {
    try {
        const currentOptions = JSON.parse(localStorage.getItem(CACHE_KEYS.CHECKOUT) || '{}');
        currentOptions[key] = value;
        currentOptions.lastUpdated = new Date().toISOString();
        
        localStorage.setItem(CACHE_KEYS.CHECKOUT, JSON.stringify(currentOptions));
    } catch (error) {
        console.error('Erreur sauvegarde option:', error);
    }
}

// =============================================
// PROCÉDURE DE PAIEMENT ULTRA-RAPIDE
// =============================================

// Procéder au paiement
function proceedToPayment() {
    const cart = getCachedCart();
    if (cart.length === 0) {
        showQuickStatus('Votre panier est vide', 'error');
        return;
    }
    
    // Validation rapide des options
    if (!validateCheckoutOptions()) {
        return;
    }
    
    // Récupérer les options sélectionnées
    const deliveryOption = document.querySelector('input[name="delivery"]:checked')?.value;
    const timeOption = document.querySelector('input[name="time"]:checked')?.value;
    const customTime = document.getElementById('customTime')?.value;
    
    if (!deliveryOption || !timeOption) {
        showQuickStatus('Veuillez sélectionner toutes les options', 'error');
        return;
    }
    
    // Validation de l'heure personnalisée
    if (timeOption === 'custom' && (!customTime || customTime.trim() === '')) {
        showQuickStatus('Veuillez spécifier une heure', 'error');
        return;
    }
    
    // Préparer les données de commande
    const orderData = {
        items: cart,
        delivery: deliveryOption,
        time: timeOption,
        customTime: timeOption === 'custom' ? customTime : null,
        timestamp: new Date().toISOString(),
        subtotal: calculateSubtotal(cart),
        deliveryCost: 0, // Livraison gratuite
        total: calculateSubtotal(cart)
    };
    
    // Sauvegarder pour la page de paiement
    localStorage.setItem('pendingOrder', JSON.stringify(orderData));
    
    // Feedback visuel avant redirection
    showQuickStatus('Redirection vers le paiement...', 'success');
    
    // Rediriger vers la page de paiement
    setTimeout(() => {
        navigateTo('paiement.html');
    }, 500);
}

// Validation des options de checkout
function validateCheckoutOptions() {
    const deliverySelected = document.querySelector('input[name="delivery"]:checked');
    const timeSelected = document.querySelector('input[name="time"]:checked');
    
    if (!deliverySelected) {
        showQuickStatus('Veuillez sélectionner un mode de livraison', 'error');
        return false;
    }
    
    if (!timeSelected) {
        showQuickStatus('Veuillez sélectionner une heure', 'error');
        return false;
    }
    
    if (timeSelected.value === 'custom') {
        const customTime = document.getElementById('customTime').value;
        if (!customTime || customTime.trim() === '') {
            showQuickStatus('Veuillez spécifier une heure', 'error');
            return false;
        }
    }
    
    return true;
}

// =============================================
// NAVIGATION OPTIMISÉE
// =============================================

// Navigation ULTRA-RAPIDE
function navigateTo(page) {
    if (isNavigating) return;
    isNavigating = true;
    
    // Pré-chargement de la page
    preloadPage(page);
    
    // Animation de transition RAPIDE
    document.body.style.opacity = '0.9';
    document.body.style.transition = 'opacity 0.1s ease';
    
    setTimeout(() => {
        window.location.href = page;
    }, 100);
}

// Pré-chargement des pages
function preloadPage(page) {
    const link = document.createElement('link');
    link.rel = 'prefetch';
    link.href = page;
    link.as = 'document';
    document.head.appendChild(link);
}

// =============================================
// UTILITAIRES OPTIMISÉS
// =============================================

// Obtenir le panier depuis le cache
function getCachedCart() {
    try {
        return JSON.parse(localStorage.getItem(CACHE_KEYS.CART) || '[]');
    } catch (error) {
        console.error('Erreur lecture panier:', error);
        return [];
    }
}

// Obtenir l'ID utilisateur
function getCurrentUserId() {
    return localStorage.getItem(CACHE_KEYS.USER_ID);
}

// Formatage du prix ULTRA-RAPIDE
function formatPrice(price) {
    if (price === null || price === undefined) return '0 F';
    
    if (typeof price === 'number') {
        return price.toLocaleString('fr-FR') + ' F';
    }
    
    if (typeof price === 'string' && price.includes('F')) {
        return price;
    }
    
    const numericPrice = String(price).replace(/\D/g, '');
    return parseInt(numericPrice || 0).toLocaleString('fr-FR') + ' F';
}

// Extraction de la valeur numérique
function extractNumericPrice(price) {
    if (typeof price === 'number') return price;
    if (typeof price === 'string') {
        return parseInt(price.replace(/\D/g, '') || 0);
    }
    return 0;
}

// Calcul du sous-total
function calculateSubtotal(cart) {
    return cart.reduce((total, item) => {
        return total + (extractNumericPrice(item.price) * (item.quantity || 1));
    }, 0);
}

// Affichage de messages RAPIDES
function showQuickStatus(message, type) {
    const existingStatus = document.querySelector('.quick-status');
    if (existingStatus) existingStatus.remove();
    
    const statusEl = document.createElement('div');
    statusEl.className = `quick-status ${type}`;
    statusEl.textContent = message;
    statusEl.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: ${type === 'success' ? '#d4edda' : '#f8d7da'};
        color: ${type === 'success' ? '#155724' : '#721c24'};
        padding: 8px 16px;
        border-radius: 8px;
        box-shadow: 0 2px 8px rgba(0,0,0,0.15);
        z-index: 10000;
        font-weight: 500;
        font-size: 14px;
        max-width: 260px;
        text-align: center;
        border: 1px solid ${type === 'success' ? '#c3e6cb' : '#f5c6cb'};
        animation: slideDown 0.2s ease-out;
    `;
    
    // Injecter l'animation CSS si pas déjà présente
    if (!document.querySelector('#quick-status-animation')) {
        document.head.insertAdjacentHTML('beforeend', `
            <style id="quick-status-animation">
                @keyframes slideDown {
                    from { transform: translateX(-50%) translateY(-20px); opacity: 0; }
                    to { transform: translateX(-50%) translateY(0); opacity: 1; }
                }
            </style>
        `);
    }
    
    document.body.appendChild(statusEl);
    
    setTimeout(() => {
        if (statusEl.parentNode) {
            statusEl.parentNode.removeChild(statusEl);
        }
    }, 2000);
}

// =============================================
// GESTION DES ERREURS
// =============================================

window.addEventListener('error', function(e) {
    console.error('Erreur globale:', e.error);
});

// Service Worker pour le cache
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js')
        .then(registration => console.log('✅ Service Worker checkout enregistré'))
        .catch(error => console.log('❌ Erreur Service Worker:', error));
}

// Pré-chargement des ressources
window.addEventListener('load', function() {
    preloadPage('paiement.html');
    preloadPage('vitrine.html');
    preloadPage('panier.html');
});
