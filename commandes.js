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


let currentOrders = [];

// Navigation
function navigateTo(page) {
    document.body.style.opacity = '0.7';
    document.body.style.transition = 'opacity 0.2s ease';
    setTimeout(() => {
        window.location.href = page;
    }, 200);
}

// Charger les commandes
function loadOrders() {
    const orders = JSON.parse(localStorage.getItem('orders') || '[]');
    currentOrders = orders;
    
    const ordersList = document.getElementById('ordersList');
    const emptyOrders = document.getElementById('emptyOrders');
    
    if (orders.length === 0) {
        ordersList.style.display = 'none';
        emptyOrders.style.display = 'block';
        return;
    }
    
    ordersList.style.display = 'flex';
    emptyOrders.style.display = 'none';
    
    // Trier les commandes par date (plus récentes en premier)
    orders.sort((a, b) => new Date(b.date) - new Date(a.date));
    
    ordersList.innerHTML = orders.map(order => `
        <div class="order-card" onclick="showOrderDetail('${order.id}')">
            <div class="order-header">
                <div class="order-id">${order.id}</div>
                <div class="order-date">${formatDate(order.date)}</div>
            </div>
            <div class="order-summary">
                <div class="order-items-count">
                    ${order.items.length} article${order.items.length > 1 ? 's' : ''}
                </div>
                <div class="order-total">${order.total.toLocaleString()} F</div>
            </div>
            <div style="margin-top: 8px;">
                <span class="order-status status-${order.status}">
                    ${getStatusText(order.status)}
                </span>
            </div>
        </div>
    `).join('');
}

// Formater la date
function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
}

// Obtenir le texte du statut
function getStatusText(status) {
    const statusTexts = {
        'confirmed': 'Confirmée',
        'delivered': 'Livrée',
        'cancelled': 'Annulée'
    };
    return statusTexts[status] || status;
}

// Afficher les détails d'une commande
function showOrderDetail(orderId) {
    const order = currentOrders.find(o => o.id === orderId);
    if (!order) return;
    
    const orderDetail = document.getElementById('orderDetail');
    const detailItems = document.getElementById('detailItems');
    
    // Mettre à jour les informations
    document.getElementById('detailOrderId').textContent = order.id;
    document.getElementById('detailDate').textContent = formatDateTime(order.date);
    document.getElementById('detailTotal').textContent = `${order.total.toLocaleString()} F`;
    document.getElementById('detailStatus').textContent = getStatusText(order.status);
    document.getElementById('detailPayment').textContent = getPaymentMethodName(order.paymentMethod);
    
    // Afficher les articles
    detailItems.innerHTML = order.items.map(item => `
        <div class="detail-item">
            <div class="detail-item-image" style="background-image: url('${item.image}')"></div>
            <div class="detail-item-info">
                <div class="detail-item-name">${item.name}</div>
                <div class="detail-item-details">${item.details} • ${item.quantity}x</div>
            </div>
            <div class="detail-item-price">${item.price}</div>
        </div>
    `).join('');
    
    // Afficher le détail
    orderDetail.style.display = 'block';
    
    // Créer l'overlay s'il n'existe pas
    let overlay = document.querySelector('.overlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.className = 'overlay';
        overlay.onclick = closeOrderDetail;
        document.body.appendChild(overlay);
    }
    overlay.classList.add('active');
}

// Fermer les détails de la commande
function closeOrderDetail() {
    const orderDetail = document.getElementById('orderDetail');
    const overlay = document.querySelector('.overlay');
    
    orderDetail.style.display = 'none';
    if (overlay) {
        overlay.classList.remove('active');
    }
}

// Formater la date et l'heure
function formatDateTime(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Obtenir le nom du mode de paiement
function getPaymentMethodName(method) {
    const methods = {
        'wave': 'Wave',
        'mtn': 'MTN Mobile Money',
        'orange': 'Orange Money',
        'livraison': 'Paiement à la livraison'
    };
    return methods[method] || method;
}

// Télécharger la commande
function downloadOrder() {
    showStatus('Téléchargement de la commande...', 'info');
    
    // Simulation de téléchargement
    setTimeout(() => {
        showStatus('Commande téléchargée avec succès !', 'success');
    }, 1500);
}

// Imprimer la commande
function printOrder() {
    showStatus('Impression de la commande...', 'info');
    
    // Simulation d'impression
    setTimeout(() => {
        showStatus('Commande imprimée avec succès !', 'success');
    }, 1500);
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
                    type === 'info' ? 'var(--blue-very-light)' : '#ffe6e6'};
        color: ${type === 'success' ? 'var(--green-primary)' : 
                type === 'info' ? 'var(--blue-primary)' : '#dc3545'};
        padding: 10px 16px;
        border-radius: var(--border-radius);
        box-shadow: var(--shadow);
        z-index: 10000;
        font-weight: 500;
        max-width: 280px;
        text-align: center;
        border: 2px solid ${type === 'success' ? 'var(--green-primary)' : 
                          type === 'info' ? 'var(--blue-primary)' : '#dc3545'};
    `;
    
    document.body.appendChild(statusEl);
    
    setTimeout(() => {
        if (statusEl.parentNode) {
            statusEl.parentNode.removeChild(statusEl);
        }
    }, 3000);
}

// Initialisation
document.addEventListener('DOMContentLoaded', function() {
    loadOrders();
    
    // Charger le solde
    const balance = localStorage.getItem('userBalance') || '0';
    document.getElementById('userBalance').textContent = `${balance} F`;
});
