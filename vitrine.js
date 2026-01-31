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
let showArchived = false;
let searchTerm = '';
let productsData = [];

// Cache des données pour chargement instantané
const CACHE_KEYS = {
    BALANCE: 'userBalance',
    PRODUCTS: 'cachedProducts',
    FAVORITES: 'userFavorites',
    CART: 'cart',
    USER_ID: 'currentUserId'
};

// =============================================
// UTILITAIRES DE GESTION DU CACHE - CORRIGÉS
// =============================================

// Obtenir des données du cache (version corrigée)
function getCachedData(key, defaultValue = null) {
    try {
        const data = localStorage.getItem(key);
        
        // Cas spécial pour currentUserId qui est une chaîne simple
        if (key === 'currentUserId') {
            return data || defaultValue;
        }
        
        // Pour les autres données, parser comme JSON
        return data ? JSON.parse(data) : defaultValue;
    } catch (error) {
        console.error(`Erreur lecture cache ${key}:`, error);
        return defaultValue;
    }
}

// Sauvegarder des données dans le cache (version corrigée)
function setCachedData(key, value) {
    try {
        // Cas spécial pour currentUserId qui est une chaîne simple
        if (key === 'currentUserId') {
            localStorage.setItem(key, value);
        } else {
            // Pour les autres données, sauvegarder comme JSON
            localStorage.setItem(key, JSON.stringify(value));
        }
    } catch (error) {
        console.error(`Erreur sauvegarde cache ${key}:`, error);
    }
}

// Fonction spéciale pour obtenir l'ID utilisateur
function getCurrentUserId() {
    return localStorage.getItem('currentUserId') || null;
}

// Fonction spéciale pour sauvegarder l'ID utilisateur
function setCurrentUserId(userId) {
    if (userId) {
        localStorage.setItem('currentUserId', userId);
    }
}

// =============================================
// INITIALISATION INSTANTANÉE
// =============================================

// Chargement IMMÉDIAT au DOM Content Loaded
document.addEventListener('DOMContentLoaded', function() {
    console.log('⚡ Initialisation INSTANTANÉE de la vitrine...');
    initializeInstantVitrine();
});

// Initialisation ULTRA-RAPIDE
async function initializeInstantVitrine() {
    try {
        // ÉTAPE 1: Affichage INSTANTANÉ des données en cache (0ms de délai)
        displayInstantData();
        
        // ÉTAPE 2: Chargement des données fraîches en arrière-plan (non bloquant)
        loadFreshDataInBackground();
        
        // ÉTAPE 3: Initialisation des écouteurs
        setupEventListeners();
        
        console.log('✅ Vitrine chargée INSTANTANÉMENT');
    } catch (error) {
        console.error('❌ Erreur initialisation:', error);
    }
}

// Affichage INSTANTANÉ des données en cache
function displayInstantData() {
    // 1. Produits INSTANTANÉS depuis le cache
    const cachedProducts = getCachedData(CACHE_KEYS.PRODUCTS, []);
    if (cachedProducts.length > 0) {
        productsData = cachedProducts;
        displayProducts(cachedProducts);
    } else {
        showLoadingProducts();
    }
    
    // 2. Panier INSTANTANÉ
    updateCartDisplay();
    
    // 3. Appliquer les favoris depuis le cache
    applyCachedFavorites();
}

// Chargement des données fraîches en arrière-plan
async function loadFreshDataInBackground() {
    try {
        // Chargement PARALLÈLE de toutes les données
        await Promise.allSettled([
            loadUserBalanceUltraFast(),
            loadFreshProductsSilently(),
            syncCartSilently()
        ]);
        
        console.log('🔄 Données fraîches chargées en arrière-plan');
    } catch (error) {
        console.log('⚠️ Données fraîches non disponibles, utilisation du cache');
    }
}

// =============================================
// CHARGEMENT ULTRA-RAPIDE DU SOLDE
// =============================================

