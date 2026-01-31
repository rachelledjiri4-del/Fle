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

// Variables globales
let selectedPaymentMethod = null;
let isPhoneValidated = false;
let isNavigating = false;
let currentUserData = null;

// Navigation
function navigateTo(page) {
    if (isNavigating) return;
    isNavigating = true;
    
    document.body.style.opacity = '0.7';
    document.body.style.transition = 'opacity 0.2s ease';
    
    setTimeout(() => {
        window.location.href = page;
    }, 200);
}

// Chargement des données utilisateur depuis Firebase
async function loadUserDataFromFirestore() {
    try {
        const userId = localStorage.getItem('currentUserId');
        if (!userId) return null;

        const userDoc = await db.collection('users').doc(userId).get();
        if (!userDoc.exists) return null;

        return userDoc.data();
    } catch (error) {
        console.error('Erreur chargement données:', error);
        return null;
    }
}

// Fonction utilitaire pour formater le prix
function formatPrice(price) {
    if (price === null || price === undefined) {
        return '0 F';
    }
    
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

// Fonction pour extraire la valeur numérique d'un prix
function extractNumericPrice(price) {
    if (price === null || price === undefined) {
        return 0;
    }
    
    if (typeof price === 'number') {
        return price;
    } else if (typeof price === 'string') {
        const numericString = price.replace(/\D/g, '');
        return parseInt(numericString || 0);
    }
    return 0;
}

// Affichage des informations utilisateur
function displayUserInfo(userData) {
    if (!userData) return;
    
    const amountElement = document.getElementById('userBalance');
    
    if (amountElement && userData.balance !== undefined) {
        amountElement.textContent = `${userData.balance} F`;
    }
}

// Générer un ID unique pour la commande
function generateOrderId() {
    const timestamp = Date.now().toString();
    const random = Math.random().toString(36).substring(2, 10);
    return `BKE-${timestamp}-${random}`;
}

// SAUVEGARDER LA COMMANDE DANS FIREBASE POUR L'ADMIN
async function saveOrderToFirestore(order) {
    try {
        // Préparer les données pour l'admin
        const firestoreOrder = {
            id: order.id,
            customer: {
                name: order.customer?.name || localStorage.getItem('userName') || 'Client',
                phone: order.customer?.phone || localStorage.getItem('userPhone') || 'Non renseigné',
                email: order.customer?.email || '',
                userId: localStorage.getItem('currentUserId')
            },
            items: order.items || [],
            itemsCount: order.items ? order.items.reduce((total, item) => total + item.quantity, 0) : 0,
            total: order.total || order.totalPrice || 0,
            paymentMethod: order.paymentMethod,
            paymentPhone: order.paymentPhone,
            delivery: order.delivery || {
                address: order.deliveryAddress || 'Non spécifiée',
                notes: order.notes || 'Aucune note'
            },
            deliveryTime: order.deliveryTime || 'ASAP',
            category: order.category || (order.items && order.items[0]?.category) || 'general',
            status: 'pending', // Statut initial pour l'admin
            timestamp: new Date(),
            createdAt: new Date(),
            adminNotified: false
        };

        // Sauvegarder dans Firestore
        await db.collection('orders').add(firestoreOrder);
        
        console.log('✅ Commande envoyée à l\'admin:', order.id);
        return true;
        
    } catch (error) {
        console.error('❌ Erreur envoi commande admin:', error);
        throw error;
    }
}

// Sélectionner un mode de paiement
function selectPayment(method) {
    selectedPaymentMethod = method;
    
    // Retirer la sélection précédente
    document.querySelectorAll('.payment-option').forEach(option => {
        option.classList.remove('selected');
    });
    
    // Ajouter la sélection actuelle
    event.currentTarget.classList.add('selected');
    
    const mobileMoneySection = document.getElementById('mobileMoneySection');
    const completePaymentBtn = document.getElementById('completePaymentBtn');
    const insufficientBalance = document.getElementById('insufficientBalance');
    
    // Afficher/masquer les sections selon le mode de paiement
    if (method === 'wave' || method === 'mtn' || method === 'orange') {
        mobileMoneySection.style.display = 'block';
        completePaymentBtn.style.display = 'none';
        insufficientBalance.style.display = 'none';
        isPhoneValidated = false;
        resetPhoneValidation();
    } else if (method === 'flex') {
        mobileMoneySection.style.display = 'none';
        insufficientBalance.style.display = 'none';
        
        // Vérifier si le solde est suffisant
        const cart = JSON.parse(localStorage.getItem('cart') || '[]');
        const total = calculateTotal(cart);
        
        if (currentUserData && currentUserData.balance >= total) {
            completePaymentBtn.style.display = 'block';
            isPhoneValidated = true;
        } else {
            completePaymentBtn.style.display = 'none';
            insufficientBalance.style.display = 'block';
            isPhoneValidated = false;
        }
    } else {
        mobileMoneySection.style.display = 'none';
        completePaymentBtn.style.display = 'block';
        insufficientBalance.style.display = 'none';
        isPhoneValidated = true;
    }
}

// Valider le numéro de téléphone
function validatePhoneNumber() {
    const phoneInput = document.getElementById('phoneNumber');
    const validateBtn = document.getElementById('validateBtn');
    const validationStatus = document.getElementById('validationStatus');
    const completePaymentBtn = document.getElementById('completePaymentBtn');
    
    const phoneNumber = phoneInput.value.trim();
    
    // Vérifier que c'est un numéro ivoirien valide (10 chiffres)
    const phoneRegex = /^(0[0-9]{9}|[0-9]{10})$/;
    
    if (!phoneRegex.test(phoneNumber)) {
        validationStatus.textContent = 'Numéro invalide. 10 chiffres requis.';
        validationStatus.className = 'validation-status error';
        isPhoneValidated = false;
        return;
    }
    
    // Simulation de validation réussie
    validationStatus.textContent = 'Numéro validé avec succès !';
    validationStatus.className = 'validation-status success';
    validateBtn.textContent = 'Accepté';
    validateBtn.classList.add('validated');
    validateBtn.disabled = true;
    phoneInput.disabled = true;
    
    isPhoneValidated = true;
    
    // Afficher le bouton de finalisation
    completePaymentBtn.style.display = 'block';
    
    // Sauvegarder le numéro
    localStorage.setItem('paymentPhone', `+225${phoneNumber}`);
}

// Réinitialiser la validation du téléphone
function resetPhoneValidation() {
    const phoneInput = document.getElementById('phoneNumber');
    const validateBtn = document.getElementById('validateBtn');
    const validationStatus = document.getElementById('validationStatus');
    
    phoneInput.value = '';
    phoneInput.disabled = false;
    validateBtn.textContent = 'Valider';
    validateBtn.classList.remove('validated');
    validateBtn.disabled = false;
    validationStatus.textContent = '';
    validationStatus.className = 'validation-status';
}

// Calculer le total (CORRIGÉE)
function calculateTotal(cart) {
    return cart.reduce((total, item) => {
        const price = extractNumericPrice(item.price);
        return total + (price * item.quantity);
    }, 0);
}

// Débiter le solde FLEX
async function debitFlexBalance(total) {
    try {
        const userId = localStorage.getItem('currentUserId');
        if (!userId) throw new Error('Utilisateur non connecté');

        const userDoc = await db.collection('users').doc(userId).get();
        if (!userDoc.exists) throw new Error('Utilisateur non trouvé');

        const userData = userDoc.data();
        const newBalance = userData.balance - total;

        if (newBalance < 0) {
            throw new Error('Solde insuffisant');
        }

        // Mettre à jour le solde dans Firebase
        await db.collection('users').doc(userId).update({
            balance: newBalance,
            lastUpdate: new Date()
        });

        // Mettre à jour le localStorage
        localStorage.setItem('userBalance', newBalance);
        
        return true;
    } catch (error) {
        console.error('Erreur débit FLEX:', error);
        throw error;
    }
}

// COMPLÉTER LE PAIEMENT - VERSION CORRIGÉE
async function completePayment() {
    const cart = JSON.parse(localStorage.getItem('cart') || '[]');
    
    if (cart.length === 0) {
        showStatus('Votre panier est vide', 'error');
        return;
    }
    
    if (!selectedPaymentMethod) {
        showStatus('Veuillez sélectionner un mode de paiement', 'error');
        return;
    }
    
    // Vérifier la validation pour mobile money
    if ((selectedPaymentMethod === 'wave' || selectedPaymentMethod === 'mtn' || selectedPaymentMethod === 'orange') && !isPhoneValidated) {
        showStatus('Veuillez valider votre numéro de téléphone', 'error');
        return;
    }
    
    const total = calculateTotal(cart);
    
    // Débiter le solde FLEX si c'est le mode de paiement sélectionné
    if (selectedPaymentMethod === 'flex') {
        try {
            showStatus('Débit en cours...', 'info');
            await debitFlexBalance(total);
            showStatus('Paiement FLEX réussi !', 'success');
        } catch (error) {
            showStatus('Erreur de paiement FLEX: ' + error.message, 'error');
            return;
        }
    }
    
    // Préparer les données de commande
    const checkoutData = JSON.parse(localStorage.getItem('checkoutData') || '{}');
    const userData = {
        name: localStorage.getItem('userName') || 'Client',
        phone: localStorage.getItem('userPhone') || 'Non renseigné',
        userId: localStorage.getItem('currentUserId')
    };
    
    // Créer la commande avec ID unique
    const order = {
        id: generateOrderId(),
        items: cart,
        paymentMethod: selectedPaymentMethod,
        paymentPhone: localStorage.getItem('paymentPhone'),
        delivery: checkoutData.delivery || {
            address: checkoutData.address || 'Non spécifiée',
            notes: checkoutData.notes || 'Aucune note'
        },
        deliveryTime: checkoutData.time === 'custom' ? checkoutData.customTime : '1h',
        total: total,
        status: 'pending', // Statut pour l'admin
        date: new Date().toISOString(),
        customer: userData,
        category: cart[0]?.category || 'general',
        itemsCount: cart.reduce((total, item) => total + item.quantity, 0)
    };
    
    try {
        // SAUVEGARDER DANS FIREBASE POUR L'ADMIN
        showStatus('Envoi de la commande au restaurant...', 'info');
        await saveOrderToFirestore(order);
        
        // Sauvegarder localement aussi (pour l'historique client)
        saveOrderLocal(order);
        
        showStatus('Commande envoyée avec succès !', 'success');
        
    } catch (error) {
        showStatus('Erreur envoi commande: ' + error.message, 'error');
        return;
    }
    
    // Vider le panier
    localStorage.removeItem('cart');
    localStorage.removeItem('checkoutData');
    localStorage.removeItem('paymentPhone');
    
    // Rediriger vers la page de confirmation
    localStorage.setItem('lastOrder', JSON.stringify(order));
    
    setTimeout(() => {
        navigateTo('confirmation.html');
    }, 2000);
}

// Sauvegarder la commande localement (pour l'historique client)
function saveOrderLocal(order) {
    const orders = JSON.parse(localStorage.getItem('orders') || '[]');
    orders.unshift(order);
    localStorage.setItem('orders', JSON.stringify(orders));
}

// Gérer la saisie du numéro de téléphone
function setupPhoneInput() {
    const phoneInput = document.getElementById('phoneNumber');
    
    phoneInput.addEventListener('input', function(e) {
        // N'autoriser que les chiffres
        this.value = this.value.replace(/\D/g, '');
        
        // Limiter à 10 chiffres
        if (this.value.length > 10) {
            this.value = this.value.slice(0, 10);
        }
    });
    
    // Valider avec la touche Entrée
    phoneInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            validatePhoneNumber();
        }
    });
}

