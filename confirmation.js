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


// Navigation
function navigateTo(page) {
    document.body.style.opacity = '0.7';
    document.body.style.transition = 'opacity 0.2s ease';
    setTimeout(() => {
        window.location.href = page;
    }, 200);
}

// Charger les détails de la commande
function loadOrderDetails() {
    const order = JSON.parse(localStorage.getItem('lastOrder'));
    
    if (!order) {
        showStatus('Aucune commande trouvée', 'error');
        setTimeout(() => navigateTo('flex.html'), 2000);
        return;
    }
    
    // Afficher les articles
    const orderItems = document.getElementById('orderItems');
    orderItems.innerHTML = order.items.map(item => `
        <div class="order-item">
            <div class="order-item-image" style="background-image: url('${item.image}')"></div>
            <div class="order-item-info">
                <div class="order-item-name">${item.name}</div>
                <div class="order-item-details">${item.details} • ${item.quantity}x</div>
            </div>
            <div class="order-item-price">${item.price}</div>
        </div>
    `).join('');
    
    // Afficher les informations de paiement
    document.getElementById('paymentMethod').textContent = getPaymentMethodName(order.paymentMethod);
    document.getElementById('paymentPhone').textContent = order.paymentPhone || '-';
    document.getElementById('customerName').textContent = order.customer.name;
    
    // Formater la date et l'heure
    const orderDate = new Date(order.date);
    const formattedDate = orderDate.toLocaleDateString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
    document.getElementById('orderDateTime').textContent = formattedDate;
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

// Télécharger le reçu (simulation)
function downloadReceipt() {
    showStatus('Téléchargement du reçu...', 'info');
    
    // Simulation de téléchargement
    setTimeout(() => {
        showStatus('Reçu téléchargé avec succès !', 'success');
        
        // Ici vous intégrerez une vraie génération de PDF
        // avec une bibliothèque comme jsPDF
    }, 1500);
}

// Imprimer le reçu
function printReceipt() {
    showStatus('Impression en cours...', 'info');
    
    // Simulation d'impression
    setTimeout(() => {
        showStatus('Impression terminée !', 'success');
        
        // Ici vous intégrerez une vraie fonction d'impression
        // window.print();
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
    loadOrderDetails();
    
    // Charger le solde
    const balance = localStorage.getItem('userBalance') || '0';
    document.getElementById('userBalance').textContent = `${balance} F`;
});
)