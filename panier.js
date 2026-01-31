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
    USER_ID: 'currentUserId'
};

// =============================================
// FONCTIONS DE BASE (DOIVENT ÊTRE DÉFINIES EN PREMIER)
// =============================================

// Navigation ULTRA-RAPIDE
function navigateTo(page) {
    if (isNavigating) return;
    isNavigating = true;
    
    document.body.style.opacity = '0.9';
    document.body.style.transition = 'opacity 0.1s ease';
    
    setTimeout(() => {
        window.location.href = page;
    }, 100);
}

// Obtenir le panier depuis le cache
function getCachedCart() {
    try {
        return JSON.parse(localStorage.getItem(CACHE_KEYS.CART) || '[]');
    } catch (error) {
        console.error('Erreur lecture panier:', error);
        return [];
    }
}

// Sauvegarder le panier
function saveCart(cart) {
    try {
        localStorage.setItem(CACHE_KEYS.CART, JSON.stringify(cart));
    } catch (error) {
        console.error('Erreur sauvegarde panier:', error);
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

// Extraction de la valeur numérique ULTRA-RAPIDE
function extractNumericPrice(price) {
    if (typeof price === 'number') return price;
    if (typeof price === 'string') {
        return parseInt(price.replace(/\D/g, '') || 0);
    }
    return 0;
}

// Calcul du sous-total ULTRA-RAPIDE
function calculateSubtotal(cart) {
    return cart.reduce((total, item) => {
        return total + (extractNumericPrice(item.price) * (item.quantity || 1));
    }, 0);
}

// =============================================
// CALCUL DES FRAIS DE LIVRAISON
// =============================================

// Calcul ULTRA-RAPIDE des frais de livraison
function calculateDeliveryCost(subtotal) {
    // Règles de livraison
    if (subtotal < 1000) {
        return 300; // Moins de 1000F = 300F de livraison
    } else {
        return 500; // 1000F et plus = 500F de livraison
    }
}

// Fonction utilitaire pour vérifier le seuil
function checkDeliveryThreshold(subtotal) {
    const remaining = 1000 - subtotal;
    
    if (remaining > 0 && subtotal < 1000) {
        return {
            type: 'under_threshold',
            message: `Ajoutez ${remaining} F pour bénéficier des frais de livraison à 500 F`,
            remaining: remaining
        };
    } else {
        return {
            type: 'over_threshold',
            message: 'Vous bénéficiez des frais de livraison à 500 F',
            remaining: 0
        };
    }
}

// =============================================
// AFFICHAGE ET MISE À JOUR DU PANIER
// =============================================

// Mise à jour des totaux du panier AVEC LIVRAISON
function updateCartTotalsWithThreshold(cart) {
    const subtotal = calculateSubtotal(cart);
    const deliveryCost = calculateDeliveryCost(subtotal);
    const total = subtotal + deliveryCost;
    const thresholdInfo = checkDeliveryThreshold(subtotal);
    
    const subtotalElement = document.getElementById('subtotal');
    const deliveryCostElement = document.getElementById('deliveryCost');
    const totalAmountElement = document.getElementById('totalAmount');
    const deliveryInfoElement = document.getElementById('deliveryInfo');
    
    if (subtotalElement) subtotalElement.textContent = formatPrice(subtotal);
    if (deliveryCostElement) {
        deliveryCostElement.textContent = formatPrice(deliveryCost);
        // Animation pour le changement de prix
        deliveryCostElement.classList.add('delivery-cost-changing');
        setTimeout(() => {
            deliveryCostElement.classList.remove('delivery-cost-changing');
        }, 300);
    }
    if (totalAmountElement) totalAmountElement.textContent = formatPrice(total);
    
    // Afficher les informations de livraison détaillées
    if (deliveryInfoElement) {
        let html = '';
        
        if (thresholdInfo.type === 'under_threshold') {
            html = `
                <div class="delivery-notice" data-threshold="under">
                    <i class="fas fa-truck"></i>
                    <div>
                        <div>Livraison: <strong>300 F</strong> (moins de 1 000 F d'achat)</div>
                        <div class="delivery-suggestion">
                            <i class="fas fa-lightbulb"></i>
                            Ajoutez ${thresholdInfo.remaining} F pour une livraison à 500 F
                        </div>
                    </div>
                </div>
            `;
        } else {
            html = `
                <div class="delivery-notice" data-threshold="over">
                    <i class="fas fa-truck"></i>
                    <div>
                        <div>Livraison: <strong>500 F</strong> (à partir de 1 000 F d'achat)</div>
                        <div class="delivery-suggestion">
                            <i class="fas fa-check-circle"></i>
                            Vous bénéficiez de nos meilleurs frais de livraison
                        </div>
                    </div>
                </div>
            `;
        }
        
        deliveryInfoElement.innerHTML = html;
    }
}

// Chargement INSTANTANÉ du panier AVEC LIVRAISON
function loadCartInstantWithDelivery() {
    const cart = getCachedCart();
    const cartItems = document.getElementById('cartItems');
    
    if (!cartItems) return;
    
    if (cart.length === 0) {
        cartItems.innerHTML = `
            <div class="empty-cart">
                <i class="fas fa-shopping-cart"></i>
                <p>Votre panier est vide</p>
                <button class="continue-shopping-btn" onclick="navigateTo('vitrine.html')">
                    Continuer vos achats
                </button>
            </div>
        `;
        
        // Réinitialiser les totaux
        const subtotalElement = document.getElementById('subtotal');
        const deliveryCostElement = document.getElementById('deliveryCost');
        const totalAmountElement = document.getElementById('totalAmount');
        const deliveryInfoElement = document.getElementById('deliveryInfo');
        
        if (subtotalElement) subtotalElement.textContent = '0 F';
        if (deliveryCostElement) deliveryCostElement.textContent = '0 F';
        if (totalAmountElement) totalAmountElement.textContent = '0 F';
        if (deliveryInfoElement) deliveryInfoElement.innerHTML = '';
        
        return;
    }
    
    // Afficher les articles INSTANTANÉMENT
    cartItems.innerHTML = cart.map(item => `
        <div class="cart-item">
            <div class="cart-item-image" style="background-image: url('${item.image || ''}')"
                 onerror="this.style.backgroundImage='none'; this.innerHTML='<i class=\"fas fa-image\"></i>'">
            </div>
            <div class="cart-item-info">
                <div class="cart-item-name">${item.name}</div>
                <div class="cart-item-details">${item.details || ''}</div>
                <div class="cart-item-price">${formatPrice(item.price)}</div>
                <div class="cart-item-quantity">
                    <button class="qty-btn" onclick="decreaseQuantity('${item.id}')">-</button>
                    <span class="quantity-display">${item.quantity || 1}</span>
                    <button class="qty-btn" onclick="increaseQuantity('${item.id}')">+</button>
                </div>
            </div>
            <div class="cart-item-actions">
                <button class="remove-btn" onclick="removeFromCart('${item.id}')">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `).join('');
    
    // Calculer et afficher les totaux INSTANTANÉMENT avec livraison
    updateCartTotalsWithThreshold(cart);
}

// =============================================
// GESTION DES QUANTITÉS
// =============================================

// Augmenter la quantité
function increaseQuantity(productId) {
    updateQuantity(productId, 1);
}

// Diminuer la quantité
function decreaseQuantity(productId) {
    updateQuantity(productId, -1);
}

// Mettre à jour la quantité
function updateQuantity(productId, change) {
    let cart = getCachedCart();
    const itemIndex = cart.findIndex(item => item.id === productId);
    
    if (itemIndex !== -1) {
        const newQuantity = (cart[itemIndex].quantity || 1) + change;
        
        if (newQuantity <= 0) {
            // Supprimer l'article si quantité <= 0
            cart.splice(itemIndex, 1);
        } else {
            // Mettre à jour la quantité
            cart[itemIndex].quantity = newQuantity;
        }
        
        // Sauvegarder et mettre à jour INSTANTANÉMENT
        saveCart(cart);
        loadCartInstantWithDelivery();
        
        // Feedback visuel
        showQuickStatus(`Quantité mise à jour`, 'success');
    }
}

// Supprimer un article du panier
function removeFromCart(productId) {
    let cart = getCachedCart();
    cart = cart.filter(item => item.id !== productId);
    
    // Sauvegarder et mettre à jour INSTANTANÉMENT
    saveCart(cart);
    loadCartInstantWithDelivery();
    
    // Feedback visuel
    showQuickStatus('Article supprimé', 'success');
}

// =============================================
// GESTION DU SOLDE
// =============================================

// Mise à jour de l'affichage du solde
function updateBalanceDisplay(balance) {
    const balanceElement = document.getElementById('userBalance');
    if (balanceElement) {
        balanceElement.textContent = `${balance} F`;
    }
}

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

// =============================================
// INITIALISATION INSTANTANÉE
// =============================================

// Affichage INSTANTANÉ des données en cache AVEC LIVRAISON
function displayInstantCartData() {
    // 1. Solde INSTANTANÉ depuis le cache
    const cachedBalance = localStorage.getItem(CACHE_KEYS.BALANCE) || '0';
    updateBalanceDisplay(cachedBalance);
    
    // 2. Panier INSTANTANÉ depuis le cache
    loadCartInstantWithDelivery();
}

// Chargement des données fraîches en arrière-plan
async function loadFreshDataInBackground() {
    try {
        await Promise.allSettled([
            loadUserBalanceUltraFast()
        ]);
    } catch (error) {
        console.log('⚠️ Données fraîches non disponibles, utilisation du cache');
    }
}

// Initialisation ULTRA-RAPIDE avec frais de livraison
async function initializeInstantCart() {
    try {
        // ÉTAPE 1: Affichage INSTANTANÉ des données en cache
        displayInstantCartData();
        
        // ÉTAPE 2: Chargement des données fraîches en arrière-plan
        loadFreshDataInBackground();
        
        console.log('✅ Panier chargé INSTANTANÉMENT avec calcul livraison');
    } catch (error) {
        console.error('❌ Erreur initialisation:', error);
    }
}

// =============================================
// FONCTIONNALITÉS PRINCIPALES
// =============================================

// Passer à la caisse AVEC frais de livraison
function proceedToCheckout() {
    const cart = getCachedCart();
    if (cart.length === 0) {
        showQuickStatus('Votre panier est vide', 'error');
        return;
    }
    
    const subtotal = calculateSubtotal(cart);
    const deliveryCost = calculateDeliveryCost(subtotal);
    const total = subtotal + deliveryCost;
    
    // Préparer les données de commande
    const orderData = {
        items: cart,
        subtotal: subtotal,
        delivery: deliveryCost,
        total: total,
        timestamp: new Date().toISOString(),
        deliveryRule: subtotal < 1000 ? 'under_1000' : 'over_1000'
    };
    
    // Sauvegarder pour la page de checkout
    localStorage.setItem('pendingOrder', JSON.stringify(orderData));
    navigateTo('checkout.html');
}

// Voir les commandes
function viewOrders() {
    navigateTo('commandes.html');
}

// =============================================
// UTILITAIRES D'AFFICHAGE
// =============================================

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
    
    document.head.insertAdjacentHTML('beforeend', `
        <style>
            @keyframes slideDown {
                from { transform: translateX(-50%) translateY(-20px); opacity: 0; }
                to { transform: translateX(-50%) translateY(0); opacity: 1; }
            }
        </style>
    `);
    
    document.body.appendChild(statusEl);
    
    setTimeout(() => {
        if (statusEl.parentNode) {
            statusEl.parentNode.removeChild(statusEl);
        }
    }, 1500);
}

// =============================================
// DÉMARRAGE DE L'APPLICATION
// =============================================

// Chargement IMMÉDIAT
document.addEventListener('DOMContentLoaded', function() {
    console.log('🛒 Initialisation ULTRA-RAPIDE du panier...');
    initializeInstantCart();
});

// Gestion des erreurs globales
window.addEventListener('error', function(e) {
    console.error('Erreur globale:', e.error);
});