// Afficher un message de statut
function showStatus(message, type) {
    const existingStatus = document.querySelector('.status-message');
    if (existingStatus) existingStatus.remove();
    
    const statusEl = document.createElement('div');
    statusEl.className = `status-message ${type}`;
    statusEl.textContent = message;
    statusEl.style.cssText = `
        position: fixed;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: ${type === 'success' ? 'var(--green-very-light)' : 
                    type === 'error' ? '#ffe6e6' : 'var(--orange-very-light)'};
        color: ${type === 'success' ? 'var(--green-primary)' : 
                type === 'error' ? '#dc3545' : 'var(--orange-primary)'};
        padding: 10px 16px;
        border-radius: var(--border-radius);
        box-shadow: var(--shadow);
        z-index: 10000;
        font-weight: 500;
        max-width: 280px;
        text-align: center;
        border: 2px solid ${type === 'success' ? 'var(--green-primary)' : 
                          type === 'error' ? '#dc3545' : 'var(--orange-primary)'};
    `;
    
    document.body.appendChild(statusEl);
    
    setTimeout(() => {
        if (statusEl.parentNode) {
            statusEl.parentNode.removeChild(statusEl);
        }
    }, 3000);
}

// Initialisation principale
async function initApp() {
    try {
        // Charger le solde utilisateur
        currentUserData = await loadUserDataFromFirestore();
        if (currentUserData) {
            displayUserInfo(currentUserData);
        }
        
        // Initialiser les composants
        setupPhoneInput();
        
    } catch (error) {
        console.error('Erreur initialisation:', error);
    }
}

// Démarrer l'application
document.addEventListener('DOMContentLoaded', function() {
    setTimeout(initApp, 100);
});
