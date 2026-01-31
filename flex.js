// =============================================
// FLEX.JS - AVEC CHARGEMENT ASYNCHRONE CORRIGÉ
// =============================================

// VARIABLES GLOBALES
let isMenuOpen = false;
let carouselInterval = null;
let currentCarouselSlide = 0;
let loadingTimeout = null;
let currentUserData = null; // Variable manquante ajoutée
let isNavigating = false; // Variable manquante ajoutée

// =============================================
// FONCTION DE CHARGEMENT ASYNCHRONE
// =============================================

async function initAppWithLoading() {
    console.log('🚀 Démarrage avec chargement asynchrone');
    
    // 1. Afficher l'overlay de chargement
    showLoadingOverlay();
    
    // 2. Démarrer un timer de sécurité (5 secondes max)
    loadingTimeout = setTimeout(() => {
        console.log('⏱️ Timer de sécurité - Arrêt forcé');
        forceHideLoading();
    }, 5000);
    
    try {
        // 3. Initialiser l'application
        await initApp();
        
        // 4. Masquer l'overlay après succès
        clearTimeout(loadingTimeout);
        setTimeout(() => {
            hideLoadingOverlay();
        }, 800); // 800ms minimum pour voir l'animation
        
    } catch (error) {
        console.error('❌ Erreur initialisation:', error);
        clearTimeout(loadingTimeout);
        hideLoadingOverlay();
    }
}

function showLoadingOverlay() {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
        overlay.classList.remove('hidden');
        console.log('🌀 Animation moto démarrée');
    }
}

function hideLoadingOverlay() {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay && !overlay.classList.contains('hidden')) {
        console.log('✅ Masquage overlay');
        
        // Ajouter la classe hidden pour déclencher la transition
        overlay.classList.add('hidden');
        
        // Arrêter l'animation
        const motoIcon = overlay.querySelector('.loading-moto');
        if (motoIcon) {
            motoIcon.style.animation = 'none';
        }
        
        // Nettoyer après la transition
        setTimeout(() => {
            if (overlay.parentNode) {
                overlay.parentNode.removeChild(overlay);
                console.log('🗑️ Overlay supprimé');
            }
        }, 300);
    }
}

function forceHideLoading() {
    const overlay = document.getElementById('loadingOverlay');
    if (overlay) {
        // Arrêter l'animation immédiatement
        const motoIcon = overlay.querySelector('.loading-moto');
        if (motoIcon) {
            motoIcon.style.animation = 'none';
        }
        
        overlay.style.display = 'none';
        if (overlay.parentNode) {
            overlay.parentNode.removeChild(overlay);
        }
        console.log('🛑 Chargement forcément arrêté');
    }
}

// =============================================
// GESTION UTILISATEUR (EXACTEMENT COMME PUBLICITE.JS ET TICKET.JS)
// =============================================

async function loadUserData() {
    try {
        const userId = localStorage.getItem('currentUserId');
        
        if (!userId) {
            console.log('👤 Aucun utilisateur connecté');
            updateMenuForGuest();
            return;
        }
        
        // Charger depuis Firestore
        const userDoc = await db.collection('users').doc(userId).get();
        
        if (userDoc.exists) {
            currentUserData = userDoc.data();
            
            // Assurer que les champs existent (comme dans publicite.js)
            if (!currentUserData.username) {
                currentUserData.username = currentUserData.fullName || 
                                         currentUserData.displayName || 
                                         'Utilisateur';
            }
            
            if (!currentUserData.phone1) {
                currentUserData.phone1 = currentUserData.phone || '';
            }
            
            console.log('✅ Utilisateur chargé:', {
                nom: currentUserData.username,
                tel: currentUserData.phone1
            });
            
            // Mettre à jour le menu EXACTEMENT comme dans publicite.js
            updateUserProfile(currentUserData);
            
        } else {
            console.log('❌ Utilisateur non trouvé dans Firestore');
            updateMenuForGuest();
        }
        
    } catch (error) {
        console.error('Erreur chargement utilisateur:', error);
        updateMenuForGuest();
    }
}