// Chargement ULTRA-RAPIDE du solde (version corrigée)
async function loadUserBalanceUltraFast() {
    try {
        // Méthode DIRECTE : Utiliser l'ID utilisateur du cache (version corrigée)
        const userId = getCurrentUserId();
        if (!userId) {
            console.log('ℹ️ Aucun utilisateur connecté en cache');
            return;
        }

        // Chargement DIRECT sans auth complexe
        const userDoc = await db.collection('users').doc(userId).get();
        if (userDoc.exists) {
            const userData = userDoc.data();
            const balance = userData.balance || 0;
            
            // Mise à jour INSTANTANÉE du cache et de l'affichage
            setCachedData(CACHE_KEYS.BALANCE, balance.toString());
            updateBalanceDisplay(balance);
            
            console.log(`💰 Solde mis à jour: ${balance} F`);
        }
    } catch (error) {
        console.log('⚠️ Solde non mis à jour, utilisation du cache');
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
// GESTION DES PRODUITS ULTRA-RAPIDE
// =============================================

// Chargement silencieux des produits
async function loadFreshProductsSilently() {
    try {
        console.log('🔄 Chargement des produits en arrière-plan...');
        const productsSnapshot = await db.collection('products').get();
        
        if (!productsSnapshot.empty) {
            const freshProducts = [];
            productsSnapshot.forEach(doc => {
                const productData = doc.data();
                // Filtrer côté client pour éviter les index composites
                if (productData.available !== false) {
                    freshProducts.push({
                        id: doc.id,
                        ...productData,
                        archived: productData.archived || false,
                        displayPrice: formatPrice(productData.price)
                    });
                }
            });
            
            // Trier par date de création (côté client)
            freshProducts.sort((a, b) => {
                const dateA = a.createdAt ? (a.createdAt.toDate ? a.createdAt.toDate() : new Date(a.createdAt)) : new Date(0);
                const dateB = b.createdAt ? (b.createdAt.toDate ? b.createdAt.toDate() : new Date(b.createdAt)) : new Date(0);
                return dateB - dateA;
            });
            
            // Mettre à jour le cache
            setCachedData(CACHE_KEYS.PRODUCTS, freshProducts);
            productsData = freshProducts;
            
            // Mettre à jour l'affichage seulement si différent du cache
            const cachedProducts = getCachedData(CACHE_KEYS.PRODUCTS, []);
            if (JSON.stringify(freshProducts) !== JSON.stringify(cachedProducts)) {
                displayProducts(freshProducts);
            }
            
            console.log(`✅ ${freshProducts.length} produits chargés`);
        } else {
            loadDefaultProducts();
        }
        
    } catch (error) {
        console.error('❌ Erreur chargement produits:', error);
        loadDefaultProducts();
    }
}

// Produits par défaut (fallback)
function loadDefaultProducts() {
    productsData = [
        {
            id: '1',
            name: "Huile dinor",
            details: "1L",
            price: 1500,
            displayPrice: "1 500 F",
            image: "https://www.adjovan.com/wp-content/uploads/2020/01/huile-sans-cholesterol-90-cl-dinor.jpg",
            description: "Huile de cuisine de qualité supérieure, sans cholestérol.",
            category: "cuisine",
            archived: false,
            available: true,
            createdAt: new Date()
        },
        {
            id: '2',
            name: "Tiramisu",
            details: "au nutela",
            price: 2000,
            displayPrice: "2 000 F",
            image: "https://www.micheldumas.com/wp-content/uploads/2025/05/tiramisu1-ezgif.com-jpg-to-webp-converter-1.webp",
            description: "Délicieux tiramisu au nutella, préparé avec des ingrédients frais.",
            category: "patisserie",
            archived: false,
            available: true,
            createdAt: new Date()
        },
        {
            id: '3',
            name: "Garba",
            details: "3 poisson",
            price: 700,
            displayPrice: "700 F",
            image: "https://cuisinedecheznous.net/wp-content/uploads/2022/08/298240299_408901171306246_7818916794826995802_n.jpg",
            description: "Plat traditionnel ivoirien avec 3 poissons frits.",
            category: "restaurant",
            archived: false,
            available: true,
            createdAt: new Date()
        }
    ];
    
    setCachedData(CACHE_KEYS.PRODUCTS, productsData);
    displayProducts(productsData);
}

// Affichage des produits
function displayProducts(products) {
    const productsGrid = document.getElementById('productsGrid');
    const categoryTitle = document.getElementById('categoryTitle');
    
    if (!productsGrid) return;
    
    // Mettre à jour le titre
    const category = localStorage.getItem('selectedCategory') || 'cuisine';
    if (showArchived) {
        categoryTitle.textContent = 'MES FAVORIS';
    } else {
        const categoryNames = {
            'cuisine': 'CUISINE',
            'restaurant': 'RESTAURANT', 
            'patisserie': 'PÂTISSERIE'
        };
        categoryTitle.textContent = categoryNames[category] || 'PRODUITS';
    }
    
    // Filtrer les produits
    let filteredProducts = products.filter(product => 
        product.category === category && product.available !== false
    );
    
    // Si on est dans la vue archives/favoris, filtrer seulement les archivés
    if (showArchived) {
        filteredProducts = filteredProducts.filter(p => p.archived);
    }
    
    // Appliquer la recherche si un terme est saisi
    if (searchTerm) {
        filteredProducts = filteredProducts.filter(product => 
            product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            product.details.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (product.description && product.description.toLowerCase().includes(searchTerm.toLowerCase()))
        );
    }
    
    // Afficher les produits ou message d'erreur
    if (filteredProducts.length === 0) {
        if (searchTerm) {
            productsGrid.innerHTML = `
                <div class="no-products-message">
                    <i class="fas fa-search"></i>
                    <h3>Produit non trouvé</h3>
                    <p>Le produit "${searchTerm}" n'est pas encore disponible</p>
                </div>
            `;
        } else if (showArchived) {
            productsGrid.innerHTML = `
                <div class="no-products-message">
                    <i class="fas fa-bookmark"></i>
                    <h3>Aucun favori</h3>
                    <p>Vous n'avez pas encore ajouté de produits en favori</p>
                </div>
            `;
        } else {
            productsGrid.innerHTML = `
                <div class="no-products-message">
                    <i class="fas fa-box-open"></i>
                    <h3>Aucun produit disponible</h3>
                    <p>Revenez plus tard pour découvrir nos nouveaux produits</p>
                </div>
            `;
        }
    } else {
        productsGrid.innerHTML = filteredProducts.map(product => `
            <div class="product-card" onclick="viewProduct('${product.id}')">
                <div class="product-image" style="background-image: url('${product.image}')">
                    ${!product.image || product.image === '' ? 
                        '<div class="no-image"><i class="fas fa-image"></i></div>' : ''
                    }
                </div>
                <div class="product-info">
                    <div class="product-name">${product.name}</div>
                    <div class="product-details">${product.details}</div>
                    <div class="product-price">${product.displayPrice || formatPrice(product.price)}</div>
                </div>
                <div class="product-actions">
                    <button class="bookmark-btn ${product.archived ? 'active' : ''}" 
                            onclick="event.stopPropagation(); toggleBookmark('${product.id}')">
                        <i class="fas fa-bookmark"></i>
                    </button>
                </div>
            </div>
        `).join('');
    }
}

// Affichage du chargement
function showLoadingProducts() {
    const productsGrid = document.getElementById('productsGrid');
    if (productsGrid) {
        productsGrid.innerHTML = `
            <div class="loading-products">
                <i class="fas fa-spinner fa-spin"></i>
                <p>Chargement des produits...</p>
            </div>
        `;
    }
}

// =============================================
// GESTION DU PANIER ULTRA-RAPIDE
// =============================================

// Synchronisation silencieuse du panier
async function syncCartSilently() {
    // Pour l'instant, on utilise juste le cache local
    updateCartDisplay();
}

// Mise à jour de l'affichage du panier
function updateCartDisplay() {
    try {
        const cart = getCachedData(CACHE_KEYS.CART, []);
        const totalItems = cart.reduce((total, item) => total + (item.quantity || 1), 0);
        const cartCountElement = document.getElementById('cartCount');
        
        if (cartCountElement) {
            cartCountElement.textContent = totalItems;
        }
    } catch (error) {
        console.error('Erreur mise à jour panier:', error);
    }
}

// =============================================
// GESTION DES FAVORIS
// =============================================

// Appliquer les favoris depuis le cache
function applyCachedFavorites() {
    try {
        const savedFavorites = getCachedData(CACHE_KEYS.FAVORITES, []);
        
        // Marquer les produits comme favoris
        productsData.forEach(product => {
            if (savedFavorites.includes(product.id)) {
                product.archived = true;
            }
        });
    } catch (error) {
        console.error('Erreur chargement favoris:', error);
    }
}

// Basculer le marque-page (favori)
function toggleBookmark(productId) {
    const productIndex = productsData.findIndex(p => p.id === productId);
    
    if (productIndex !== -1) {
        const product = productsData[productIndex];
        product.archived = !product.archived;
        
        // Animation du bouton
        const button = event.currentTarget;
        button.classList.add('animating');
        
        setTimeout(() => {
            button.classList.remove('animating');
            // Recharger seulement si on est dans la vue favoris
            if (showArchived) {
                displayProducts(productsData);
            } else {
                // Mettre à jour juste le bouton sans recharger toute la page
                if (product.archived) {
                    button.classList.add('active');
                } else {
                    button.classList.remove('active');
                }
            }
        }, 300);
        
        // Sauvegarder l'état dans le cache
        saveFavoritesState();
        
        // Message de confirmation
        const message = product.archived ? 'Ajouté aux favoris' : 'Retiré des favoris';
        showStatus(message, 'success');
    }
}

// Sauvegarder l'état des favoris
function saveFavoritesState() {
    const favorites = productsData
        .filter(product => product.archived)
        .map(product => product.id);
    
    setCachedData(CACHE_KEYS.FAVORITES, favorites);
}

// =============================================
// FONCTIONNALITÉS PRINCIPALES
// =============================================

// Voir un produit
function viewProduct(productId) {
    const product = productsData.find(p => p.id === productId);
    if (product) {
        const productToSave = {
            ...product,
            displayPrice: product.displayPrice || formatPrice(product.price)
        };
        setCachedData('selectedProduct', productToSave);
        navigateTo('produit.html');
    } else {
        showStatus('Produit non trouvé', 'error');
    }
}

// Basculer l'affichage des favoris
function toggleArchived() {
    showArchived = !showArchived;
    const archiveBtn = document.querySelector('.archive-btn');
    
    if (showArchived) {
        archiveBtn.style.background = 'var(--orange-very-light)';
        archiveBtn.style.borderColor = 'var(--orange-light)';
        archiveBtn.style.color = 'var(--orange-primary)';
        archiveBtn.title = "Voir tous les produits";
    } else {
        archiveBtn.style.background = 'var(--white)';
        archiveBtn.style.borderColor = 'var(--green-light)';
        archiveBtn.style.color = 'var(--green-primary)';
        archiveBtn.title = "Voir mes favoris";
    }
    
    displayProducts(productsData);
}

// =============================================
// ÉCOUTEURS D'ÉVÉNEMENTS
// =============================================

// Configuration des écouteurs
function setupEventListeners() {
    setupSearch();
    setupRealTimeProducts();
    setupImageErrorHandling();
}

// Recherche en temps réel
function setupSearch() {
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', function(e) {
            searchTerm = e.target.value.trim();
            displayProducts(productsData);
        });
    }
}