// Mettre à jour le profil utilisateur (copié de publicite.js)
function updateUserProfile(userData) {
    // Mettre à jour le cercle de profil (si existant)
    const profileCircle = document.getElementById('profileCircle');
    if (profileCircle) {
        if (userData.photoURL) {
            profileCircle.innerHTML = `<img src="${userData.photoURL}" alt="Photo de profil">`;
        } else {
            const initial = userData.username ? userData.username.charAt(0).toUpperCase() : 'U';
            profileCircle.textContent = initial;
            profileCircle.style.background = 'linear-gradient(135deg, #2E8B57, #3CB371)';
        }
    }
    
    // Mettre à jour les infos du menu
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

// Menu pour invité (non connecté)
function updateMenuForGuest() {
    const userNameElement = document.getElementById('userName');
    const userPhoneElement = document.getElementById('userPhone');
    const profileImage = document.getElementById('profileImage');
    
    if (userNameElement) {
        userNameElement.textContent = 'Connectez-vous';
    }
    
    if (userPhoneElement) {
        userPhoneElement.textContent = '';
    }
    
    if (profileImage) {
        profileImage.style.backgroundImage = '';
        profileImage.innerHTML = '<i class="fas fa-user"></i>';
    }
}

// =============================================
// INITIALISATION PRINCIPALE
// =============================================

async function initApp() {
    console.log('🚀 Initialisation Flex CI');
    
    try {
        // 1. Afficher IMMÉDIATEMENT depuis le cache
        displayFromCache();
        
        // 2. Initialiser les événements
        initEvents();
        
        // 3. Démarrer le carousel
        startCarousel();
        
        // 4. Charger les données utilisateur (async) - CRITIQUE
        await loadUserData();
        
        console.log('✅ Initialisation complète');
        
    } catch (error) {
        console.error('❌ Erreur initialisation:', error);
        throw error;
    }
}

function displayFromCache() {
    console.log('⚡ Affichage depuis cache');
    
    // Solde depuis localStorage
    const balance = localStorage.getItem('userBalance') || 0;
    updateBalance(balance);
    
    // Utilisateur depuis localStorage
    const userData = localStorage.getItem('userData');
    if (userData) {
        try {
            const user = JSON.parse(userData);
            updateUserProfile(user);
        } catch (e) {
            console.log('Erreur parsing user data');
        }
    }
}

// =============================================
// MISE À JOUR DU MENU
// =============================================

function updateBalance(amount) {
    const balanceEl = document.getElementById('balanceAmount');
    if (balanceEl) {
        balanceEl.textContent = amount;
    }
}

// =============================================
// CAROUSEL
// =============================================

function startCarousel() {
    clearInterval(carouselInterval);
    
    const slides = document.querySelectorAll('.carousel-slide');
    if (slides.length <= 1) return;
    
    // Initialiser les boutons de navigation
    document.getElementById('prevBtn')?.addEventListener('click', () => {
        goToSlide(currentCarouselSlide - 1);
    });
    
    document.getElementById('nextBtn')?.addEventListener('click', () => {
        goToSlide(currentCarouselSlide + 1);
    });
    
    carouselInterval = setInterval(() => {
        currentCarouselSlide = (currentCarouselSlide + 1) % slides.length;
        goToSlide(currentCarouselSlide);
    }, 5000);
}

function goToSlide(index) {
    const slides = document.querySelectorAll('.carousel-slide');
    const indicators = document.querySelectorAll('.indicator');
    
    if (!slides.length) return;
    
    if (index < 0) index = slides.length - 1;
    if (index >= slides.length) index = 0;
    
    currentCarouselSlide = index;
    
    const carousel = document.getElementById('brandsCarousel');
    if (carousel) {
        carousel.style.transform = `translateX(-${currentCarouselSlide * 100}%)`;
    }
    
    indicators.forEach((indicator, i) => {
        indicator.classList.toggle('active', i === currentCarouselSlide);
    });
}

// =============================================
// ÉVÉNEMENTS
// =============================================

function initEvents() {
    console.log('🔗 Initialisation événements');
    
    // Menu
    document.querySelector('.menu-icon')?.addEventListener('click', openMenu);
    document.getElementById('menuOverlay')?.addEventListener('click', closeMenu);
    document.getElementById('logoutBtn')?.addEventListener('click', logout);
    
    // Navigation services
    document.querySelectorAll('.service-card').forEach(card => {
        card.addEventListener('click', handleServiceClick);
    });
    
    // Destination
    document.getElementById('destinationBtn')?.addEventListener('click', () => {
        navigateTo('Cherche.html');
    });
    
    // Portefeuille
    document.querySelector('.amount')?.addEventListener('click', () => {
        navigateTo('Carte.html');
    });
    
    // Modal
    document.getElementById('aboutUsBtn')?.addEventListener('click', openAboutModal);
    document.getElementById('closeAboutModal')?.addEventListener('click', closeAboutModal);
    document.getElementById('contactBtn')?.addEventListener('click', contactSupport);
    
    // Téléchargement
    document.getElementById('downloadBtn')?.addEventListener('click', showDownloadPrompt);
    
    // Photo profil
    document.getElementById('addPhotoBtn')?.addEventListener('click', addProfilePhoto);
    
    // Navigation menu items
    document.querySelectorAll('.menu-item[data-page]').forEach(item => {
        item.addEventListener('click', (e) => {
            const page = e.currentTarget.getAttribute('data-page');
            navigateTo(page);
        });
    });
    
    // Recherche
    document.getElementById('searchInput')?.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            performSearch(e.target.value);
        }
    });
    
    // Navigation clavier
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (isMenuOpen) closeMenu();
            closeAboutModal();
        }
    });
}

function handleServiceClick(e) {
    const card = e.currentTarget;
    const serviceId = card.id.replace('Btn', '');
    
    const pages = {
        'courses': 'Cherche.html',
        'delivery': 'Cherche.html',
        'market': 'Marche.html',
        'jobs': 'Jobs.html',
        'sotra': 'Sotra.html',
        'tickets': 'ticket.html',
        'advertising': 'publicite.html'
    };
    
    if (pages[serviceId]) {
        navigateTo(pages[serviceId]);
    }
}

function performSearch(query) {
    if (query.trim()) {
        alert(`Recherche pour: ${query}`);
        // Ici tu peux ajouter la logique de recherche réelle
    }
}

// =============================================
// FONCTIONS DE NAVIGATION
// =============================================

function navigateTo(page) {
    if (isNavigating) return;
    isNavigating = true;
    
    // Animation fluide de sortie
    document.body.style.opacity = '0.95';
    document.body.style.transition = 'opacity 0.15s ease';
    
    setTimeout(() => {
        window.location.href = page;
    }, 80);
}

function openMenu() {
    if (isMenuOpen) return;
    isMenuOpen = true;
    document.getElementById('sideMenu').classList.add('open');
    document.getElementById('menuOverlay').classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeMenu() {
    if (!isMenuOpen) return;
    isMenuOpen = false;
    document.getElementById('sideMenu').classList.remove('open');
    document.getElementById('menuOverlay').classList.remove('active');
    document.body.style.overflow = '';
}

// =============================================
// MODALS
// =============================================

function openAboutModal() {
    closeMenu();
    setTimeout(() => {
        document.getElementById('aboutModal').classList.add('show');
        document.body.style.overflow = 'hidden';
    }, 300);
}

function closeAboutModal() {
    document.getElementById('aboutModal').classList.remove('show');
    document.body.style.overflow = '';
}

function showIOSInstructions() {
    closeAboutModal();
    alert('📱 Pour installer sur iPhone :\n1. Ouvrez Safari\n2. Appuyez sur Partager (📤)\n3. Sélectionnez "Sur l\'écran d\'accueil"');
}

function showAndroidInstructions() {
    closeAboutModal();
    alert('📱 Pour installer sur Android :\n1. Ouvrez Chrome\n2. Appuyez sur ⋮ (trois points)\n3. Sélectionnez "Ajouter à l\'écran d\'accueil"');
}

// =============================================
// AUTRES FONCTIONS
// =============================================

function logout() {
    localStorage.clear();
    showLoadingOverlay();
    setTimeout(() => {
        navigateTo('ConnexionUser.html');
    }, 500);
}

function contactSupport() {
    window.open('https://wa.me/2250555084758', '_blank');
    closeMenu();
}

async function addProfilePhoto() {
    const userId = localStorage.getItem('currentUserId');
    if (!userId) {
        alert('Veuillez vous connecter pour ajouter une photo');
        navigateTo('ConnexionUser.html');
        return;
    }
    
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'image/*';
    fileInput.style.display = 'none';
    
    fileInput.addEventListener('change', async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        if (file.size > 5 * 1024 * 1024) {
            alert('Image trop grande (max 5MB)');
            return;
        }
        
        const reader = new FileReader();
        reader.onload = async (event) => {
            try {
                const profileImage = document.getElementById('profileImage');
                if (profileImage) {
                    profileImage.innerHTML = '';
                    profileImage.style.backgroundImage = `url(${event.target.result})`;
                    profileImage.style.backgroundSize = 'cover';
                    profileImage.style.backgroundPosition = 'center';
                }
                
                // Mettre à jour le localStorage
                const userData = JSON.parse(localStorage.getItem('userData') || '{}');
                userData.photoURL = event.target.result;
                localStorage.setItem('userData', JSON.stringify(userData));
                
                alert('Photo mise à jour !');
            } catch (error) {
                alert('Erreur sauvegarde');
                console.error(error);
            }
        };
        
        reader.readAsDataURL(file);
    });
    
    document.body.appendChild(fileInput);
    fileInput.click();
    setTimeout(() => fileInput.remove(), 1000);
}