// Écouteur temps réel pour les produits
function setupRealTimeProducts() {
    console.log('🔔 Initialisation écouteur temps réel produits...');
    
    try {
        const productsListener = db.collection('products')
            .onSnapshot((snapshot) => {
                console.log('🔄 Mise à jour temps réel produits détectée');
                loadFreshProductsSilently();
            });
        
        return productsListener;
    } catch (error) {
        console.error('❌ Erreur écouteur temps réel:', error);
    }
}

// Gestion des erreurs d'image
function setupImageErrorHandling() {
    document.addEventListener('error', function(e) {
        if (e.target.classList.contains('product-image')) {
            e.target.innerHTML = '<div class="no-image"><i class="fas fa-image"></i></div>';
            e.target.style.backgroundImage = 'none';
        }
    }, true);
}

// =============================================
// NAVIGATION OPTIMISÉE
// =============================================

// Navigation
function navigateTo(page) {
    if (isNavigating) return;
    isNavigating = true;
    
    // Pré-chargement de la page
    preloadPage(page);
    
    // Animation de transition
    document.body.style.opacity = '0.8';
    document.body.style.transition = 'opacity 0.15s ease';
    
    setTimeout(() => {
        window.location.href = page;
    }, 150);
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
// FONCTIONS UTILITAIRES
// =============================================

// Formatage du prix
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

// Affichage des messages de statut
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
    }, 2000);
}

// =============================================
// GESTION DES ERREURS GLOBALES
// =============================================

window.addEventListener('error', function(e) {
    console.error('Erreur globale:', e.error);
});

// Service Worker pour le cache (optionnel)
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js')
        .then(registration => console.log('✅ Service Worker enregistré'))
        .catch(error => console.log('❌ Erreur Service Worker:', error));
}

// Pré-chargement des ressources au chargement complet
window.addEventListener('load', function() {
    // Pré-charger les pages fréquemment visitées
    preloadPage('panier.html');
    preloadPage('Carte.html');
    preloadPage('commandes.html');
});