function showDownloadPrompt() {
    // Détecter l'appareil
    const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
    if (isIOS) {
        showIOSInstructions();
    } else {
        showAndroidInstructions();
    }
}

// =============================================
// INITIALISATION
// =============================================

// Firebase (optionnel - seulement si tu utilises Firebase)
if (typeof firebase !== 'undefined') {
    if (!firebase.apps.length) {
        firebase.initializeApp({
            apiKey: "AIzaSyDwaX8mT0dze3AWY15mQMfbcuAolzCCvvI",
            authDomain: "flex-421be.firebaseapp.com",
            projectId: "flex-421be",
            storageBucket: "flex-421be.firebasestorage.app",
            messagingSenderId: "836521847175",
            appId: "1:836521847175:web:e85e459dde8c58975b8b22"
        });
    }
    window.db = firebase.firestore();
}

// Démarrer l'application
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(initAppWithLoading, 50);
});

// Gérer le cas où l'utilisateur essaie de quitter pendant le chargement
window.addEventListener('beforeunload', () => {
    if (loadingTimeout) {
        clearTimeout(loadingTimeout);
    }
});

// Gérer la visibilité de la page
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
        const overlay = document.getElementById('loadingOverlay');
        if (overlay && !overlay.classList.contains('hidden')) {
            const motoIcon = overlay.querySelector('.loading-moto');
            if (motoIcon) {
                motoIcon.style.animation = 'motoSpin 1s linear infinite';
            }
        }
    }
});

// Exposer les fonctions globales
window.showIOSInstructions = showIOSInstructions;
window.showAndroidInstructions = showAndroidInstructions;
window.navigateTo = navigateTo;
window.contactSupport = contactSupport;


// =============================================
// SOLUTION AU BLOCAGE NETLIFY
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